import { createFileRoute } from "@tanstack/react-router";
import { withDb } from "@/lib/backend/mongo.server";
import { creditPayment } from "@/lib/backend/billing.server";
import { asObjectId, safeEqual, telegramApi } from "@/lib/backend/payments.server";

// Telegram Bot webhook. Verified by the secret token Telegram sends back on every update (set via /api/admin/telegram/webhook).
// Stars top-ups are credited only from successful_payment whose payload, payer and Stars amount match the pending order.
type Update = {
  pre_checkout_query?: { id: string; from: { id: number }; currency: string; total_amount: number; invoice_payload: string };
  message?: { from?: { id: number }; successful_payment?: { currency: string; total_amount: number; invoice_payload: string; telegram_payment_charge_id: string } };
};
export const Route = createFileRoute("/api/public/telegram/webhook")({
  server: { handlers: { POST: async ({ request }) => {
    const secret = process.env["TELEGRAM_WEBHOOK_SECRET"];
    const got = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
    if (!secret || !safeEqual(got, secret)) return new Response("Forbidden", { status: 403 });
    let u: Update; try { u = (await request.json()) as Update; } catch { return new Response("Bad request", { status: 400 }); }
    try {
      await withDb(async (db) => {
        const q = u.pre_checkout_query;
        if (q) {
          const id = asObjectId(q.invoice_payload);
          const p = id ? await db.collection("payments").findOne({ _id: id, status: "pending" }) : null;
          const ok = !!p && q.currency === "XTR" && q.total_amount === p["stars"] && q.from.id === p["telegramId"];
          await telegramApi("answerPreCheckoutQuery", ok ? { pre_checkout_query_id: q.id, ok: true } : { pre_checkout_query_id: q.id, ok: false, error_message: "This order is no longer valid. Please create a new one." });
        }
        const sp = u.message?.successful_payment;
        if (sp) {
          const id = asObjectId(sp.invoice_payload);
          const p = id ? await db.collection("payments").findOne({ _id: id }) : null;
          if (id && p && sp.currency === "XTR" && sp.total_amount === p["stars"] && u.message?.from?.id === p["telegramId"]) {
            await creditPayment(db, id, "telegram_stars", { providerRef: sp.telegram_payment_charge_id });
          } else console.error("Stars payment did not match an order", sp.invoice_payload);
        }
      });
    } catch (e) { console.error("Telegram webhook error:", e instanceof Error ? e.message : e); return new Response("Retry", { status: 500 }); }
    return new Response("ok");
  } } },
});
