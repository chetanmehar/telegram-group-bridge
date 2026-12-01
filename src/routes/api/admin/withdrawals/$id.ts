import { createFileRoute } from "@tanstack/react-router";
import { api, HttpError, readJson, requireOwner } from "@/lib/backend/http.server";
import { logActivity, withDb } from "@/lib/backend/mongo.server";
import { oid } from "@/lib/backend/crud.server";
import { decision } from "@/lib/backend/schemas";

// Owner decides a pending withdrawal. Only a pending request can change, so each is processed once.
export const Route = createFileRoute("/api/admin/withdrawals/$id")({
  server: { handlers: { POST: api(async ({ request, params }) => {
    const s = await requireOwner(request);
    const { action, note } = decision.parse(await readJson(request));
    return withDb(async (db) => {
      const w = await db.collection("withdrawals").findOneAndUpdate(
        { _id: oid(params["id"]), status: "pending" },
        { $set: { status: action === "approve" ? "approved" : "rejected", note, decidedBy: s.tgId, decidedAt: new Date() } },
        { returnDocument: "after" },
      );
      if (!w) throw new HttpError(409, "Withdrawal is not pending");
      const amount = Number(w["amount"]);
      const inc = action === "approve" ? { held: -amount } : { held: -amount, balance: amount };
      await db.collection("wallets").updateOne({ telegramId: w["telegramId"] }, { $inc: inc, $set: { updatedAt: new Date() } });
      await db.collection("transactions").insertOne({ idempotencyKey: `wd:${String(w["_id"])}:${action}`, telegramId: w["telegramId"], amount: action === "approve" ? -amount : 0, type: action === "approve" ? "withdrawal" : "withdrawal_refund", status: "success", createdAt: new Date() });
      await logActivity(db, { telegramId: s.tgId, action: `withdrawal_${action}`, meta: { id: params["id"], amount } });
      return w;
    });
  }) } },
});
