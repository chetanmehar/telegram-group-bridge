import { createFileRoute } from "@tanstack/react-router";
import { withDb } from "@/lib/backend/mongo.server";
import { creditPayment } from "@/lib/backend/billing.server";
import { attributeNewUser } from "@/lib/backend/referrals.server";
import { parseStartCode, referralCodeFor } from "@/lib/backend/referrals";
import { asObjectId, safeEqual, telegramApi } from "@/lib/backend/payments.server";

// Telegram Bot webhook. Verified by the secret token Telegram sends back on every update (set via /api/admin/telegram/webhook).
// Stars top-ups are credited only from successful_payment whose payload, payer and Stars amount match the pending order.
type Update = {
  pre_checkout_query?: { id: string; from: { id: number }; currency: string; total_amount: number; invoice_payload: string };
  message?: { text?: string; from?: { id: number; username?: string; first_name?: string; last_name?: string; is_bot?: boolean }; successful_payment?: { currency: string; total_amount: number; invoice_payload: string; telegram_payment_charge_id: string } };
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
        // "/start CODE" from a brand-new Telegram user records referral attribution (Telegram-signed update, verified above).
        const from = u.message?.from; const code = parseStartCode(u.message?.text?.startsWith("/start") ? u.message.text : null);
        if (from && !from.is_bot && code) {
          const now = new Date();
          const r = await db.collection("users").updateOne({ telegram_id: from.id }, { $setOnInsert: { telegram_id: from.id, username: from.username ?? null, first_name: from.first_name ?? null, last_name: from.last_name ?? null,
            account_status: "active", subscription_id: "free", wallet_balance: 0, registration_date: now, created_at: now, updated_at: now, forwarding_used: 0, connected_accounts: 0, referral_code: referralCodeFor(from.id), botContactAllowed: true } }, { upsert: true });
          if (r.upsertedCount) { await db.collection("wallets").updateOne({ telegramId: from.id }, { $setOnInsert: { telegramId: from.id, balance: 0, held: 0, createdAt: now } }, { upsert: true }); await attributeNewUser(db, from.id, code); }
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
