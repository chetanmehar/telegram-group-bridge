import { createFileRoute } from "@tanstack/react-router";
import { withDb } from "@/lib/backend/mongo.server";
import { creditPayment } from "@/lib/backend/billing.server";
import { attributeNewUser } from "@/lib/backend/referrals.server";
import { verifiedContact } from "@/lib/backend/bot-contact";
import { parseStartCode, referralCodeFor } from "@/lib/backend/referrals";
import { asObjectId, safeEqual, telegramApi } from "@/lib/backend/payments.server";

// Telegram Bot webhook. Verified by the secret token Telegram sends back on every update (set via /api/admin/telegram/webhook).
// Stars top-ups are credited only from successful_payment whose payload, payer and Stars amount match the pending order.
type Update = {
  update_id?: number;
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
        // Only authenticated private bot updates prove contact; Mini App login alone never qualifies.
        const contact = verifiedContact(u);
        if (contact) {
          const now = new Date();
          if (contact.from) {
            const from = contact.from;
            const r = await db.collection("users").updateOne({ telegram_id: from.id }, { $setOnInsert: {
              telegram_id: from.id, username: from.username ?? null, first_name: from.first_name ?? null, last_name: from.last_name ?? null,
              account_status: "active", subscription_id: "free", wallet_balance: 0, registration_date: now, created_at: now, updated_at: now,
              forwarding_used: 0, connected_accounts: 0, referral_code: referralCodeFor(from.id), botContactAllowed: false,
            } }, { upsert: true });
            if (r.upsertedCount) {
              await db.collection("wallets").updateOne({ telegramId: from.id }, { $setOnInsert: { telegramId: from.id, balance: 0, held: 0, createdAt: now } }, { upsert: true });
              const code = parseStartCode(u.message?.text?.startsWith("/start") ? u.message.text : null);
              if (code) await attributeNewUser(db, from.id, code);
            }
          }
          // Updates are monotonic; retries of older updates cannot re-enable a blocked contact.
          await db.collection("users").updateOne({ telegram_id: contact.telegramId,
            $and: [ { $or: [{ bot_contact_update_id: { $lt: contact.updateId } }, { bot_contact_update_id: null }] },
              ...(contact.from || !contact.allowed ? [] : [{ bot_contact_verified_at: { $type: "date" } }]) ] },
            { $set: { botContactAllowed: contact.allowed, botBlocked: !contact.allowed, bot_contact_update_id: contact.updateId,
              ...(contact.from ? { bot_contact_verified_at: now, bot_contact_chat_id: contact.telegramId } : {}), updated_at: now } });
        }
        // Reply to /start in private chat with a button that opens the Mini App.
        const text = u.message?.text ?? "";
        const fromId = u.message?.from?.id;
        if (fromId && /^\/start(@\w+)?(\s|$)/i.test(text)) {
          const host = request.headers.get("x-forwarded-host") ?? new URL(request.url).host;
          const appUrl = process.env["PUBLIC_APP_URL"] || `https://${host}/`;
          try {
            await telegramApi("sendMessage", { chat_id: fromId, text: "Welcome to Yonic Forward Pro! Tap the button below to open the app.",
              reply_markup: { inline_keyboard: [[{ text: "Open App", web_app: { url: appUrl } }]] } });
          } catch (e) { console.error("Welcome reply failed:", e instanceof Error ? e.message : e); }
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
