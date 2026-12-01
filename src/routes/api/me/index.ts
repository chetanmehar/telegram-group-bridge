import { createFileRoute } from "@tanstack/react-router";
import { api, HttpError, requireUser } from "@/lib/backend/http.server";
import { withDb } from "@/lib/backend/mongo.server";

export const Route = createFileRoute("/api/me/")({
  server: { handlers: { GET: api(async ({ request }) => {
    const s = await requireUser(request);
    return withDb(async (db) => {
      const [user, wallet, transactions] = await Promise.all([
        db.collection("users").findOne({ telegramId: s.tgId }),
        db.collection("wallets").findOne({ telegramId: s.tgId }),
        db.collection("transactions").find({ telegramId: s.tgId }).sort({ createdAt: -1 }).limit(20).toArray(),
      ]);
      if (!user) throw new HttpError(404, "User not found");
      return { user, wallet: { balance: wallet?.["balance"] ?? 0, held: wallet?.["held"] ?? 0 }, transactions, isOwner: s.isOwner };
    });
  }) } },
});
