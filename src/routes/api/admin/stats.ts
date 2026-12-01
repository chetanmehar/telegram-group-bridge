import { createFileRoute } from "@tanstack/react-router";
import { api, requireOwner } from "@/lib/backend/http.server";
import { withDb } from "@/lib/backend/mongo.server";

export const Route = createFileRoute("/api/admin/stats")({
  server: { handlers: { GET: api(async ({ request }) => {
    await requireOwner(request);
    return withDb(async (db) => {
      const weekAgo = new Date(Date.now() - 7 * 864e5);
      const [users, activeUsers, banned, groups, accounts, runningTasks, pendingPayments, pendingWithdrawals, revenue] = await Promise.all([
        db.collection("users").countDocuments(), db.collection("users").countDocuments({ account_status: "active", last_active: { $gte: weekAgo } }),
        db.collection("users").countDocuments({ account_status: "banned" }), db.collection("groups").countDocuments(), db.collection("telegram_accounts").countDocuments(),
        db.collection("forwarding_tasks").countDocuments({ status: "running" }), db.collection("payments").countDocuments({ status: "pending" }),
        db.collection("withdrawals").countDocuments({ status: "pending" }),
        db.collection("payments").aggregate<{ total: number }>([{ $match: { status: "success" } }, { $group: { _id: null, total: { $sum: "$amount" } } }]).toArray(),
      ]);
      return { users, activeUsers, banned, groups, accounts, runningTasks, pendingPayments, pendingWithdrawals, revenue: revenue[0]?.total ?? 0 };
    });
  }) } },
});
