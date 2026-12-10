# Roadmap — Backend integration

1. [ ] MONGO_URI + TELEGRAM_BOT_TOKEN not yet added (blocks all live DB/Telegram tests)
2. [x] Owner ID, initData verification, sessions (Step 1–2)
3. [x] Users Management on MongoDB (Step 2)
4. [x] Step 3 Plans/Subscriptions/Wallet/Payments/Withdrawals on MongoDB (live test waits on item 1)
5. [x] Step 4 integration code: scoped MongoDB CRUD, Telegram verification, imports/exports, Owner limits, audited actions, shared selectors and worker access checks
6. [ ] Step 4 live acceptance: genuine Telegram login, verified group/channel, Atlas CRUD/import/export, Owner changes read back in Mini App (blocked by MONGO_URI + TELEGRAM_BOT_TOKEN)
7. [x] Step 5 integration code: protected accounts APIs, official QR/two-step flow, AES-GCM sessions, consent assignment, exclusive worker leases, existing account-page integration and automated tests
12. [ ] Step 5 live acceptance: Atlas CRUD, real QR/two-step login, profile refresh, revocation, ownership/Owner sync and account forwarding (blocked by MONGO_URI, TELEGRAM_BOT_TOKEN, TELEGRAM_API_ID, TELEGRAM_API_HASH, ACCOUNT_SESSION_KEY and a running Koyeb worker)
13. [x] Step 6 integration code: scoped task/settings APIs, existing page connections, durable per-message queue, acknowledgement-only counts, scheduling/recovery, worker heartbeats, bounded retries and test/report coverage
15. [ ] Step 6 live acceptance: genuine Telegram sign-in, Atlas CRUD/transactions/indexes, authorized source/target/account, real text/media acknowledgement, FloodWait and Koyeb restart/shutdown tests (blocked by missing credentials and an authorized test group)
16. [x] Step 7 integration code: referral attribution, 3-level commissions, signup/first-deposit/milestone rewards, Owner settings/approvals/tree/export, Mini App sync
17. [ ] Step 7 live acceptance: real referral sign-up, verified deposit commission and approval credit (blocked by MONGO_URI + TELEGRAM_BOT_TOKEN)
18. [x] Step 8 integration: real broadcast CRUD, audience proof, media/templates, durable worker queue, controls, reports and tests
19. [ ] Step 8 live acceptance: Atlas CRUD, verified bot contact, actual text/media acknowledgements and Koyeb recovery (blocked by MONGO_URI + TELEGRAM_BOT_TOKEN and a running worker)
8. [x] Step 9 Content (MongoDB, live tests pending credentials)
9. [x] Step 10 App Settings · 11 Theme
20. [x] Step 12 Notifications: [x] 1 tests · [x] 2 Owner tabs · [x] 3 · [x] 4 · [x] 5 (live tests wait on item 1)
9. [x] Steps 13 Support · 14 Scheduler · 15 Security · 16 Logs
23. [x] Step 17 database dashboard, collection inspection, encrypted S3 backups, schedules, bounded safe restore, health, tests and report
24. [ ] Step 17 live acceptance (blocked by MONGO_URI, TELEGRAM_BOT_TOKEN, S3 provider/bucket/credentials, BACKUP_ENCRYPTION_KEY and deployed Koyeb worker; 12 MiB snapshot cap)
25. [ ] Step 18 Integrations (not started)
10. [ ] Step 19 Mini App sync for all pages · 20 audit · 21 full test pass
11. [x] Step 22 Koyeb: Express server, Dockerfiles, worker, DEPLOYMENT.md (built + run locally; not yet deployed)
