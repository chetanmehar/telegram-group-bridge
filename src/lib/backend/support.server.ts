// MongoDB operations for Support & Help Desk. User identity always comes from the verified session, never the request body.
import { randomUUID } from "node:crypto";
import type { Db } from "mongodb";
import { HttpError } from "./http.server";
import { ACTIVE_STATUSES, DEFAULT_CATEGORIES, TICKET_STATUSES, categoryKey, createTicketSchema, formatTicketId, mergeSupportSettings, ticketIdPattern, type SupportSettings } from "./support";

const T = "support_tickets", M = "support_messages", C = "support_categories", S = "support_settings", A = "support_activity_logs";

export async function loadSupportSettings(db: Db): Promise<SupportSettings> {
  const d = await db.collection(S).findOne({ key: "global" });
  return mergeSupportSettings(d?.["values"]);
}

/** Installs the default categories once; Owner edits are never overwritten. */
export async function ensureDefaultCategories(db: Db) {
  const now = new Date();
  for (const [i, name] of DEFAULT_CATEGORIES.entries()) {
    await db.collection(C).updateOne({ key: categoryKey(name) }, { $setOnInsert: { key: categoryKey(name), name, enabled: true, order: i, created_at: now, updated_at: now } }, { upsert: true });
  }
}
export async function enabledCategories(db: Db) {
  await ensureDefaultCategories(db);
  const rows = await db.collection(C).find({ enabled: true }).sort({ order: 1 }).toArray();
  return rows.map(r => ({ key: String(r["key"]), name: String(r["name"]) }));
}

async function nextTicketNumber(db: Db) {
  const r = await db.collection(S).findOneAndUpdate({ key: "ticket_counter" }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: "after" });
  const seq = Number((r as { seq?: number } | null)?.seq);
  if (!Number.isFinite(seq) || seq < 1) throw new HttpError(500, "Could not allocate a ticket number");
  return seq;
}

const userTicket = (t: Record<string, unknown>) => ({
  ticket_id: t["ticket_id"], subject: t["subject"], category: t["category"], category_name: t["category_name"], priority: t["priority"], status: t["status"],
  created_at: t["created_at"], updated_at: t["updated_at"], resolved_at: t["resolved_at"] ?? null, closed_at: t["closed_at"] ?? null, last_message_at: t["last_message_at"] ?? null,
});
const userMessage = (m: Record<string, unknown>) => ({ message_id: m["message_id"], ticket_id: m["ticket_id"], sender_type: m["sender_type"], message: m["message"], attachments: m["attachments"] ?? [], created_at: m["created_at"] });

type Actor = { tgId: number; username?: string | null };

export async function createTicket(db: Db, actor: Actor, body: unknown, now = new Date()) {
  const d = createTicketSchema.parse(body);
  const s = await loadSupportSettings(db);
  if (!s.enabled) throw new HttpError(403, "Support is currently turned off");
  if (!s.newTickets) throw new HttpError(403, "New tickets are not being accepted right now");
  // Duplicate submit (double tap, retry): return the ticket already created for this key.
  const existing = await db.collection(T).findOne({ user_id: actor.tgId, idempotency_key: d.idempotencyKey });
  if (existing) return { ticket: userTicket(existing), duplicate: true };
  await ensureDefaultCategories(db);
  const cat = await db.collection(C).findOne({ key: d.category, enabled: true });
  if (!cat) throw new HttpError(400, "Choose an available category");
  const open = await db.collection(T).countDocuments({ user_id: actor.tgId, status: { $in: ACTIVE_STATUSES }, deleted: { $ne: true } });
  if (open >= s.maxOpenPerUser) throw new HttpError(409, `You can have at most ${s.maxOpenPerUser} open tickets`);
  const ticket_id = formatTicketId(s.ticketPrefix, await nextTicketNumber(db));
  const ticket = { ticket_id, user_id: actor.tgId, telegram_id: actor.tgId, username: actor.username ?? null, subject: d.subject, category: d.category, category_name: String(cat["name"]),
    priority: s.defaultPriority, status: "new", idempotency_key: d.idempotencyKey, deleted: false, created_at: now, updated_at: now, last_message_at: now,
    first_response_at: null, resolved_at: null, closed_at: null };
  try { await db.collection(T).insertOne(ticket); }
  catch (e) {
    if ((e as { code?: number }).code === 11000) { const t = await db.collection(T).findOne({ user_id: actor.tgId, idempotency_key: d.idempotencyKey }); if (t) return { ticket: userTicket(t), duplicate: true }; }
    throw e;
  }
  await db.collection(M).insertOne({ message_id: randomUUID(), ticket_id, sender_id: actor.tgId, sender_type: "user", message: d.message, attachments: [], internal: false, created_at: now });
  await db.collection(A).insertOne({ ticket_id, actor_id: actor.tgId, actor_type: "user", action: "ticket_created", created_at: now });
  return { ticket: userTicket(ticket), duplicate: false };
}

export async function listMyTickets(db: Db, uid: number, q: Record<string, string>) {
  const f: Record<string, unknown> = { user_id: uid, deleted: { $ne: true } };
  const st = q["status"];
  if (st && st !== "all") { if (!(TICKET_STATUSES as readonly string[]).includes(st)) throw new HttpError(400, "Unknown status"); f["status"] = st === "open" ? { $in: ["new", "open", "in_progress"] } : st; }
  const search = (q["q"] ?? "").trim().slice(0, 80);
  if (search) { const rx = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" }; f["$or"] = [{ ticket_id: rx }, { subject: rx }]; }
  const rows = await db.collection(T).find(f).sort({ updated_at: -1 }).limit(100).toArray();
  return rows.map(userTicket);
}

export async function getMyTicket(db: Db, uid: number, ticketId: string) {
  if (!ticketIdPattern.test(ticketId)) throw new HttpError(404, "Ticket not found");
  // Ownership is part of the query, so another user's ticket is indistinguishable from a missing one.
  const t = await db.collection(T).findOne({ ticket_id: ticketId, user_id: uid, deleted: { $ne: true } });
  if (!t) throw new HttpError(404, "Ticket not found");
  const msgs = await db.collection(M).find({ ticket_id: ticketId, internal: { $ne: true } }).sort({ created_at: 1 }).limit(500).toArray();
  return { ticket: userTicket(t), messages: msgs.map(userMessage) };
}
