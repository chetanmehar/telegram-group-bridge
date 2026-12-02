import { createFileRoute } from "@tanstack/react-router";
import { api, HttpError, requireUser } from "@/lib/backend/http.server";
import { withDb } from "@/lib/backend/mongo.server";
import { canUseProtected } from "@/lib/backend/users";
import { toRow } from "@/lib/backend/users.server";

export const Route = createFileRoute("/api/me/")({
  server: { handlers: { GET: api(async ({ request }) => {
    const s = await requireUser(request);
    return withDb(async (db) => {
      const [user, wallet, transactions, connectedAccounts] = await Promise.all([
        db.collection("users").findOne({ telegram_id: s.tgId }),
        db.collection("wallets").findOne({ telegramId: s.tgId }),
        db.collection("transactions").find({ telegramId: s.tgId }).sort({ createdAt: -1 }).limit(20).toArray(),
        db.collection('telegram_accounts').countDocuments({ user_id: s.tgId, connection_status: 'connected', removed_at: { $exists: false } }),
      ]);
      if (!user) throw new HttpError(404, "User not found");
      await db.collection("users").updateOne({ telegram_id: s.tgId }, { $set: { last_active: new Date() } });
      const plan = await db.collection("plans").findOne({ code: user["subscription_id"] ?? "free" });
      return { user: toRow({ ...user, connected_accounts: connectedAccounts, wallet_balance: wallet?.["balance"] ?? 0 }, new Map(plan ? [[String(plan["code"]), plan]] : [])), access: canUseProtected(user as { account_status?: string }), wallet: { balance: wallet?.["balance"] ?? 0, held: wallet?.["held"] ?? 0 }, transactions, isOwner: s.isOwner };
    });
  }) } },
});
