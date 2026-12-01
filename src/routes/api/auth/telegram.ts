import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { api, HttpError, readJson, SESSION_COOKIE } from "@/lib/backend/http.server";
import { logActivity, withDb } from "@/lib/backend/mongo.server";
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
        const { user } = await verifyInitData(initData, botToken);
        const isOwner = isOwnerId(user.id, process.env["OWNER_TELEGRAM_ID"]);
        const sid = crypto.randomUUID();
        const profile = await withDb(async (db) => {
          const now = new Date();
          const doc = await db.collection("users").findOneAndUpdate(
            { telegramId: user.id },
            { $set: { username: user.username, firstName: user.first_name, photoUrl: user.photo_url, lastActiveAt: now },
              $setOnInsert: { telegramId: user.id, status: "active", createdAt: now, botContactAllowed: false } },
            { upsert: true, returnDocument: "after" },
          );
          if (doc?.["status"] === "banned") throw new HttpError(403, "This account is banned");
          await db.collection("wallets").updateOne({ telegramId: user.id }, { $setOnInsert: { telegramId: user.id, balance: 0, held: 0, createdAt: now } }, { upsert: true });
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
