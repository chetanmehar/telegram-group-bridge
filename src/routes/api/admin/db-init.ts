import { createFileRoute } from "@tanstack/react-router";
import { api, requireOwner } from "@/lib/backend/http.server";
import { ensureCollections, logActivity, withDb } from "@/lib/backend/mongo.server";
import { seedDefaultPlans } from "@/lib/backend/billing.server";

export const Route = createFileRoute("/api/admin/db-init")({
  server: { handlers: { POST: api(async ({ request }) => {
    const s = await requireOwner(request);
    return withDb(async (db) => { const r = { ...(await ensureCollections(db)), plansAdded: await seedDefaultPlans(db) }; await logActivity(db, { telegramId: s.tgId, action: "db_init", meta: r }); return r; });
  }) } },
});
