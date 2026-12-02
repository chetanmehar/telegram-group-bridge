import { createFileRoute } from "@tanstack/react-router";
import { api, readJson, requireUser } from "@/lib/backend/http.server";
import { withDb } from "@/lib/backend/mongo.server";
import { listGroups } from "@/lib/backend/groups.server";
export const Route = createFileRoute("/api/me/groups/export")({
 server: { handlers: { GET: api(async ({ request }) => {
 const actor = await requireUser(request);
 return withDb(db => listGroups(db, actor, Object.fromEntries(new URL(request.url).searchParams)));
 }) } },
});
