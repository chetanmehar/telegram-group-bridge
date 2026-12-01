import { createFileRoute } from "@tanstack/react-router";
import { api, readJson, requireUser, requireActiveUser } from "@/lib/backend/http.server";
import { logActivity, withDb } from "@/lib/backend/mongo.server";
import { depositRequest } from "@/lib/backend/schemas";

// Creates a pending payment order. Nothing is credited until the payment is verified.
export const Route = createFileRoute("/api/me/deposits")({
  server: { handlers: {
    GET: api(async ({ request }) => {
      const s = await requireUser(request);
      return withDb((db) => db.collection("payments").find({ telegramId: s.tgId }).sort({ createdAt: -1 }).limit(50).toArray());
    }),
    POST: api(async ({ request }) => {
      const s = await requireUser(request);
      const input = depositRequest.parse(await readJson(request));
      return withDb(async (db) => {
        await requireActiveUser(db, s);
        const r = await db.collection("payments").insertOne({ ...input, telegramId: s.tgId, status: "pending", createdAt: new Date() });
        await logActivity(db, { telegramId: s.tgId, action: "deposit_request", meta: { amount: input.amount, method: input.method } });
        return { _id: r.insertedId, status: "pending" };
      });
    }),
  } },
});
