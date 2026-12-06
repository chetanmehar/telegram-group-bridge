<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Admin UI at `/users` uses labeled, in-memory demo records; presentation role drafts never authorize real operations because authenticated server-side roles are not connected.
- Validate admin demo edits and imported records with `src/lib/admin-demo.ts`; prepare Excel blobs before showing the download action to preserve browser user activation.
- User profile previews use in-memory edits and scoped theme tokens; security and login actions remain explicitly unavailable until authenticated services exist, so presentation controls never imply real account protection.
- Owner Notifications and Mini App share validated in-memory notification-store templates, targeted previews, pin/read state and settings; push/scheduled/automatic alerts never claim delivery without connected authenticated services, and historical preview messages retain their snapshots.
- Referral previews keep commission calculations in a tested browser-safe module; sample rewards never credit wallets, redeem bonuses or fund subscriptions without connected services.
- Admin and Mini App referral previews share referral-store settings; prospective rates and bonuses update immediately while recorded earnings retain their original amounts, and sample approvals never credit money.
- Owner Admin Panel lives at /admin with its own sidebar; sections without a page yet show a 'coming next' notice instead of fake controls.
- Plans and wallets use MongoDB billing APIs, not presentation stores; verified deposits and held withdrawals use atomic operations. Why: never treat previews as money.
- Groups use session-scoped MongoDB APIs and Telegram-verified identity/access; selectors and worker messages require Owner permissions. Why: prevent cross-user access and unverified forwarding.
- Forwarding uses scoped MongoDB APIs and a per-message worker queue; only Telegram acknowledgements count as sent, and interrupted submissions remain uncertain. Why: prevent duplicates and fake delivery.
- Accounts use scoped MongoDB APIs, worker QR auth, AES-GCM sessions and exclusive task leases; imports accept labels only and assignments require verified-owner consent. Why: prevent credential leaks, sharing and conflicting sends.
- Broadcasts use Owner-only MongoDB APIs, verified private-bot contact proof, GridFS media and a persistent Bot API queue; only message-ID acknowledgements count as delivered, and unknown submissions never retry. Why: prevent unsolicited messages, credential exposure and duplicate delivery.
- Content uses Owner-only MongoDB APIs (content_templates drafts with optimistic versions, content_versions history, GridFS content_media); the Mini App reads only live published snapshots from public /api/content/published, with real variable values or blanks, never samples. Why: drafts must never leak and publishing must be explicit.
- App Settings live in five MongoDB section collections (app_settings, registration_settings, system_limits, feature_flags, maintenance_settings) via Owner-only /api/admin/app-settings; /api/me routes go through withGatedDb (maintenance, feature flags, verified force-join; Owner never gated) and the worker re-reads flags/limits each loop. Why: disabled features and limits must stop working server-side, not just in the UI.
- Appearance uses Owner-only MongoDB APIs (/api/admin/appearance: appearance_settings draft/published singleton with optimistic versions, themes, theme_versions, GridFS branding_files + branding_assets metadata); the Mini App polls public /api/appearance/current (published only) and images are served only while published or to the Owner. New options default to "unchanged" so existing designs stay identical. Why: drafts must never reach users and uploads must be validated server-side.
- Support Help Desk (/admin/support) and Mini App /support share the validated in-memory support-store (tickets, FAQs, canned/auto replies, support settings); admin replies show in the Mini App only and are never claimed as Telegram deliveries until authenticated services exist.
- Scheduler & Automation (/admin/scheduler) and Mini App /schedule share the validated in-memory scheduler-store; the Owner sees every user's tasks, stopped tasks cannot resume, and no task ever runs or sends until authenticated services exist.
- Security uses Mongo security_sessions/security_logs/login_attempts/blocked_users/security_settings/rate_limits via security.server.ts; getSession checks every signed token against its stored session (revocation, expiry, device fingerprint, per-session rate limit, user blocks), and settings are clamped to hard bounds in security.ts. Why: a valid signature alone must never grant access and the UI must not be able to switch protections off.
- The Owner Telegram ID never appears in source, tests or docs; only the OWNER_TELEGRAM_ID env var. Why: the ID is the Admin Panel key and the repo is pushed to GitHub.
- Logs & Reports reads real collections through logs.server.ts SPECS (activity_logs, forwarding_logs, broadcasts, task_execution_logs as scheduler log, task_retries, security_logs, system_error_logs, system_logs, transactions) via Owner-only /api/admin/logs{,/summary,/export}; every row passes sanitize() and CSV cells are formula-escaped. Worker log writes are best-effort with unique dedupe_key; retention purge runs hourly in worker/logs-retention.mjs and never touches money/queue collections. Why: no fabricated stats, no credential leaks, logging must never block forwarding.
- Database preview uses db-demo; restore requires a backup newer than the last change. Why: prevent unprotected data loss.
- Integrations preview edits non-secret config only; API keys remain server secrets. Why: never expose credentials in browsers.
- Backend lives in TanStack server routes under src/routes/api (Koyeb wraps them in Express); shared logic in src/lib/backend. Errors go through `api()` in http.server.ts for consistent JSON.
- MongoDB uses the official driver with one client per request (Workers can't reuse sockets across requests); never cache data in server memory.
- Owner status is recomputed from OWNER_TELEGRAM_ID on every request; sessions are HMAC-signed from verified Telegram initData only. Never store or trust an owner role.
- Money collections (wallets, transactions, payments, withdrawals) are written only via atomic endpoints with idempotency keys and status-guarded updates, never generic CRUD.
- users and groups are snake_case; others keep telegramId. Owner user edits only via /api/admin/users (validated + logged).
- User writes call requireActiveUser so bans apply instantly; wallets is the balance source, users.wallet_balance a mirror.
- Browser /api calls go through src/lib/api-client.ts (Telegram initData sign-in; useMe polls 15s for sync).
- Billing: pure rules in src/lib/backend/billing.ts (tested), DB ops in billing.server.ts; pages use /api routes only. Wallet receives only verified money (Stars webhook, HMAC webhook, Owner manual check). Expiry runs lazily via processExpiries (no timers on Workers). Withdrawals pending→processing→completed/rejected, status-guarded. Gateway secrets referenced by env name only.

- Koyeb: build:koyeb → node-middleware output served by server/express.mjs; preview stays cloudflare. Telegram sending only in worker/worker.mjs (Koyeb Worker). Why: Koyeb hosting + always-on FloodWait backoff.
- Browser code imports notification constants from worker/notification-constants.mjs, never notification-core.mjs. Why: core imports mongodb, which crashes the browser bundle.
- Support uses Mongo support_* collections via /api/me/support (session-scoped; ownership in every query, internal notes filtered) with per-user idempotency keys, counter-based ticket IDs, status-guarded transitions, GridFS support_files and Support notices via autoNotify keyed per event; the in-memory support-store is removed. Why: users must never see others' tickets and retries must not duplicate.
- Scheduler uses Mongo scheduled_tasks/automation_rules/task_execution_logs/task_retries; worker/scheduler-engine.mjs claims due items with leases and only hands occurrences to the existing forwarding, broadcast and notification engines via `sched:<kind>:<id>:<occurrence>` keys (never sends Telegram itself). Users may schedule only their own forwarding tasks within plan scheduledTasks and App Settings limits; the in-memory scheduler-store is removed. Why: one delivery path, idempotent recovery, server-side limits.
