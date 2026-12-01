import { z } from "zod";
export type Rec = Record<string, string>;
export type Db = Record<string, Rec[]>;
export type Backup = { id: string; at: number; kind: "Manual" | "Daily" | "Weekly" | "Monthly" | "Pre-restore"; data: Db };

export const initialDb: Db = {
  users: [{ _id: "u1", username: "@user_1245", plan: "Pro", balance: "1200" }, { _id: "u2", username: "@rahul_tech", plan: "Basic", balance: "350" }, { _id: "u3", username: "@amit_verma", plan: "Free", balance: "0" }],
  plans: [{ _id: "p1", name: "Free", price: "0" }, { _id: "p2", name: "Basic", price: "199" }, { _id: "p3", name: "Pro", price: "499" }, { _id: "p4", name: "Ultra", price: "999" }],
  groups: [{ _id: "g1", title: "Crypto Signals", members: "12400", status: "active" }, { _id: "g2", title: "Deals India", members: "8300", status: "active" }],
  transactions: [{ _id: "t1", user: "@user_1245", amount: "499", status: "success" }, { _id: "t2", user: "@vip_user01", amount: "2000", status: "pending" }],
  logs: [{ _id: "l1", event: "login", user: "@sandeep_07" }],
  cache: [{ _id: "c1", key: "session-preview-1" }, { _id: "c2", key: "temp-upload-7" }, { _id: "c3", key: "stale-rate-limit" }],
};

const clone = (d: Db): Db => JSON.parse(JSON.stringify(d));
const recSchema = z.record(z.string().regex(/^[A-Za-z_][\w]{0,39}$/), z.string().max(500));

export function upsertRecord(db: Db, col: string, rec: Rec): Db {
  if (!db[col]) throw new Error("Collection not found");
  const parsed = recSchema.parse(rec);
  if (!parsed["_id"]?.trim()) throw new Error("_id is required");
  const list = db[col]; const i = list.findIndex(r => r["_id"] === parsed["_id"]);
  return { ...db, [col]: i >= 0 ? list.map((r, j) => j === i ? parsed : r) : [...list, parsed] };
}
export function deleteRecord(db: Db, col: string, id: string): Db { return { ...db, [col]: (db[col] ?? []).filter(r => r["_id"] !== id) }; }
export function cleanCache(db: Db): Db { return { ...db, cache: [] }; }
export function makeBackup(db: Db, kind: Backup["kind"], at: number): Backup { return { id: `B${at}`, at, kind, data: clone(db) }; }

/** Restore is allowed only after a backup of the current data taken after the last change. */
export function restore(current: Db, backup: Backup, backups: Backup[], lastChange: number): Db {
  const fresh = backups.some(b => b.id !== backup.id && b.at >= lastChange);
  if (!fresh) throw new Error("Create a backup of the current data before restoring");
  return clone(backup.data);
}
export function importDb(text: string): Db {
  let raw: unknown; try { raw = JSON.parse(text); } catch { throw new Error("File is not valid JSON"); }
  const r = z.record(z.string().regex(/^\w{1,40}$/), z.array(recSchema).max(5000)).safeParse(raw);
  if (!r.success) throw new Error("File is not a valid database export");
  return r.data;
}
export const dbSizeKb = (db: Db) => Math.round(new Blob([JSON.stringify(db)]).size / 102.4) / 10;
