import { createFileRoute } from "@tanstack/react-router";
import { api, readJson, requireUser, requireActiveUser } from "@/lib/backend/http.server";
import { withDb } from "@/lib/backend/mongo.server";
import { withdrawalInput } from "@/lib/backend/billing";
import { requestWithdrawal } from "@/lib/backend/billing.server";

export const Route = createFileRoute("/api/me/withdrawals")({
  server: { handlers: {
    GET: api(async ({ request }) => {
      const s = await requireUser(request);
      return withDb((db) => db.collection("withdrawals").find({ telegramId: s.tgId, status: { $ne: "holding" } }).sort({ createdAt: -1 }).limit(50).toArray());
    }),
    POST: api(async ({ request }) => {
      const s = await requireUser(request);
      const input = withdrawalInput.parse(await readJson(request));
      return withDb(async (db) => { await requireActiveUser(db, s); return requestWithdrawal(db, s.tgId, input); });
    }),
  } },
});
