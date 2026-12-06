import { createFileRoute } from '@tanstack/react-router';
import { withGatedDb } from '@/lib/backend/app-config.server';
import { api, requireActiveUser, requireUser } from '@/lib/backend/http.server';
import { getMyTicket } from '@/lib/backend/support.server';
export const Route = createFileRoute('/api/me/support/tickets/$id')({ server: { handlers: {
  GET: api(async ({ request, params }) => { const s = await requireUser(request); return withGatedDb(request, 'support', async db => { await requireActiveUser(db, s); return getMyTicket(db, s.tgId, params['id'] ?? ''); }); }),
} } });
