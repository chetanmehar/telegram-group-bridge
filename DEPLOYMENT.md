# Deploying Yonic Forward Pro to Koyeb (from GitHub)

## Repository layout
```
src/                 UI (Mini App + Owner Admin Panel) and API routes (src/routes/api, src/lib/backend)
server/express.mjs   Express web server that hosts the production build
worker/worker.mjs    Always-on worker: forwarding queue + scheduled tasks (Telegram Bot API, FloodWait-aware)
Dockerfile           Web service image
Dockerfile.worker    Worker service image
.env.example         Every environment variable (no real values)
```

## 1. MongoDB Atlas
1. Create a cluster and a database user.
2. Network Access → allow Koyeb egress (or 0.0.0.0/0 with a strong password).
3. Copy the `mongodb+srv://…` string → `MONGO_URI`.

## 2. Koyeb web service
1. Create Service → GitHub → this repository, branch `main`.
2. Builder: **Dockerfile** (`Dockerfile`). Port **8000**, protocol HTTP, health check path `/api/health`.
3. Environment variables (as Secrets): `MONGO_URI`, `MONGO_DB_NAME`, `TELEGRAM_BOT_TOKEN`, `OWNER_TELEGRAM_ID`, `SESSION_SECRET`, plus gateway secrets you use.
4. Deploy, open `https://<app>.koyeb.app/api/health` → `database` must read `ok`.
5. Call `POST /api/admin/db-init` once as Owner (from the Admin Panel) to create collections and indexes.

## 3. Koyeb worker service
1. Create Service → same repository → service type **Worker**.
2. Builder: Dockerfile, path `Dockerfile.worker`. Same `MONGO_URI`, `MONGO_DB_NAME`, `TELEGRAM_BOT_TOKEN`.
3. Run **one** instance (task claiming is atomic, but one instance keeps Telegram rates predictable).

## 4. Telegram
- BotFather → `/setmenubutton` / `/newapp` → Mini App URL `https://<app>.koyeb.app/`.
- Add the bot to every target group/channel (admin in channels); the worker cannot post anywhere else.
- Payment webhooks point to `https://<app>.koyeb.app/api/public/...` routes.

## Local production check
```
npm install
npm run build:koyeb
PORT=8000 npm start         # web
npm run worker              # worker (needs MONGO_URI + TELEGRAM_BOT_TOKEN)
```

## What the worker does today
- Moves due `scheduled_tasks` of kind `forward` into `forwarding_tasks` and advances repeats.
- Sends queued `forwarding_tasks` with copyMessage/forwardMessage only to groups that are active and forwarding-allowed, waits `delaySec` between groups and a minimum interval between messages, honours Telegram 429 `retry_after`, and stops between messages when the Owner pauses/stops a task.
- Broadcast and reminder schedule kinds are logged but not yet executed.
