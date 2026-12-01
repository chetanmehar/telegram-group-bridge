import { createFileRoute } from "@tanstack/react-router";
import { api, requireUser } from "@/lib/backend/http.server";
import { withDb } from "@/lib/backend/mongo.server";

// Everything the Mini App needs from Owner settings; read fresh on each request so Admin changes show immediately.
export const Route = createFileRoute("/api/app/config")({
  server: { handlers: { GET: api(async ({ request }) => {
    await requireUser(request);
    return withDb(async (db) => {
      const [plans, settings, theme, templates, faqs] = await Promise.all([
        db.collection("plans").find({ active: true }).sort({ sortOrder: 1 }).toArray(),
        db.collection("app_settings").findOne({ key: "global" }),
        db.collection("themes").findOne({ key: "active" }),
        db.collection("templates").find({ enabled: true }).toArray(),
        db.collection("faqs").find({ enabled: true }).sort({ order: 1 }).toArray(),
      ]);
      return { plans, settings: settings?.["values"] ?? null, theme: theme?.["values"] ?? null, templates, faqs };
    });
  }) } },
});
