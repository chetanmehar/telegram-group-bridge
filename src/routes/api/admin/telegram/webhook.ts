import { createFileRoute } from "@tanstack/react-router";
import { api, HttpError, requireOwner } from "@/lib/backend/http.server";
import { telegramApi } from "@/lib/backend/payments.server";

// Registers this app's Telegram webhook (needed for Stars payment confirmation) with the secret token Telegram echoes back.
export const Route = createFileRoute("/api/admin/telegram/webhook")({
  server: { handlers: { POST: api(async ({ request }) => {
    await requireOwner(request);
    const secret = process.env["TELEGRAM_WEBHOOK_SECRET"];
    if (!secret) throw new HttpError(503, "TELEGRAM_WEBHOOK_SECRET missing");
    const origin = new URL(request.url).origin;
    if (!origin.startsWith("https://")) throw new HttpError(400, "Webhook needs the published https address");
    const url = `${origin}/api/public/telegram/webhook`;
    await telegramApi("setWebhook", { url, secret_token: secret, allowed_updates: ["message", "pre_checkout_query", "my_chat_member"] });
    return { url };
  }) } },
});
