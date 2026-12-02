import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { Database, HardDriveDownload, History, Upload, Download, Trash2, Pencil, Plus, Activity, Gauge, Sparkles, AlertTriangle, RotateCcw } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { initialDb, upsertRecord, deleteRecord, cleanCache, makeBackup, restore, importDb, dbSizeKb, type Backup, type Rec } from "@/lib/db-demo";
import { downloadFile } from "@/lib/admin-demo";

export const Route = createFileRoute("/admin_/database")({ head: () => ({ meta: [
  { title: "Database & Backup Manager — Yonic Forward Pro Admin" }, { name: "description", content: "Owner preview of database collections, records, backups, restore and health." },
  { property: "og:title", content: "Database & Backup Manager — Yonic Forward Pro Admin" }, { property: "og:description", content: "Manage collections, backups and restore safely." },
  { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
] }), component: DatabasePage });

const Box = ({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) => <section className="glass min-w-0 rounded-xl p-3"><h2 className="mb-2 flex items-center gap-2 font-bold">{icon}{title}</h2>{children}</section>;
const field = "w-full min-w-0 rounded-md border border-border bg-input p-2 text-sm outline-hidden focus:border-primary";
const fmt = (t: number) => new Date(t).toLocaleString();

function DatabasePage() {
  const [db, setDb] = useState(initialDb); const [col, setCol] = useState("users");
  const [lastChange, setLastChange] = useState(() => Date.now());
  const [backups, setBackups] = useState<Backup[]>(() => [makeBackup(initialDb, "Daily", Date.now() - 86400000), makeBackup(initialDb, "Weekly", Date.now() - 4 * 86400000)]);
  const [schedule, setSchedule] = useState({ Daily: true, Weekly: true, Monthly: false });
  const [edit, setEdit] = useState<string | null>(null); const [notice, setNotice] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const change = (fn: () => typeof db, ok: string) => { try { setDb(fn()); setLastChange(Date.now()); setNotice(ok); setEdit(null); } catch (e) { setNotice(e instanceof Error ? e.message : "Something went wrong"); } };
  const rows = db[col] ?? [];
  const keys = Array.from(new Set(rows.flatMap(r => Object.keys(r)))).slice(0, 6);
  const backupNow = () => { const b = makeBackup(db, "Manual", Date.now()); setBackups([b, ...backups]); setNotice("Backup created"); };
  const doRestore = (b: Backup) => { try { setDb(restore(db, b, backups, lastChange)); setLastChange(Date.now()); setConfirmId(null); setNotice(`Restored backup from ${fmt(b.at)}`); } catch (e) { setNotice(e instanceof Error ? e.message : "Restore failed"); } };
  const exportJson = (d: object, name: string) => downloadFile(new Blob([JSON.stringify(d, null, 2)], { type: "application/json" }), name);
  const total = Object.values(db).reduce((n, r) => n + r.length, 0);

  return (
    <AdminShell>
      <section className="glass flex flex-wrap items-center gap-4 rounded-xl border-primary p-4"><Database className="size-14 shrink-0 text-success" /><div className="min-w-0 flex-1"><h1 className="text-2xl font-extrabold italic">Database & Backup Manager</h1><p className="text-sm text-muted-foreground">Manage, back up and safely restore your Mini App data.</p></div></section>
      <p className="flex items-start gap-2 rounded-lg border border-gold/60 p-2 text-xs text-gold"><AlertTriangle className="size-4 shrink-0" />MongoDB: Not connected. This page works on sample data that resets on refresh.</p>
      {notice && <p role="status" className="rounded-lg border border-primary p-2 text-sm">{notice}</p>}
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">{[["Connection", "Not connected"], ["Collections", String(Object.keys(db).length)], ["Records", String(total)], ["Storage used", `${dbSizeKb(db)} KB`]].map(([l, v]) => <div key={l} className="glass rounded-xl p-3"><p className="text-xs text-muted-foreground">{l}</p><p className="text-lg font-extrabold">{v}</p></div>)}</div>

      <div className="grid gap-3 xl:grid-cols-[minmax(0,220px)_minmax(0,1fr)]">
        <Box title="Collections" icon={<Database className="size-5" />}><ul className="space-y-1">{Object.entries(db).map(([n, r]) => <li key={n}><button onClick={() => { setCol(n); setEdit(null); }} className={`flex w-full justify-between rounded-md px-2 py-1.5 text-sm ${col === n ? "btn-glow" : "glass"}`}><span>{n}</span><span>{r.length}</span></button></li>)}</ul></Box>
        <Box title={`Records: ${col}`} icon={<Pencil className="size-5" />}>
          <div className="mb-2 flex flex-wrap gap-2 text-sm">
            <button onClick={() => setEdit(JSON.stringify({ _id: `${col[0]}${Date.now() % 10000}`, ...Object.fromEntries(keys.filter(k => k !== "_id").map(k => [k, ""])) }, null, 2))} className="btn-glow flex items-center gap-1 rounded-md px-3 py-1.5"><Plus className="size-4" />Add Record</button>
            <button onClick={() => exportJson(db, "yonic-database-export.json")} className="glass flex items-center gap-1 rounded-md px-3 py-1.5"><Download className="size-4" />Export Data</button>
            <label className="glass flex cursor-pointer items-center gap-1 rounded-md px-3 py-1.5"><Upload className="size-4" />Import Data<input type="file" accept="application/json" className="hidden" onChange={async e => { const f = e.target.files?.[0]; e.target.value = ""; if (f) { const t = await f.text(); change(() => ({ ...db, ...importDb(t) }), "Data imported"); } }} /></label>
          </div>
          {edit !== null && <div className="mb-2 grid gap-2"><textarea aria-label="Record JSON" rows={6} value={edit} onChange={e => setEdit(e.target.value)} className={`${field} font-mono`} /><div className="flex gap-2"><button onClick={() => change(() => { let r: Rec; try { r = JSON.parse(edit); } catch { throw new Error("Record is not valid JSON"); } return upsertRecord(db, col, r); }, "Record saved")} className="btn-glow rounded-md px-3 py-1.5 text-sm">Save Record</button><button onClick={() => setEdit(null)} className="glass rounded-md px-3 py-1.5 text-sm">Cancel</button></div></div>}
          <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm"><thead className="text-xs text-muted-foreground"><tr>{keys.map(k => <th key={k} className="p-1.5">{k}</th>)}<th /></tr></thead>
            <tbody>{rows.map(r => <tr key={r["_id"]} className="border-t border-border">{keys.map(k => <td key={k} className="p-1.5">{r[k]}</td>)}<td className="whitespace-nowrap text-right"><button aria-label={`Edit ${r["_id"]}`} onClick={() => setEdit(JSON.stringify(r, null, 2))}><Pencil className="size-4" /></button> <button aria-label={`Delete ${r["_id"]}`} onClick={() => change(() => deleteRecord(db, col, r["_id"]!), "Record deleted")}><Trash2 className="size-4 text-destructive" /></button></td></tr>)}
              {!rows.length && <tr><td className="p-3 text-muted-foreground">No records</td></tr>}</tbody></table></div>
        </Box>
      </div>

      <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
        <Box title="Backups" icon={<HardDriveDownload className="size-5" />}>
          <button onClick={backupNow} className="btn-glow mb-2 w-full rounded-md p-2 font-bold">Create Manual Backup</button>
          {(["Daily", "Weekly", "Monthly"] as const).map(k => <label key={k} className="flex justify-between border-b border-border py-1.5 text-sm">Automatic {k} Backup<input type="checkbox" role="switch" aria-label={`Automatic ${k} Backup`} checked={schedule[k]} onChange={e => setSchedule({ ...schedule, [k]: e.target.checked })} className="size-4 accent-primary" /></label>)}
          <p className="mt-2 text-xs text-gold">Schedule is a draft — automatic backups start once the database is connected.</p>
        </Box>
        <Box title="Backup History & Restore" icon={<History className="size-5" />}>
          <p className="mb-2 text-xs text-muted-foreground">Restore needs a backup of the current data first, so nothing is lost by mistake.</p>
          <ul className="space-y-2 text-sm">{backups.map(b => <li key={b.id} className="border-b border-border pb-2"><div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"><span className="min-w-0">{b.kind} · {fmt(b.at)}</span><span className="flex gap-2"><button aria-label={`Download backup ${fmt(b.at)}`} onClick={() => exportJson(b.data, `yonic-backup-${b.at}.json`)}><Download className="size-4" /></button><button aria-label={`Restore backup ${fmt(b.at)}`} onClick={() => setConfirmId(b.id)}><RotateCcw className="size-4 text-gold" /></button></span></div>
            {confirmId === b.id && <div className="mt-2 grid gap-2 rounded-md border border-gold p-2 text-xs"><span>Current data will be replaced.</span><div className="flex flex-wrap gap-2"><button onClick={backupNow} className="glass rounded-md px-2 py-1">Backup current data</button><button onClick={() => doRestore(b)} className="rounded-md bg-destructive px-2 py-1">Restore now</button><button onClick={() => setConfirmId(null)} className="glass rounded-md px-2 py-1">Cancel</button></div></div>}</li>)}</ul>
        </Box>
        <Box title="Health & Optimization" icon={<Activity className="size-5" />}>
          <ul className="mb-2 space-y-1 text-sm"><li>Health: <span className="text-success">Sample data OK</span></li><li>Cache / junk entries: {db["cache"]?.length ?? 0}</li><li>Largest collection: {Object.entries(db).sort((a, b) => b[1].length - a[1].length)[0]?.[0]}</li></ul>
          <div className="grid gap-2 text-sm">
            <button onClick={() => change(() => cleanCache(db), "Cache & junk data cleaned")} className="glass flex items-center justify-center gap-2 rounded-md p-2"><Sparkles className="size-4" />Clean Cache & Junk Data</button>
            <button onClick={() => setNotice(`Health check: ${Object.keys(db).length} collections, ${total} records, no problems found in sample data.`)} className="glass flex items-center justify-center gap-2 rounded-md p-2"><Activity className="size-4" />Run Health Check</button>
            <button disabled className="flex items-center justify-center gap-2 rounded-md border border-border p-2 opacity-50"><Gauge className="size-4" />Optimize Database (needs connection)</button>
          </div>
        </Box>
      </div>
    </AdminShell>
  );
}
