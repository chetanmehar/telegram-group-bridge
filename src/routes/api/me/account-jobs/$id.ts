import { createFileRoute } from '@tanstack/react-router';
import { api, readJson, requireUser } from '@/lib/backend/http.server';
import { withDb } from '@/lib/backend/mongo.server';
import { accountJob } from '@/lib/backend/accounts.server';
export const Route = createFileRoute('/api/me/account-jobs/$id')({ server: { handlers: {
 GET: api(async ({ request, params }) => { const actor = await requireUser(request); return withDb(db => accountJob(db, actor, params['id'] ?? '')); }),
 POST: api(async ({ request, params }) => { const actor = await requireUser(request); const body = await readJson(request); return withDb(db => accountJob(db, actor, params['id'] ?? '', body)); }),
} } });
