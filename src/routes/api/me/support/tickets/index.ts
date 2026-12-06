import { createFileRoute } from '@tanstack/react-router';
import { withGatedDb } from '@/lib/backend/app-config.server';
import { api, readJson, requireActiveUser, requireUser } from '@/lib/backend/http.server';
import { createTicket, listMyTickets } from '@/lib/backend/support.server';
// Signed-in user's own tickets; identity comes only from the verified session.
export const Route = createFileRoute('/api/me/support/tickets/')({ server: { handlers: {
  GET: api(async ({ request }) => { const s = await requireUser(request); return withGatedDb(request, 'support', async db => { await requireActiveUser(db, s); return listMyTickets(db, s.tgId, Object.fromEntries(new URL(request.url).searchParams)); }); }),
  POST: api(async ({ request }) => { const s = await requireUser(request); const body = await readJson(request); return withGatedDb(request, 'support', async db => { const u = await requireActiveUser(db, s); return createTicket(db, { tgId: s.tgId, username: (u['username'] as string | undefined) ?? null }, body); }); }),
} } });
