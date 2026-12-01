import { createFileRoute } from "@tanstack/react-router";
import { api, requireUser } from "@/lib/backend/http.server";
import { withDb } from "@/lib/backend/mongo.server";
import { myWallet } from "@/lib/backend/billing.server";

export const Route = createFileRoute("/api/me/wallet")({
  server: { handlers: { GET: api(async ({ request }) => { const s = await requireUser(request); return withDb((db) => myWallet(db, s.tgId)); }) } },
});
