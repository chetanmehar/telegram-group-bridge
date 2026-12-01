# Roadmap — Backend integration

1. [ ] MONGO_URI + TELEGRAM_BOT_TOKEN not yet added (user declined form)
2. [x] Owner Telegram ID saved server-side (OWNER_TELEGRAM_ID); bot token still needed for initData checks
3. [x] initData verification, Owner guard, sessions, login history (needs TELEGRAM_BOT_TOKEN to sign in)
4. [~] Collections/schemas, indexes, APIs done; next: wire pages replacing in-memory stores (plans, settings, content, theme first so Admin→Mini App sync is real)
5. [ ] Users, wallet (atomic, approvals, withdrawal requests + Owner approval), groups, referrals, notifications, support, scheduler, logs, backups
6. [ ] Payment provider verification + webhooks — waiting on provider choice
7. [ ] Forwarding engine — needs separate worker service for Telegram user accounts
8. [ ] Full browser test pass, desktop + mobile
