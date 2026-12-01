import { createFileRoute } from "@tanstack/react-router";
import { api, HttpError, readJson, requireUser, requireActiveUser } from "@/lib/backend/http.server";
import { logActivity, withDb } from "@/lib/backend/mongo.server";
import { withdrawalRequest } from "@/lib/backend/schemas";

export const Route = createFileRoute("/api/me/withdrawals")({
  server: { handlers: {
    GET: api(async ({ request }) => {
      const s = await requireUser(request);
      return withDb((db) => db.collection("withdrawals").find({ telegramId: s.tgId }).sort({ createdAt: -1 }).limit(50).toArray());
    }),
    POST: api(async ({ request }) => {
      const s = await requireUser(request);
      const input = withdrawalRequest.parse(await readJson(request));
      return withDb(async (db) => {
        await requireActiveUser(db, s);
        const ins = await db.collection("withdrawals").insertOne({ ...input, telegramId: s.tgId, status: "holding", createdAt: new Date() });
        const held = await db.collection("wallets").updateOne({ telegramId: s.tgId, balance: { $gte: input.amount } }, { $inc: { balance: -input.amount, held: input.amount } });
        if (!held.modifiedCount) {
          await db.collection("withdrawals").deleteOne({ _id: ins.insertedId });
          throw new HttpError(400, "Insufficient balance");
        }
        await db.collection("withdrawals").updateOne({ _id: ins.insertedId }, { $set: { status: "pending" } });
        await logActivity(db, { telegramId: s.tgId, action: "withdrawal_request", meta: { amount: input.amount } });
        return { _id: ins.insertedId, status: "pending" };
      });
    }),
  } },
});
