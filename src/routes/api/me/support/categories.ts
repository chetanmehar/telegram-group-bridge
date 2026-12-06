import { createFileRoute } from '@tanstack/react-router';
import { withGatedDb } from '@/lib/backend/app-config.server';
import { api, requireActiveUser, requireUser } from '@/lib/backend/http.server';
import { enabledCategories } from '@/lib/backend/support.server';
export const Route = createFileRoute('/api/me/support/categories')({ server: { handlers: {
  GET: api(async ({ request }) => { const s = await requireUser(request); return withGatedDb(request, 'support', async db => { await requireActiveUser(db, s); return enabledCategories(db); }); }),
} } });
