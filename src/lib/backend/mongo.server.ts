// MongoDB access. Workers cannot share sockets between requests, so each request opens and closes its own client.
import { MongoClient, type Db } from "mongodb";
import { HttpError } from "./http.server";

export async function withDb<T>(fn: (db: Db) => Promise<T>): Promise<T> {
  const uri = process.env["MONGO_URI"];
  if (!uri) throw new HttpError(503, "Database is not configured (MONGO_URI missing)");
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000, connectTimeoutMS: 8000, maxPoolSize: 1, retryWrites: true });
  try {
    await client.connect();
  } catch (e) {
    console.error("MongoDB connect failed:", e instanceof Error ? e.message : e);
    await client.close().catch(() => {});
    throw new HttpError(503, "Database connection failed");
  }
  try {
    const fromUri = client.options.dbName;
    const name = process.env["MONGO_DB_NAME"] ?? (fromUri && fromUri !== "test" ? fromUri : "yonic");
    return await fn(client.db(name));
  } finally {
    await client.close().catch(() => {});
  }
}

export const indexSpecs: Record<string, { key: Record<string, 1 | -1 | "text">; unique?: boolean; sparse?: boolean }[]> = {
  users: [{ key: { telegram_id: 1 }, unique: true }, { key: { username: 1 } }, { key: { account_status: 1, last_active: -1 } }, { key: { registration_date: -1 } }, { key: { subscription_id: 1 } }, { key: { referral_code: 1 }, unique: true, sparse: true }],
  plans: [{ key: { code: 1 }, unique: true }, { key: { active: 1, sortOrder: 1 } }],
  subscriptions: [{ key: { telegramId: 1, status: 1 } }, { key: { status: 1, endsAt: 1 } }, { key: { idempotencyKey: 1 }, unique: true, sparse: true }],
  payment_gateways: [{ key: { key: 1 }, unique: true }, { key: { sortOrder: 1 } }],
  wallets: [{ key: { telegramId: 1 }, unique: true }],
  transactions: [{ key: { idempotencyKey: 1 }, unique: true }, { key: { telegramId: 1, createdAt: -1 } }],
  payments: [{ key: { idempotencyKey: 1 }, unique: true }, { key: { providerRef: 1 }, unique: true, sparse: true }, { key: { status: 1, createdAt: -1 } }, { key: { telegramId: 1, createdAt: -1 } }],
  withdrawals: [{ key: { idempotencyKey: 1 }, unique: true }, { key: { status: 1, createdAt: -1 } }, { key: { telegramId: 1, createdAt: -1 } }],
  groups: [{ key: { chatId: 1 }, unique: true }, { key: { status: 1, forwardingAllowed: 1 } }],
  telegram_accounts: [{ key: { assignedTelegramId: 1 } }, { key: { status: 1 } }],
  forwarding_tasks: [{ key: { ownerTelegramId: 1, status: 1 } }],
  scheduled_tasks: [{ key: { status: 1, runAt: 1 } }, { key: { ownerTelegramId: 1 } }],
  referrals: [{ key: { referredTelegramId: 1, level: 1 }, unique: true }, { key: { referrerTelegramId: 1 } }],
  rewards: [{ key: { telegramId: 1, status: 1 } }],
  notifications: [{ key: { createdAt: -1 } }],
  broadcasts: [{ key: { status: 1, sendAt: 1 } }],
  templates: [{ key: { key: 1 }, unique: true }],
  app_settings: [{ key: { key: 1 }, unique: true }],
  themes: [{ key: { key: 1 }, unique: true }],
  support_tickets: [{ key: { telegramId: 1, status: 1 } }, { key: { status: 1, updatedAt: -1 } }],
  faqs: [{ key: { order: 1 } }],
  activity_logs: [{ key: { createdAt: -1 } }, { key: { telegramId: 1, createdAt: -1 } }],
  system_logs: [{ key: { createdAt: -1 } }],
  api_integrations: [{ key: { key: 1 }, unique: true }],
  webhooks: [{ key: { name: 1 } }],
  backups: [{ key: { createdAt: -1 } }],
};

export async function ensureCollections(db: Db) {
  const existing = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name));
  const created: string[] = [];
  for (const [name, specs] of Object.entries(indexSpecs)) {
    if (!existing.has(name)) { await db.createCollection(name); created.push(name); }
    if (specs.length) await db.collection(name).createIndexes(specs.map((s) => ({ key: s.key, ...(s.unique ? { unique: true } : {}), ...(s.sparse ? { sparse: true } : {}) })));
  }
  return { created, total: Object.keys(indexSpecs).length };
}

export async function logActivity(db: Db, entry: { telegramId?: number; action: string; meta?: Record<string, unknown> }) {
  await db.collection("activity_logs").insertOne({ ...entry, createdAt: new Date() });
}
