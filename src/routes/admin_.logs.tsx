import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { BarChart3, FileSpreadsheet, FileText, FileDown, RotateCcw, Search, Users, Send, Wallet, Terminal } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { demoLogs, filterLogs, logsCsv, logColumns, logRow, logTypes, type LogFilter, type LogEntry } from "@/lib/logs-demo";
import { downloadFile } from "@/lib/admin-demo";

export const Route = createFileRoute("/admin_/logs")({ head: () => ({ meta: [
  { title: "Logs & Reports Manager — Yonic Forward Pro Admin" }, { name: "description", content: "Owner view of activity, forwarding, payment, login and error logs with growth, revenue and usage reports." },
  { property: "og:title", content: "Logs & Reports Manager — Yonic Forward Pro Admin" }, { property: "og:description", content: "Activity logs and performance reports for the Mini App." },
  { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
] }), component: LogsPage });

const blank: LogFilter = { type: "All", status: "All", query: "", from: "", to: "" };
const field = "w-full min-w-0 rounded-md border border-border bg-input p-2 text-sm outline-hidden focus:border-primary";
const statusColor: Record<string, string> = { Success: "bg-success text-black", Pending: "bg-gold text-black", Failed: "bg-destructive", Info: "bg-primary", Warning: "bg-gold text-black" };
const growth = [["25 Nov", 1200], ["26 Nov", 3100], ["27 Nov", 4800], ["28 Nov", 7400], ["29 Nov", 8900], ["30 Nov", 10100], ["01 Dec", 12460]] as const;
const revenue = [["25 Nov", 52], ["26 Nov", 68], ["27 Nov", 75], ["28 Nov", 98], ["29 Nov", 102], ["30 Nov", 118], ["01 Dec", 124]] as const;
const reports = [["User Growth", "+8,940 new users this month"], ["Plan & Subscription", "Pro 41% · Basic 33% · Ultra 12% · Free 14%"], ["Revenue", "₹6,48,720 this month"], ["Forwarding Analytics", "4,87,320 forwards · 96.2% delivered"], ["Groups & Accounts", "1,284 groups · 312 accounts in use"]] as const;
const Box = ({ title, icon, children, right }: { title: string; icon: ReactNode; children: ReactNode; right?: ReactNode }) => <section className="glass min-w-0 rounded-xl p-3"><div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2"><h2 className="flex min-w-0 items-center gap-2 font-bold">{icon}<span className="truncate">{title}</span></h2>{right}</div>{children}</section>;

function LogsPage() {
  const [draft, setDraft] = useState(blank); const [filter, setFilter] = useState(blank);
  const [auto, setAuto] = useState(true); const [tick, setTick] = useState(new Date());
  const [userView, setUserView] = useState<string | null>(null); const [notice, setNotice] = useState("");
  useEffect(() => { if (!auto) return; const t = setInterval(() => setTick(new Date()), 10000); return () => clearInterval(t); }, [auto]);
  const rows = useMemo(() => filterLogs(demoLogs, filter), [filter]);
  const userRows = userView ? demoLogs.filter(l => l.userId === userView) : [];
  const csv = () => { downloadFile(new Blob([logsCsv(rows)], { type: "text/csv;charset=utf-8" }), "yonic-logs.csv"); setNotice(`CSV downloaded (${rows.length} rows)`); };
  const excel = async () => { const Excel = await import("exceljs"); const wb = new Excel.Workbook(); const ws = wb.addWorksheet("Logs"); ws.addRow(logColumns).font = { bold: true }; rows.forEach((l: LogEntry) => ws.addRow(logRow(l))); ws.columns.forEach(c => { c.width = 20; }); const buf = await wb.xlsx.writeBuffer(); downloadFile(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), "yonic-logs.xlsx"); setNotice(`Excel downloaded (${rows.length} rows)`); };
  const pdf = () => { setNotice("Print dialog opened — choose “Save as PDF”."); window.print(); };
  const max = Math.max(...growth.map(g => g[1]));

  return (
    <AdminShell>
      <section className="glass flex flex-wrap items-center gap-4 rounded-xl border-primary p-4"><BarChart3 className="size-14 shrink-0 text-primary" /><div className="min-w-0 flex-1"><h1 className="text-2xl font-extrabold italic">Logs & Reports Manager</h1><p className="text-sm text-muted-foreground">View, track and analyze all activities, logs and performance reports of your Mini App.</p></div></section>
      <p className="rounded-lg border border-gold/60 p-2 text-xs text-gold">Sample data — real logs appear once the backend is connected.</p>
      {notice && <p role="status" className="rounded-lg border border-primary p-2 text-sm">{notice}</p>}
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">{[[Users, "Total Users", "12,460"], [Send, "Total Forwards", "4,87,320"], [Wallet, "Total Payments", "₹6,48,720"], [Terminal, "System Logs", "26,580"]].map(([I, l, v]) => { const Icon = I as typeof Users; return <div key={l as string} className="glass min-w-0 rounded-xl p-3"><Icon className="size-5 text-primary" /><p className="text-xs text-muted-foreground">{l as string}</p><p className="text-lg font-extrabold">{v as string}</p></div>; })}</div>

      <div className="grid gap-3 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Box title="Activity Logs (Live)" icon={<Terminal className="size-5" />} right={<label className="flex items-center gap-2 text-xs">Auto Refresh<input type="checkbox" role="switch" aria-label="Auto Refresh" checked={auto} onChange={e => setAuto(e.target.checked)} className="size-4 accent-primary" /></label>}>
          <div className="mb-2 flex flex-wrap gap-1.5">{(["All", ...logTypes] as const).map(t => <button key={t} onClick={() => { setDraft({ ...draft, type: t }); setFilter({ ...filter, type: t }); }} className={`rounded-md px-2.5 py-1 text-xs ${filter.type === t ? "btn-glow" : "glass"}`}>{t === "All" ? "All Logs" : `${t} Logs`}</button>)}</div>
          <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="text-xs text-muted-foreground"><tr><th className="p-1.5">Time</th><th>User</th><th>Action</th><th>Details</th><th>Status</th></tr></thead>
            <tbody>{rows.map(l => <tr key={l.id} className="border-t border-border"><td className="p-1.5 whitespace-nowrap">{l.at.replace("T", " ")}</td><td>{l.userId === "system" ? l.user : <button className="text-primary underline" onClick={() => setUserView(l.userId)}>{l.user}</button>}</td><td>{l.action}</td><td>{l.details}</td><td><span className={`rounded px-2 py-0.5 text-xs ${statusColor[l.status]}`}>{l.status}</span></td></tr>)}
              {!rows.length && <tr><td colSpan={5} className="p-3 text-center text-muted-foreground">No logs match these filters</td></tr>}</tbody></table></div>
          <p className="mt-2 text-xs text-muted-foreground">Showing {rows.length} logs · last refreshed {tick.toLocaleTimeString()}</p>
        </Box>
        <Box title="Filters & Search" icon={<Search className="size-5" />} right={<button onClick={() => { setDraft(blank); setFilter(blank); }} className="glass flex items-center gap-1 rounded-md px-2 py-1 text-xs"><RotateCcw className="size-3" />Reset</button>}>
          <div className="grid gap-2 text-sm">
            <input aria-label="Search by User ID or Username" placeholder="Search by user ID, @username, action…" value={draft.query} onChange={e => setDraft({ ...draft, query: e.target.value })} className={field} />
            <label>Log Type<select value={draft.type} onChange={e => setDraft({ ...draft, type: e.target.value as LogFilter["type"] })} className={field}><option>All</option>{logTypes.map(t => <option key={t}>{t}</option>)}</select></label>
            <label>Status<select value={draft.status} onChange={e => setDraft({ ...draft, status: e.target.value as LogFilter["status"] })} className={field}>{["All", "Success", "Pending", "Failed", "Info", "Warning"].map(s => <option key={s}>{s}</option>)}</select></label>
            <div className="grid grid-cols-2 gap-2"><label>From<input type="date" value={draft.from} onChange={e => setDraft({ ...draft, from: e.target.value })} className={field} /></label><label>To<input type="date" value={draft.to} onChange={e => setDraft({ ...draft, to: e.target.value })} className={field} /></label></div>
            <button onClick={() => setFilter(draft)} className="btn-glow rounded-md p-2 font-bold">Apply Filter</button>
          </div>
        </Box>
      </div>

      {userView && <Box title={`Full history: ${userRows[0]?.user ?? userView} (ID ${userView})`} icon={<Users className="size-5" />} right={<button onClick={() => setUserView(null)} className="glass rounded-md px-2 py-1 text-xs">Close</button>}>
        <ul className="space-y-1 text-sm">{userRows.map(l => <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 border-b border-border py-1"><span className="min-w-0">{l.at.replace("T", " ")} · {l.type} · {l.action} — {l.details}</span><span className={`rounded px-2 text-xs ${statusColor[l.status]}`}>{l.status}</span></li>)}</ul>
      </Box>}

      <div className="grid gap-3 lg:grid-cols-2">
        <Box title="User Growth Report" icon={<Users className="size-5" />}><div className="flex h-40 items-end gap-2">{growth.map(([d, v]) => <div key={d} className="flex flex-1 flex-col items-center gap-1"><div className="w-full rounded-t bg-primary" style={{ height: `${(v / max) * 120}px` }} title={`${v}`} /><span className="text-[10px] text-muted-foreground">{d}</span></div>)}</div></Box>
        <Box title="Revenue Report (Last 7 Days)" icon={<Wallet className="size-5" />}><div className="flex h-40 items-end gap-2">{revenue.map(([d, v]) => <div key={d} className="flex flex-1 flex-col items-center gap-1"><span className="text-[10px]">₹{v}K</span><div className="w-full rounded-t bg-success" style={{ height: `${(v / 124) * 100}px` }} /><span className="text-[10px] text-muted-foreground">{d}</span></div>)}</div></Box>
        <Box title="Quick Reports" icon={<BarChart3 className="size-5" />}><ul className="space-y-1 text-sm">{reports.map(([n, v]) => <li key={n} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 border-b border-border py-1.5"><b className="min-w-0">{n} Report</b><span className="text-right text-muted-foreground">{v}</span></li>)}</ul></Box>
        <Box title="Export & Download Reports" icon={<FileDown className="size-5" />}><div className="grid gap-2 text-sm">
          <button onClick={excel} className="flex items-center justify-center gap-2 rounded-md bg-success p-2 font-bold text-black"><FileSpreadsheet className="size-4" />Export as Excel (XLSX)</button>
          <button onClick={pdf} className="flex items-center justify-center gap-2 rounded-md bg-destructive p-2 font-bold"><FileText className="size-4" />Export as PDF</button>
          <button onClick={csv} className="btn-glow flex items-center justify-center gap-2 rounded-md p-2 font-bold"><FileDown className="size-4" />Export as CSV</button>
          <p className="text-xs text-muted-foreground">Exports include the logs currently shown by your filters.</p></div></Box>
      </div>
    </AdminShell>
  );
}
