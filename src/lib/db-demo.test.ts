import { describe, it, expect } from "vitest";
import { initialDb, makeBackup, restore, upsertRecord, deleteRecord, importDb, cleanCache } from "./db-demo";
describe("database demo", () => {
  it("blocks restore without a backup taken after the last change", () => {
    const old = makeBackup(initialDb, "Daily", 100);
    expect(() => restore(initialDb, old, [old], 200)).toThrow(/backup/);
    const pre = makeBackup(initialDb, "Manual", 300);
    expect(restore(initialDb, old, [old, pre], 200)["users"]).toHaveLength(3);
  });
  it("adds, edits and deletes records", () => {
    let db = upsertRecord(initialDb, "plans", { _id: "p5", name: "Max", price: "1499" });
    db = upsertRecord(db, "plans", { _id: "p5", name: "Max", price: "1299" });
    expect(db["plans"]!.find(p => p["_id"] === "p5")!["price"]).toBe("1299");
    expect(deleteRecord(db, "plans", "p5")["plans"]).toHaveLength(4);
    expect(() => upsertRecord(db, "plans", { name: "x" })).toThrow();
  });
  it("cleans cache and rejects bad imports", () => {
    expect(cleanCache(initialDb)["cache"]).toHaveLength(0);
    expect(() => importDb("{bad")).toThrow();
    expect(importDb(JSON.stringify({ a: [{ _id: "1" }] }))["a"]).toHaveLength(1);
  });
});
