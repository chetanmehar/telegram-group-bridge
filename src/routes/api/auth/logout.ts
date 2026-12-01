import { createFileRoute } from "@tanstack/react-router";
import { SESSION_COOKIE } from "@/lib/backend/http.server";

export const Route = createFileRoute("/api/auth/logout")({
  server: { handlers: { POST: async () => new Response(JSON.stringify({ ok: true }), {
    headers: { "content-type": "application/json", "set-cookie": `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=0` },
  }) } },
});
