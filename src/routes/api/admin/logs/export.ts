import { createFileRoute } from '@tanstack/react-router';
import { api,requireOwner } from '@/lib/backend/http.server';
import { withDb } from '@/lib/backend/mongo.server';
import { exportLogs } from '@/lib/backend/logs.server';
import { parseLogQuery } from '@/lib/backend/logs';
export const Route=createFileRoute('/api/admin/logs/export')({server:{handlers:{GET:api(async({request})=>{const s=await requireOwner(request);const r=await withDb(db=>exportLogs(db,s.tgId,parseLogQuery(new URL(request.url).searchParams)));return new Response(r.csv,{headers:{'content-type':'text/csv; charset=utf-8','content-disposition':`attachment; filename="${r.filename}"`,'cache-control':'no-store'}});})}}});
