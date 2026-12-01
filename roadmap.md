# Roadmap — Backend integration

1. [x] Database: MongoDB Atlas chosen — waiting on MONGO_URI secret
2. [x] Owner Telegram ID saved server-side (OWNER_TELEGRAM_ID); bot token still needed for initData checks
3. [ ] Telegram initData verification, Owner-only admin guard, sessions, login history
4. [ ] Collections/schemas, indexes, server functions replacing in-memory stores (plans, settings, content, theme first so Admin→Mini App sync is real)
5. [ ] Users, wallet (atomic, approvals, withdrawal requests + Owner approval), groups, referrals, notifications, support, scheduler, logs, backups
6. [ ] Payment provider verification + webhooks — waiting on provider choice
7. [ ] Forwarding engine — needs separate worker service for Telegram user accounts
8. [ ] Full browser test pass, desktop + mobile
