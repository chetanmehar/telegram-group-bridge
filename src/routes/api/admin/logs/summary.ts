import { createFileRoute } from '@tanstack/react-router';
import { api,readJson,requireOwner } from '@/lib/backend/http.server';
import { withDb } from '@/lib/backend/mongo.server';
import { logsSummary,loadRetention,saveRetention } from '@/lib/backend/logs.server';
export const Route=createFileRoute('/api/admin/logs/summary')({server:{handlers:{
 GET:api(async({request})=>{await requireOwner(request);return withDb(async db=>({...await logsSummary(db),retention:await loadRetention(db)}));}),
 PUT:api(async({request})=>{const s=await requireOwner(request);const body=await readJson(request);return withDb(db=>saveRetention(db,s.tgId,body));}),
}}});
