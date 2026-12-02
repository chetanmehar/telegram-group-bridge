// Koyeb worker service: always-on loop for queued forwarding tasks and due scheduled tasks.
// Uses the Telegram Bot API only; the bot can post only in chats it is a member/admin of.
// Respects Telegram 429 retry_after (FloodWait) and a per-message minimum interval.
import { MongoClient } from "mongodb";
import os from "node:os";
import { permittedChat } from "./group-access.mjs";
import { accountJobRunner, authFailure, failAccount } from './account-runtime.mjs';
import { taskAccount, sendAccountMessage } from './account-forwarding.mjs';

const env = (k, d) => process.env[k] ?? d;
const MONGO_URI = env("MONGO_URI");
const BOT_TOKEN = env("TELEGRAM_BOT_TOKEN");
const TICK_MS = Number(env("WORKER_TICK_MS", "5000"));
const MIN_INTERVAL_MS = Math.max(1000, Number(env("WORKER_MIN_INTERVAL_MS", "3000"))); // never faster than 1 msg/s
const WORKER_ID = `${os.hostname()}-${process.pid}`;
const LOCK_MS = 5 * 60_000;

if (!MONGO_URI || !BOT_TOKEN) {
  console.error("Worker not started: MONGO_URI and TELEGRAM_BOT_TOKEN must be set in Koyeb environment variables.");
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const client = new MongoClient(MONGO_URI, { retryWrites: true, maxPoolSize: 5 });
await client.connect();
const fromUri = client.options.dbName;
const db = client.db(env("MONGO_DB_NAME", fromUri && fromUri !== "test" ? fromUri : "yonic"));
console.log(`Worker ${WORKER_ID} connected to MongoDB database "${db.databaseName}"`);
const accountJobs = accountJobRunner(db, WORKER_ID);
let accountTickBusy = false;
const accountTimer = setInterval(() => { if (accountTickBusy) return; accountTickBusy = true; void accountJobs.tick().catch(() => {}).finally(() => { accountTickBusy = false; }); }, 1500);

async function tg(method, body) {
  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({ ok: false, description: `HTTP ${res.status}` }));
  return json;
}

async function log(level, message, meta = {}) {
  await db.collection("system_logs").insertOne({ level, source: "worker", message, meta, createdAt: new Date() }).catch(() => {});
}

// Claim one queued/running task whose lock expired and whose FloodWait has passed.
async function claimTask() {
  const now = new Date();
  return db.collection("forwarding_tasks").findOneAndUpdate(
    { status: { $in: ["queued", "running"] }, $and: [
      { $or: [{ lockedUntil: { $exists: false } }, { lockedUntil: { $lt: now } }] },
      { $or: [{ nextAttemptAt: { $exists: false } }, { nextAttemptAt: { $lte: now } }] },
    ] },
    { $set: { status: "running", lockedBy: WORKER_ID, lockedUntil: new Date(Date.now() + LOCK_MS), updatedAt: now } },
    { returnDocument: "after" },
  );
}

async function processTask(task, context = null) {
  const tasks = db.collection("forwarding_tasks");
  const done = new Set(task.progress?.done ?? []);
  const delayMs = Math.max(MIN_INTERVAL_MS, (task.delaySec ?? 30) * 1000);

  for (const chatId of task.targetChatIds) {
    if (done.has(chatId)) continue;
    // Re-read status so Pause/Stop from the Admin Panel takes effect between messages.
    const fresh = await tasks.findOne({ _id: task._id }, { projection: { status: 1, lockedBy: 1 } });
    if (!fresh || fresh.status !== "running" || fresh.lockedBy !== WORKER_ID) return;

    let failed = null;
    for (const messageId of task.messageIds ?? []) {
      const key = `${chatId}:${messageId}`;
      const checkpoint = await tasks.findOne({ _id: task._id });
      if (checkpoint?.progress?.messages?.includes(key)) continue;
      await tasks.updateOne({ _id: task._id, lockedBy: WORKER_ID, status: 'running' }, { $set: { lockedUntil: new Date(Date.now() + LOCK_MS) } });
      try {
        const target = await permittedChat(db, tg, task.ownerTelegramId, chatId);
        const source = await permittedChat(db, tg, task.ownerTelegramId, task.sourceChatId, true);
        if (!target || !source) { failed = "Group access or forwarding permission is unavailable"; break; }
        const current = await tasks.findOne({ _id: task._id });
        if (!current || current.status !== "running" || current.lockedBy !== WORKER_ID) return;
      } catch (e) {
        if (e.retryAfter) { await tasks.updateOne({ _id: task._id }, { $set: { nextAttemptAt: new Date(Date.now() + e.retryAfter * 1000), lockedUntil: new Date(0) } }); return; }
        failed = e.message ?? "Group verification failed"; break;
      }
      let r;
      try {
        r = context ? await sendAccountMessage(db, context, task, chatId, messageId) : await tg(task.asCopy ? "copyMessage" : "forwardMessage", { chat_id: chatId, from_chat_id: task.sourceChatId, message_id: messageId });
      } catch (e) {
        if (context && e.seconds) {
          const until = new Date(Date.now() + e.seconds * 1000);
          await db.collection('telegram_accounts').updateOne({ _id: context.account._id }, { $set: { next_available_at: until } });
          await tasks.updateOne({ _id: task._id, lockedBy: WORKER_ID }, { $set: { nextAttemptAt: until, lockedUntil: new Date(0) } });
          await log('warn', 'Telegram account FloodWait', { taskId: String(task._id), accountId: context.id, retryAfterSec: e.seconds });
          return;
        }
        if (context) {
          await failAccount(db, context.account, e);
          await db.collection('telegram_accounts').updateOne({ _id: context.account._id }, { $inc: { failed: 1 } });
        }
        // Do not automatically retry an uncertain provider result, or silently fall back to the bot.
        await tasks.updateOne({ _id: task._id, lockedBy: WORKER_ID }, { $set: { status: 'paused', lastError: authFailure(e) ? 'Telegram account authentication failed' : 'Account forwarding stopped; inspect account access and task errors', updatedAt: new Date() }, $push: { 'progress.failed': { chatId, messageId, error: 'Account forwarding stopped', at: new Date() } } });
        return;
      }
      if (!r.ok && r.error_code === 429) {
        const wait = (r.parameters?.retry_after ?? 30) * 1000;
        await tasks.updateOne({ _id: task._id }, { $set: { nextAttemptAt: new Date(Date.now() + wait), lockedUntil: new Date(0) } });
        await log("warn", "FloodWait", { taskId: String(task._id), chatId, retryAfterSec: wait / 1000 });
        return;
      }
      if (!r.ok) { failed = r.description ?? "unknown error"; break; }
      await tasks.updateOne({ _id: task._id, lockedBy: WORKER_ID }, { $addToSet: { 'progress.messages': key } });
      const interval = Math.max(MIN_INTERVAL_MS, r.interval ?? 0);
      if (context) await db.collection('telegram_accounts').updateOne({ _id: context.account._id, lease_owner: context.lease }, { $set: { lease_until: new Date(Date.now() + Math.max(LOCK_MS, interval + 60000)), next_available_at: new Date(Date.now() + interval) } });
      await tasks.updateOne({ _id: task._id, lockedBy: WORKER_ID }, { $set: { lockedUntil: new Date(Date.now() + Math.max(LOCK_MS, interval + 60000)) } });
      await sleep(interval);
    }
    const update = { $addToSet: { "progress.done": chatId }, $set: { lockedUntil: new Date(Date.now() + LOCK_MS), updatedAt: new Date() } };
    if (failed) update.$push = { "progress.failed": { chatId, error: failed, at: new Date() } };
    else update.$inc = { "progress.delivered": 1 };
    await tasks.updateOne({ _id: task._id }, update);
    done.add(chatId);
    await tasks.updateOne({ _id: task._id, lockedBy: WORKER_ID }, { $set: { lockedUntil: new Date(Date.now() + Math.max(LOCK_MS, delayMs + 60000)) } });
    if (context) await db.collection('telegram_accounts').updateOne({ _id: context.account._id, lease_owner: context.lease }, { $set: { lease_until: new Date(Date.now() + Math.max(LOCK_MS, delayMs + 60000)) } });
    await sleep(delayMs);
  }
  const final = await tasks.findOne({ _id: task._id });
  const failedCount = final?.progress?.failed?.length ?? 0;
  await tasks.updateOne({ _id: task._id, lockedBy: WORKER_ID, status: "running" },
    { $set: { status: failedCount && !final?.progress?.delivered ? "failed" : "completed", completedAt: new Date() }, $unset: { lockedBy: "", lockedUntil: "" } });
}

const nextRun = (d, repeat) => {
  const n = new Date(d);
  if (repeat === "daily") n.setUTCDate(n.getUTCDate() + 1);
  else if (repeat === "weekly") n.setUTCDate(n.getUTCDate() + 7);
  else if (repeat === "monthly") n.setUTCMonth(n.getUTCMonth() + 1);
  else return null;
  return n;
};

// Turn due scheduled "forward" tasks into queued forwarding tasks (atomic claim per task).
async function processSchedules() {
  const col = db.collection("scheduled_tasks");
  for (;;) {
    const now = new Date();
    const t = await col.findOneAndUpdate({ status: "scheduled", runAt: { $lte: now }, claimedBy: { $exists: false } },
      { $set: { claimedBy: WORKER_ID, claimedAt: now } }, { returnDocument: "after" });
    if (!t) return;
    const p = t.payload ?? {};
    if (t.kind === "forward" && typeof p.sourceChatId === "string" && Array.isArray(p.targetChatIds) && p.targetChatIds.length) {
      await db.collection("forwarding_tasks").insertOne({
        ownerTelegramId: t.ownerTelegramId, sourceChatId: p.sourceChatId, targetChatIds: p.targetChatIds.slice(0, 500).map(String),
        accountIds: Array.isArray(p.accountIds) ? p.accountIds.filter(id => typeof id === "string").slice(0, 1) : [], status: "queued", messageIds: (p.messageIds ?? []).filter(Number.isInteger).slice(0, 100),
        asCopy: !!p.asCopy, delaySec: Math.max(1, Number(p.delaySec ?? 30)), scheduledTaskId: t._id, createdAt: now, updatedAt: now,
      });
    } else {
      await log("info", "Scheduled task kind not executed by worker yet", { taskId: String(t._id), kind: t.kind });
    }
    const next = nextRun(t.runAt, t.repeat);
    await col.updateOne({ _id: t._id }, next
      ? { $set: { runAt: next, lastRunAt: now }, $unset: { claimedBy: "", claimedAt: "" } }
      : { $set: { status: "done", lastRunAt: now }, $unset: { claimedBy: "", claimedAt: "" } });
  }
}

let stopping = false;
for (const sig of ["SIGTERM", "SIGINT"]) process.on(sig, () => { stopping = true; console.log("Worker stopping…"); });

while (!stopping) {
  try {
    await processSchedules();
    const task = await claimTask();
    if (task) {
      let context;
      try { context = await taskAccount(db, task, WORKER_ID); await processTask(task, context); }
      catch (error) {
        await db.collection('forwarding_tasks').updateOne({ _id: task._id, lockedBy: WORKER_ID, status: 'running' }, { $set: error.accountBusy ? { nextAttemptAt: new Date(Date.now() + TICK_MS), lockedUntil: new Date(0) } : { status: 'paused', lastError: 'Selected Telegram account is unavailable; refresh authorization', updatedAt: new Date() }, $unset: error.accountBusy ? {} : { lockedBy: '', lockedUntil: '' } });
        await log('error', 'Forwarding account unavailable', { taskId: String(task._id) });
      } finally { await context?.close(); }
    } else await sleep(TICK_MS);
  } catch (e) {
    console.error("Worker loop error:", e instanceof Error ? e.message : e);
    await log("error", "Worker loop error", { error: String(e?.message ?? e) });
    await sleep(TICK_MS);
  }
}
clearInterval(accountTimer);
await accountJobs.close();
await client.close();
process.exit(0);

