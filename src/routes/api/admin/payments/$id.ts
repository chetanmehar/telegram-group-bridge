import { createFileRoute } from "@tanstack/react-router";
import { api, HttpError, readJson, requireOwner } from "@/lib/backend/http.server";
import { logActivity, withDb } from "@/lib/backend/mongo.server";
import { oid } from "@/lib/backend/crud.server";
import { decision } from "@/lib/backend/schemas";

// Owner's manual confirmation of a pending deposit (e.g. UPI checked in the bank app). Credits the wallet exactly once.
export const Route = createFileRoute("/api/admin/payments/$id")({
  server: { handlers: { POST: api(async ({ request, params }) => {
    const s = await requireOwner(request);
    const { action, note } = decision.parse(await readJson(request));
    return withDb(async (db) => {
      const p = await db.collection("payments").findOneAndUpdate(
        { _id: oid(params["id"]), status: "pending" },
        { $set: { status: action === "approve" ? "success" : "failed", verifiedBy: "owner_manual", note, decidedBy: s.tgId, decidedAt: new Date() } },
        { returnDocument: "after" },
      );
      if (!p) throw new HttpError(409, "Payment is not pending");
      if (action === "approve") {
        await db.collection("transactions").insertOne({ idempotencyKey: `pay:${String(p["_id"])}`, telegramId: p["telegramId"], amount: p["amount"], type: "deposit", status: "success", createdAt: new Date() });
        await db.collection("wallets").updateOne({ telegramId: p["telegramId"] }, { $inc: { balance: Number(p["amount"]) }, $setOnInsert: { held: 0, createdAt: new Date() }, $set: { updatedAt: new Date() } }, { upsert: true });
      }
      await logActivity(db, { telegramId: s.tgId, action: `payment_${action}`, meta: { id: params["id"] } });
      return p;
    });
  }) } },
});
