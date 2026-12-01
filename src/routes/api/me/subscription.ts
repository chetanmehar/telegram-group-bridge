import { createFileRoute } from "@tanstack/react-router";
import { api, readJson, requireActiveUser, requireUser } from "@/lib/backend/http.server";
import { withDb } from "@/lib/backend/mongo.server";
import { subscriptionAction } from "@/lib/backend/billing";
import { mySubscription, userSubscriptionAction } from "@/lib/backend/billing.server";

export const Route = createFileRoute("/api/me/subscription")({
  server: { handlers: {
    GET: api(async ({ request }) => { const s = await requireUser(request); return withDb((db) => mySubscription(db, s.tgId)); }),
    POST: api(async ({ request }) => {
      const s = await requireUser(request);
      const a = subscriptionAction.parse(await readJson(request));
      return withDb(async (db) => { await requireActiveUser(db, s); return userSubscriptionAction(db, s.tgId, a); });
    }),
  } },
});
