import { createFileRoute } from '@tanstack/react-router';
import { api,requireOwner } from '@/lib/backend/http.server';
import { withDb } from '@/lib/backend/mongo.server';
import { listLogs } from '@/lib/backend/logs.server';
import { parseLogQuery } from '@/lib/backend/logs';
export const Route=createFileRoute('/api/admin/logs/')({server:{handlers:{GET:api(async({request})=>{await requireOwner(request);return withDb(db=>listLogs(db,parseLogQuery(new URL(request.url).searchParams)));})}}});
