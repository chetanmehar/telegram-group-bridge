import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Menu, Crown, Bell, TrendingUp, BarChart3, ScrollText, CheckSquare, AlertCircle, FileText, Send, CheckCircle2, XCircle, Zap, Clock, Layers, Gauge, History, ArrowRight, Download, PieChart, Users, ChevronLeft, ChevronRight, Check } from "lucide-react";

export const Route = createFileRoute("/analytics")({
  head: () => ({
    meta: [
      { title: "Live Analytics & Reports — Yonic Forward Pro" },
      { name: "description", content: "Forwarding analytics, history, failed groups and CSV reports." },
      { property: "og:title", content: "Live Analytics & Reports — Yonic Forward Pro" },
      { property: "og:description", content: "Forwarding analytics, history, failed groups and CSV reports." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AnalyticsPage,
});

const CHART = [{ d: "Nov 02", v: 180 }, { d: "Nov 03", v: 290 }, { d: "Nov 04", v: 410 }, { d: "Nov 05", v: 530 }, { d: "Nov 06", v: 680 }, { d: "Nov 07", v: 850 }, { d: "Nov 08", v: 1100 }];
const HISTORY = [
  { m: "📢 New Update Available...", g: 12840, a: 50, s: 12840, dl: 12838, f: 2, t: "02:30 PM" },
  { m: "🔥 Special Offer Today Only...", g: 8540, a: 32, s: 8540, dl: 8539, f: 1, t: "01:15 PM" },
  { m: "🎁 Airdrop Live Now...", g: 12840, a: 50, s: 12840, dl: 12840, f: 0, t: "12:00 PM" },
  { m: "🎬 New Movies Uploaded...", g: 9320, a: 40, s: 9320, dl: 9317, f: 3, t: "11:20 AM" },
  { m: "🎮 Game Event Started...", g: 6780, a: 28, s: 6780, dl: 6778, f: 2, t: "10:05 AM" },
];
const FAILED = [{ g: "Deals & Offers 🔥", r: "Slow mode" }, { g: "Movies Hub 🎬", r: "Bot removed" }, { g: "Game Zone 🎮", r: "No permission" }];
const TABS = [{ k: "Analytics", I: BarChart3 }, { k: "History", I: ScrollText }, { k: "Reports", I: CheckSquare }, { k: "Logs", I: AlertCircle }, { k: "Export", I: FileText }];

function download(name: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
const REPORTS: { k: string; file: string; rows: () => (string | number)[][] }[] = [
  { k: "Forwarding Report (CSV)", file: "forwarding-report.csv", rows: () => [["Message", "Groups", "Accounts", "Sent", "Delivered", "Failed", "Time"], ...HISTORY.map((h) => [h.m, h.g, h.a, h.s, h.dl, h.f, h.t])] },
  { k: "Failed Groups Report (CSV)", file: "failed-groups.csv", rows: () => [["Group", "Reason"], ...FAILED.map((f) => [f.g, f.r])] },
  { k: "Account Usage Report", file: "account-usage.csv", rows: () => [["Account", "Sent"], ...Array.from({ length: 5 }, (_, i) => [`Account ${String(i + 1).padStart(2, "0")}`, 1000 - i * 20])] },
  { k: "Group Wise Report", file: "group-wise.csv", rows: () => [["Group", "Delivered"], ["Deals & Offers 🔥", 5], ["Crypto Trading 💰", 5], ["Movies Hub 🎬", 4]] },
];

function AnalyticsPage() {
  const [tab, setTab] = useState("Analytics");
  const [picked, setPicked] = useState<Set<string>>(new Set(REPORTS.map((r) => r.k)));
  const max = 1200;

  return (
    <main className="min-h-screen bg-app px-3 py-4 text-foreground">
      <div className="mx-auto max-w-md space-y-4">
        <header className="flex items-center gap-3">
          <Link to="/groups" aria-label="Menu" className="glass grid size-11 place-items-center rounded-full"><Menu className="size-5" /></Link>
          <Crown className="size-6 text-gold" fill="currentColor" />
          <div className="min-w-0 flex-1"><p className="truncate font-semibold">Yonic Forward Pro</p><p className="text-xs text-muted-foreground">Mini App</p></div>
          <span className="flex items-center gap-1 rounded-full border border-gold px-3 py-1 text-sm font-bold"><Crown className="size-4 text-gold" /> PRO</span>
          <Bell className="size-5" />
        </header>

        <div className="flex items-center justify-center gap-3">
          <TrendingUp className="size-12 shrink-0 text-primary" />
          <div><h1 className="text-xl font-black italic">Live Analytics & Reports</h1><p className="text-xs text-accent-foreground">Real-Time Forwarding, Delivery & History</p></div>
        </div>

        <nav className="grid grid-cols-5 gap-1.5">
          {TABS.map(({ k, I }) => <button key={k} onClick={() => setTab(k)} className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] ${tab === k ? "btn-glow" : "glass"}`}><I className="size-4" />{k}</button>)}
        </nav>

        <section className="grid grid-cols-4 gap-2">
          {[{ v: "9,87,430", l: "Total Sent", I: Send, c: "stat-purple" }, { v: "9,86,750", l: "Delivered (99.98%)", I: CheckCircle2, c: "stat-green" }, { v: "680", l: "Failed (0.07%)", I: XCircle, c: "stat-red" }, { v: "1,000 Msg/s", l: "Current Speed", I: Zap, c: "stat-purple" }].map(({ v, l, I, c }) => (
            <div key={l} className={`${c} flex items-center gap-1.5 rounded-xl border p-2`}><I className="size-5 shrink-0" /><div className="min-w-0"><p className="truncate text-xs font-bold">{v}</p><p className="truncate text-[9px] text-muted-foreground">{l}</p></div></div>
          ))}
        </section>

        <div className="grid grid-cols-2 gap-2">
          <section className="glass rounded-2xl p-2.5">
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><BarChart3 className="size-4" /> Forwarding Overview</p>
            <div className="flex h-32 items-end gap-1 border-b border-l border-border px-1">
              {CHART.map((c) => <div key={c.d} title={`${c.v}K`} className="flex-1 rounded-t bg-linear-to-t from-accent-foreground to-success" style={{ height: `${(c.v / max) * 100}%` }} />)}
            </div>
            <div className="mt-1 flex gap-1 px-1">{CHART.map((c) => <span key={c.d} className="flex-1 text-center text-[7px] text-muted-foreground">{c.d.slice(4)}</span>)}</div>
          </section>
          <section className="glass space-y-1.5 rounded-2xl p-2.5">
            <p className="flex items-center gap-1.5 text-sm font-semibold"><span className="size-2.5 rounded-full bg-success" /> Live Forwarding</p>
            <div className="mx-auto grid size-20 place-items-center rounded-full border-4 border-success text-center"><span className="text-sm font-bold leading-tight">99.93%<br /><span className="text-[9px] font-normal">Success</span></span></div>
            {[{ I: Send, l: "Status", v: <span className="rounded-full bg-success px-2 text-success-foreground">Running</span> }, { I: Clock, l: "Elapsed", v: "00:12:36" }, { I: Layers, l: "Sent", v: "4,58,320" }, { I: CheckCircle2, l: "Delivered", v: "4,58,010" }, { I: XCircle, l: "Failed", v: "310" }, { I: Gauge, l: "Speed", v: "1,000 Msg/s" }].map(({ I, l, v }) => (
              <p key={l} className="flex items-center gap-1.5 text-[10px]"><I className="size-3.5" /><span className="w-14 text-muted-foreground">{l}:</span>{v}</p>
            ))}
          </section>
        </div>

        <section className="glass overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between p-3"><p className="flex items-center gap-2 font-semibold"><History className="size-5" /> Recent Forwarding History</p><span className="flex items-center gap-1 text-xs">View All <ArrowRight className="size-3" /></span></div>
          <div className="overflow-x-auto">
            <table className="w-full text-[10px]">
              <thead className="text-muted-foreground"><tr className="border-y border-border"><th className="p-1">#</th><th className="text-left">Message</th><th>Groups</th><th>Acc.</th><th>Sent</th><th>Deliv.</th><th>Failed</th><th>Time</th><th>Status</th></tr></thead>
              <tbody>{HISTORY.map((h, i) => (
                <tr key={i} className="border-b border-border text-center last:border-0">
                  <td className="p-1">{i + 1}</td><td className="max-w-24 truncate text-left">{h.m}</td><td>{h.g.toLocaleString()}</td><td>{h.a}</td><td>{h.s.toLocaleString()}</td><td>{h.dl.toLocaleString()}</td>
                  <td className={h.f ? "text-destructive" : "text-success"}>{h.f}</td><td className="whitespace-nowrap">{h.t}</td>
                  <td><span className="rounded-full bg-success/80 px-1.5 text-[9px]">Completed</span></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>

        <div className="grid grid-cols-2 gap-2">
          <section className="glass space-y-1.5 rounded-2xl p-2.5">
            <p className="flex items-center gap-1.5 text-sm font-semibold"><FileText className="size-4" /> Reports & Export</p>
            {REPORTS.map((r) => (
              <div key={r.k} className="flex items-center gap-1.5 rounded-lg border border-border p-1.5">
                <button aria-label={`Pick ${r.k}`} onClick={() => { const s = new Set(picked); s.has(r.k) ? s.delete(r.k) : s.add(r.k); setPicked(s); }} className={`grid size-4 shrink-0 place-items-center rounded ${picked.has(r.k) ? "bg-success" : "border border-muted-foreground"}`}>{picked.has(r.k) && <Check className="size-3" />}</button>
                <span className="min-w-0 flex-1 truncate text-[10px]">{r.k}</span>
                <button aria-label={`Download ${r.k}`} onClick={() => download(r.file, r.rows())}><Download className="size-4" /></button>
              </div>
            ))}
            <button onClick={() => REPORTS.filter((r) => picked.has(r.k)).forEach((r, i) => setTimeout(() => download(r.file, r.rows()), i * 300))} className="btn-glow flex w-full items-center justify-center gap-1 rounded-full py-2 text-xs"><Download className="size-4" /> Export All Reports</button>
          </section>
          <section className="glass space-y-1.5 rounded-2xl p-2.5">
            <p className="flex items-center gap-1.5 text-sm font-semibold"><PieChart className="size-4" /> Detailed Insights</p>
            <div className="grid grid-cols-2 gap-1.5">
              {[{ v: "12,840", l: "Total Groups", I: Users, c: "stat-purple" }, { v: "50", l: "Total Accounts", I: Layers, c: "stat-blue" }, { v: "32", l: "Total Campaigns", I: Send, c: "stat-gold" }, { v: "99.98%", l: "Avg. Success Rate", I: Clock, c: "stat-green" }].map(({ v, l, I, c }) => (
                <div key={l} className={`${c} rounded-xl border p-2`}><I className="size-5" /><p className="text-sm font-bold">{v}</p><p className="text-[9px] text-muted-foreground">{l}</p></div>
              ))}
            </div>
            <p className="pt-1 text-[10px] font-semibold">Failed Groups</p>
            {FAILED.map((f) => <p key={f.g} className="flex justify-between text-[9px]"><span className="truncate">{f.g}</span><span className="text-destructive">{f.r}</span></p>)}
          </section>
        </div>

        <div className="flex items-center justify-between gap-2">
          <Link to="/settings" className="glass flex items-center gap-1 rounded-xl px-4 py-2.5 text-sm"><ChevronLeft className="size-4" /> Previous</Link>
          <div className="text-center"><p className="text-sm">Page 5 of 6</p><div className="mt-1 flex justify-center gap-1.5">{[0, 1, 2, 3, 4].map((i) => <span key={i} className={`size-2 rounded-full ${i === 4 ? "bg-primary" : "bg-muted-foreground"}`} />)}</div></div>
          <Link to="/groups" className="btn-glow flex items-center gap-1 rounded-xl px-4 py-2.5 text-sm">Next <ChevronRight className="size-4" /></Link>
        </div>
      </div>
    </main>
  );
}
