// Support ticket creation/retrieval rules against an in-memory Mongo stand-in (mingo); never certifies live Atlas.
import { describe, it, expect, beforeEach } from "vitest";
import { ObjectId, type Db } from "mongodb";
import { Query } from "mingo";
import { createTicket, listMyTickets, getMyTicket } from "./support.server";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;
const UNIQUE: Record<string, string[][]> = { support_tickets: [["ticket_id"], ["user_id", "idempotency_key"]], support_messages: [["message_id"]], support_categories: [["key"]], support_settings: [["key"]] };
function fakeDb(rows: Record<string, Row[]>) {
  const match = (d: Row, f: Row) => new Query(f).test(d);
  const apply = (d: Row, u: Row) => { Object.assign(d, u.$set ?? {}); for (const [k, v] of Object.entries(u.$inc ?? {})) d[k] = (d[k] ?? 0) + (v as number); };
  const dup = (n: string, d: Row) => (UNIQUE[n] ?? []).some(ks => ks.every(k => d[k] != null) && rows[n]!.some(o => ks.every(k => String(o[k]) === String(d[k]))));
  return { collection(n: string) {
    rows[n] ??= []; const data = rows[n]!;
    return {
      findOne: async (f: Row = {}) => { const d = data.find(x => match(x, f)); return d ? { ...d } : null; },
      find(f: Row = {}) { let out = data.filter(x => match(x, f)); const c = { sort(o: Row) { const [k, v] = Object.entries(o)[0]!; out.sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * (v as number)); return c; }, limit(x: number) { out = out.slice(0, x); return c; }, toArray: async () => out.map(x => ({ ...x })) }; return c; },
      countDocuments: async (f: Row = {}) => data.filter(x => match(x, f)).length,
      insertOne: async (d: Row) => { if (dup(n, d)) throw Object.assign(new Error("dup"), { code: 11000 }); data.push({ ...d, _id: new ObjectId() }); return { acknowledged: true }; },
      updateOne: async (f: Row, u: Row, o: Row = {}) => { const d = data.find(x => match(x, f)); if (!d) { if (o.upsert) data.push({ ...f, ...u.$setOnInsert }); return { matchedCount: 0 }; } apply(d, u); return { matchedCount: 1 }; },
      findOneAndUpdate: async (f: Row, u: Row, o: Row = {}) => { let d = data.find(x => match(x, f)); if (!d && o.upsert) { d = { ...f }; data.push(d); } if (!d) return null; apply(d, u); return { ...d }; },
    };
  } } as unknown as Db;
}
let rows: Record<string, Row[]>, db: Db;
const A = { tgId: 1001, username: "alice" }, B = { tgId: 2002, username: "bob" };
const input = (k: string, extra: Row = {}) => ({ subject: "Payment not added", category: "payment-problems", message: "I paid but my plan is not active", idempotencyKey: k, ...extra });
beforeEach(() => { rows = {}; db = fakeDb(rows); });

describe("create ticket", () => {
  it("stores ticket and first message with server identity and default priority", async () => {
    const r = await createTicket(db, A, { ...input("key-00001"), user_id: 9999, telegram_id: 9999 } as Row);
    expect(r.duplicate).toBe(false);
    const t = rows["support_tickets"]![0];
    expect(t).toMatchObject({ user_id: 1001, telegram_id: 1001, username: "alice", status: "new", priority: "normal", category_name: "Payment Problems", resolved_at: null, closed_at: null });
    expect(t.created_at).toBeInstanceOf(Date); expect(t.updated_at).toBeInstanceOf(Date);
    expect(rows["support_messages"]![0]).toMatchObject({ ticket_id: t.ticket_id, sender_id: 1001, sender_type: "user", attachments: [] });
    expect(rows["support_activity_logs"]![0]).toMatchObject({ action: "ticket_created", ticket_id: t.ticket_id });
  });
  it("generates unique sequential ticket IDs", async () => {
    const a = await createTicket(db, A, input("key-00001")); const b = await createTicket(db, B, input("key-00002"));
    expect(a.ticket.ticket_id).toBe("TKT-000001"); expect(b.ticket.ticket_id).toBe("TKT-000002");
  });
  it("returns the same ticket for a repeated submit instead of creating a duplicate", async () => {
    const a = await createTicket(db, A, input("key-00001")); const b = await createTicket(db, A, input("key-00001"));
    expect(b.duplicate).toBe(true); expect(b.ticket.ticket_id).toBe(a.ticket.ticket_id);
    expect(rows["support_tickets"]).toHaveLength(1); expect(rows["support_messages"]).toHaveLength(1);
  });
  it("rejects disabled or unknown categories", async () => {
    await expect(createTicket(db, A, input("key-00001", { category: "nope" }))).rejects.toThrow("available category");
    await createTicket(db, A, input("key-00002")); rows["support_categories"]!.find(c => c.key === "bug-reports").enabled = false;
    await expect(createTicket(db, A, input("key-00003", { category: "bug-reports" }))).rejects.toThrow("available category");
  });
  it("enforces support on/off, new-ticket switch and max open tickets", async () => {
    rows["support_settings"] = [{ key: "global", values: { enabled: false } }];
    await expect(createTicket(db, A, input("key-00001"))).rejects.toThrow("turned off");
    rows["support_settings"] = [{ key: "global", values: { newTickets: false } }];
    await expect(createTicket(db, A, input("key-00001"))).rejects.toThrow("not being accepted");
    rows["support_settings"] = [{ key: "global", values: { maxOpenPerUser: 1, defaultPriority: "high" } }];
    const first = await createTicket(db, A, input("key-00001")); expect(first.ticket.priority).toBe("high");
    await expect(createTicket(db, A, input("key-00002"))).rejects.toThrow("at most 1");
    rows["support_tickets"]![0].status = "closed";
    await expect(createTicket(db, A, input("key-00003"))).resolves.toBeTruthy();
  });
  it("validates subject, message and request key", async () => {
    await expect(createTicket(db, A, input("key-00001", { subject: "x" }))).rejects.toThrow();
    await expect(createTicket(db, A, input("key-00001", { message: "hi" }))).rejects.toThrow();
    await expect(createTicket(db, A, input("bad key!"))).rejects.toThrow();
  });
});

describe("ticket retrieval and privacy", () => {
  it("lists only the caller's tickets, with status filter and search", async () => {
    await createTicket(db, A, input("key-00001")); await createTicket(db, A, input("key-00002", { subject: "Group not adding" })); await createTicket(db, B, input("key-00003"));
    expect(await listMyTickets(db, A.tgId, {})).toHaveLength(2);
    expect((await listMyTickets(db, A.tgId, { q: "group" })).map(t => t.subject)).toEqual(["Group not adding"]);
    expect(await listMyTickets(db, A.tgId, { status: "open" })).toHaveLength(2);
    expect(await listMyTickets(db, A.tgId, { status: "closed" })).toHaveLength(0);
    await expect(listMyTickets(db, A.tgId, { status: "weird" })).rejects.toThrow();
  });
  it("hides other users' tickets and internal notes; never exposes idempotency or owner fields", async () => {
    const { ticket } = await createTicket(db, A, input("key-00001"));
    await expect(getMyTicket(db, B.tgId, String(ticket.ticket_id))).rejects.toThrow("Ticket not found");
    rows["support_messages"]!.push({ message_id: "n1", ticket_id: ticket.ticket_id, sender_type: "owner", message: "secret note", internal: true, created_at: new Date() });
    const d = await getMyTicket(db, A.tgId, String(ticket.ticket_id));
    expect(d.messages.map(m => m.message)).toEqual(["I paid but my plan is not active"]);
    expect(d.ticket).not.toHaveProperty("idempotency_key"); expect(d.messages[0]).not.toHaveProperty("sender_id");
    await expect(getMyTicket(db, A.tgId, "bad")).rejects.toThrow("Ticket not found");
  });
});
