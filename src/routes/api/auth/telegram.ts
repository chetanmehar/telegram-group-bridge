import { safeAutoNotify } from "../../../../worker/notification-core.mjs";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { api, HttpError, readJson, SESSION_COOKIE } from "@/lib/backend/http.server";
import { logActivity, withDb } from "@/lib/backend/mongo.server";
import { loadSettings, registrationDecision } from "@/lib/backend/app-config.server";
import { attributeNewUser } from "@/lib/backend/referrals.server";
import { parseStartCode, referralCodeFor } from "@/lib/backend/referrals";
import { isOwnerId, signSession, verifyInitData } from "@/lib/backend/telegram-auth";

const body = z.object({ initData: z.string().min(10).max(4096) });
const SESSION_TTL = 60 * 60 * 12;

export const Route = createFileRoute("/api/auth/telegram")({
  server: {
    handlers: {
      POST: api(async ({ request }) => {
        const botToken = process.env["TELEGRAM_BOT_TOKEN"];
        const secret = process.env["SESSION_SECRET"];
        if (!botToken || !secret) throw new HttpError(503, "Telegram sign-in is not configured");
        const { initData } = body.parse(await readJson(request));
        const { user, startParam } = await verifyInitData(initData, botToken);
        const isOwner = isOwnerId(user.id, process.env["OWNER_TELEGRAM_ID"]);
        const sid = crypto.randomUUID();
        const profile = await withDb(async (db) => {
          const now = new Date();
          const settings = await loadSettings(db);
          const exists = !!(await db.collection("users").findOne({ telegram_id: user.id }, { projection: { _id: 1 } }));
          const refusal = registrationDecision(settings, { isOwner, exists, username: user.username });
          if (refusal) throw new HttpError(403, refusal, { code: "registration" });
          let created = false;
          const doc = await db.collection("users").findOneAndUpdate(
            { telegram_id: user.id },
            { $set: { username: user.username ?? null, first_name: user.first_name ?? null, last_name: user.last_name ?? null, profile_photo: user.photo_url ?? null, last_active: now, updated_at: now },
              $setOnInsert: { telegram_id: user.id, account_status: "active", subscription_id: "free", wallet_balance: 0, registration_date: now, created_at: now,
                forwarding_used: 0, connected_accounts: 0, referral_code: referralCodeFor(user.id), botContactAllowed: false } },
            { upsert: true, returnDocument: "after", includeResultMetadata: true },
          ).then((r) => { if (r.lastErrorObject?.["upserted"]) created = true; return r.value; });
          if (doc?.["account_status"] === "banned") throw new HttpError(403, "This account is banned");
          await db.collection("wallets").updateOne({ telegramId: user.id }, { $setOnInsert: { telegramId: user.id, balance: 0, held: 0, createdAt: now } }, { upsert: true });
          if (created) await safeAutoNotify(db, { event: "welcome", userId: user.id, key: String(user.id) });
          if (created && settings.referralRegistration && settings.features.referrals) await attributeNewUser(db, user.id, parseStartCode(startParam));
          await logActivity(db, { telegramId: user.id, action: isOwner ? "owner_login" : "login", meta: { sid, ua: request.headers.get("user-agent")?.slice(0, 200) } });
          return doc;
        });
        const token = await signSession({ tgId: user.id, sid, exp: Math.floor(Date.now() / 1000) + SESSION_TTL }, secret);
        return new Response(JSON.stringify({ ok: true, data: { token, isOwner, user: profile } }), {
          headers: { "content-type": "application/json", "cache-control": "no-store",
            "set-cookie": `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=${SESSION_TTL}` },
        });
      }),
    },
  },
});
