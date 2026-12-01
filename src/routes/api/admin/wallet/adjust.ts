import { createFileRoute } from "@tanstack/react-router";
import { api, HttpError, readJson, requireOwner } from "@/lib/backend/http.server";
import { logActivity, withDb } from "@/lib/backend/mongo.server";
import { walletAdjust } from "@/lib/backend/schemas";

// Atomic Owner balance adjustment; idempotencyKey blocks double-processing.
export const Route = createFileRoute("/api/admin/wallet/adjust")({
  server: { handlers: { POST: api(async ({ request }) => {
    const s = await requireOwner(request);
    const { telegramId, amount, reason, idempotencyKey } = walletAdjust.parse(await readJson(request));
    return withDb(async (db) => {
      if (!(await db.collection("users").findOne({ telegram_id: telegramId }))) throw new HttpError(404, "User not found");
      const tx = db.collection("transactions");
      if (await tx.findOne({ idempotencyKey })) throw new HttpError(409, "Already processed");
      const filter = amount < 0 ? { telegramId, balance: { $gte: -amount } } : { telegramId };
      const wallet = await db.collection("wallets").findOneAndUpdate(filter, { $inc: { balance: amount }, $set: { updatedAt: new Date() }, $setOnInsert: { held: 0, createdAt: new Date() } }, { upsert: amount > 0, returnDocument: "after" });
      if (!wallet) throw new HttpError(400, "Insufficient balance or wallet not found");
      await tx.insertOne({ idempotencyKey, telegramId, amount, type: amount > 0 ? "admin_credit" : "admin_debit", reason, status: "success", by: s.tgId, createdAt: new Date() });
      await db.collection("users").updateOne({ telegram_id: telegramId }, { $set: { wallet_balance: wallet["balance"], updated_at: new Date() } });
      await logActivity(db, { telegramId: s.tgId, action: "wallet_adjust", meta: { target: telegramId, amount, reason } });
      return { balance: wallet["balance"], held: wallet["held"] ?? 0 };
    });
  }) } },
});
