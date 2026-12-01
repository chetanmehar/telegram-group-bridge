import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { Home, Users, Crown, Wallet, Megaphone, Send, Database, Gift, Radio, Image, Settings, Palette, ShieldCheck, BarChart3, Link2, Menu, Search, Bell, UserPlus, Wrench, Activity, CheckSquare, IndianRupee, Zap, ClipboardList, ArrowRight, Headphones, CalendarClock } from "lucide-react";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [
    { title: "Owner Admin Panel — Yonic Forward Pro" },
    { name: "description", content: "Owner control panel preview for Yonic Forward Pro." },
    { property: "og:title", content: "Owner Admin Panel — Yonic Forward Pro" },
    { property: "og:description", content: "Manage users, plans, payments, forwarding and settings." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: AdminDashboard,
});

const sections = [
  { l: "Dashboard", I: Home, to: "/admin" }, { l: "Users Management", I: Users, to: "/users" },
  { l: "Plans & Subscription", I: Crown, to: "/admin/plans" }, { l: "Wallet & Payments", I: Wallet, to: "/admin/wallet" }, { l: "Groups & Channels", I: Megaphone, to: "/admin/groups" },
  { l: "Forwarding Control", I: Send, to: "/admin/forwarding" }, { l: "Accounts Management", I: Database, to: "/admin/accounts" }, { l: "Referral & Rewards", I: Gift, to: "/admin/referrals" },
  { l: "Broadcast & Messages", I: Radio, to: "/admin/broadcasts" }, { l: "Content & Templates", I: Image, to: "/admin/content" }, { l: "App Settings", I: Settings, to: "/admin/app-settings" },
  { l: "Appearance & Theme", I: Palette, to: "/admin/appearance" }, { l: "Notifications Center", I: Bell, to: "/admin/notifications" }, { l: "Support / Help Desk", I: Headphones, to: "/admin/support" }, { l: "Scheduler & Automation", I: CalendarClock, to: "/admin/scheduler" }, { l: "Security & Owner Control", I: ShieldCheck, to: "/admin/security" }, { l: "Logs & Reports", I: BarChart3 },
  { l: "Database & Backup", I: Database }, { l: "API & Integrations", I: Link2 },
] as const;
const stats = [
  { l: "Total Users", v: "12,458", c: "+4.8%", I: Users, k: "stat-blue" }, { l: "Active Users", v: "8,940", c: "71.7%", I: Users, k: "stat-green" },
  { l: "Total Forwards", v: "1,24,560", c: "+12.6%", I: Send, k: "stat-purple" }, { l: "Premium Users", v: "2,846", c: "22.8%", I: Crown, k: "stat-gold" },
  { l: "Total Revenue", v: "₹1,24,680", c: "+18.9%", I: Wallet, k: "stat-pink" },
];
const days = ["25 Nov", "26 Nov", "27 Nov", "28 Nov", "29 Nov", "30 Nov", "01 Dec"];
const series = [
  { n: "Forwards", c: "#d946ef", d: [38, 58, 80, 82, 104, 115, 135] },
  { n: "Users", c: "#38bdf8", d: [22, 33, 42, 47, 58, 70, 82] },
  { n: "Revenue", c: "#22c55e", d: [10, 15, 19, 25, 31, 36, 43] },
];
const actions = [
  { l: "Add User", I: UserPlus, to: "/users" }, { l: "Add Plan", I: Crown, to: "/admin/plans" }, { l: "Add Balance", I: Wallet, to: "/users" }, { l: "Broadcast", I: Send, to: "/admin/broadcasts" },
  { l: "Edit Settings", I: Settings, to: "/admin/app-settings" }, { l: "Manage Groups", I: Users, to: "/admin/groups" }, { l: "Push Notice", I: Bell, to: "/admin/notifications" }, { l: "System Tools", I: Wrench },
] as const;
const activities = [
  ["New user added: @Rahul123", "2 min ago"], ["Plan updated: Pro Plan (₹499)", "6 min ago"], ["Balance added: ₹1,000 (User: @AmitX)", "8 min ago"],
  ["Forwarding settings changed (Delay: 5s)", "12 min ago"], ["System settings updated (Limits & Speed)", "15 min ago"],
];
const status = [["Mini App (Frontend)", "Online"], ["API Server", "Not connected"], ["Database", "Not connected"], ["Forwarding Service", "Not connected"], ["Payment Gateway", "Not connected"]];
const quick = [["New Users (Today)", "1,248"], ["Forwards (Today)", "18,560"], ["Deposits (Today)", "₹24,680"], ["Referral Earnings", "₹5,940"]];

function Box({ title, icon, extra, children }: { title: string; icon: ReactNode; extra?: ReactNode; children: ReactNode }) {
  return <section className="glass min-w-0 rounded-xl p-3"><header className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-bold">{icon}{title}</h2>{extra}</header>{children}</section>;
}

function AdminDashboard() {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const pt = (v: number, i: number) => `${40 + i * 60},${170 - v}`;
  const soon = (l: string) => setNote(`${l} page is coming next — this is a preview.`);
  const nav = (
    <nav className="space-y-1.5">
      {sections.map(s => "to" in s
        ? <Link key={s.l} to={s.to} activeOptions={{ exact: true }} activeProps={{ className: "btn-glow" }} className="glass flex items-center gap-3 rounded-lg px-3 py-2 text-sm"><s.I className="size-4" />{s.l}</Link>
        : <button key={s.l} onClick={() => soon(s.l)} className="glass flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm"><s.I className="size-4" />{s.l}</button>)}
    </nav>
  );
  const brand = <div className="mb-3 flex items-center gap-2"><Crown className="size-9 text-gold" fill="currentColor" /><div><p className="font-bold text-gold leading-tight">Yonic Forward Pro</p><p className="text-xs">Admin Panel (Owner)</p></div></div>;
  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden w-64 shrink-0 border-r border-border p-3 lg:block">{brand}{nav}</aside>
      {open && <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-label="Admin menu"><aside className="h-full w-72 overflow-y-auto bg-background p-3">{brand}{nav}</aside><button aria-label="Close" className="flex-1 bg-black/60" onClick={() => setOpen(false)} /></div>}
      <main className="min-w-0 flex-1 space-y-3 p-3">
        <header className="flex items-center gap-3">
          <button aria-label="Admin menu" onClick={() => setOpen(true)} className="glass grid size-10 shrink-0 place-items-center rounded-full lg:hidden"><Menu className="size-5" /></button>
          <div className="min-w-0 flex-1"><h1 className="truncate text-xl font-bold">Admin Panel</h1><p className="truncate text-xs text-muted-foreground">Complete Control • Manage • Edit • Monitor</p></div>
          <label className="glass hidden items-center gap-2 rounded-full px-3 py-2 md:flex"><Search className="size-4" /><input aria-label="Search" placeholder="Search users, groups, plans…" className="bg-transparent text-sm outline-hidden" /></label>
          <Bell className="size-5 shrink-0" /><div className="hidden text-right text-sm sm:block"><p className="font-bold">Owner</p><p className="text-xs text-muted-foreground">Sample data</p></div>
        </header>
        {note && <p role="status" className="rounded-lg border border-primary p-2 text-sm">{note}</p>}
        <section className="glass flex flex-wrap items-center gap-4 rounded-xl border-primary p-4">
          <Crown className="size-14 shrink-0 text-gold" fill="currentColor" />
          <div className="min-w-0 flex-1"><h2 className="text-2xl font-extrabold italic">Owner Control Panel</h2><p className="text-sm text-muted-foreground">Manage your entire Mini App from here. Users, Plans, Payments, Forwarding, Settings and more…</p></div>
          <ul className="space-y-1 text-sm">{["Full App Control", "Real-time Monitoring", "Edit / Add / Delete Everything", "Manage Users, Plans, Payments, Limits"].map(t => <li key={t} className="flex items-center gap-2"><CheckSquare className="size-4 text-success" />{t}</li>)}</ul>
        </section>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {stats.map(s => <div key={s.l} className="glass flex items-center gap-3 rounded-xl p-3"><div className={`${s.k} grid size-12 shrink-0 place-items-center rounded-xl`}><s.I className="size-6" /></div><div className="min-w-0"><p className="truncate text-xs">{s.l}</p><p className="truncate text-lg font-bold">{s.v}</p><p className="text-xs text-success">{s.c}</p></div></div>)}
        </div>
        <div className="grid gap-3 xl:grid-cols-[2fr_1fr]">
          <Box title="User Growth & Forwarding Analytics" icon={<BarChart3 className="size-5" />} extra={<span className="rounded-full border border-success px-2 text-xs">Last 7 Days</span>}>
            <svg viewBox="0 0 440 200" className="w-full" role="img" aria-label="Growth chart">
              {series.map(s => <g key={s.n}><polyline fill="none" stroke={s.c} strokeWidth="3" points={s.d.map(pt).join(" ")} />{s.d.map((v, i) => <circle key={i} cx={40 + i * 60} cy={170 - v} r="4" fill={s.c} />)}</g>)}
              {days.map((d, i) => <text key={d} x={40 + i * 60} y="195" fontSize="10" textAnchor="middle" fill="currentColor">{d}</text>)}
            </svg>
            <p className="flex gap-3 text-xs">{series.map(s => <span key={s.n} style={{ color: s.c }}>● {s.n}</span>)}</p>
          </Box>
          <Box title="Quick Actions" icon={<Zap className="size-5 text-gold" />}>
            <div className="grid grid-cols-4 gap-2">{actions.map(a => "to" in a
              ? <Link key={a.l} to={a.to} className="glass grid place-items-center gap-1 rounded-lg p-2 text-center text-xs"><a.I className="size-5" />{a.l}</Link>
              : <button key={a.l} onClick={() => soon(a.l)} className="glass grid place-items-center gap-1 rounded-lg p-2 text-center text-xs"><a.I className="size-5" />{a.l}</button>)}</div>
          </Box>
        </div>
        <div className="grid gap-3 lg:grid-cols-3">
          <Box title="Recent Admin Activities" icon={<ClipboardList className="size-5" />} extra={<button onClick={() => soon("Logs & Reports")} className="flex items-center gap-1 rounded-full border border-success px-2 text-xs">View All <ArrowRight className="size-3" /></button>}>
            <ul className="space-y-2 text-sm">{activities.map(([t, w]) => <li key={t} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"><span className="truncate">{t}</span><span className="text-xs text-muted-foreground">{w}</span></li>)}</ul>
          </Box>
          <Box title="System Status" icon={<Activity className="size-5" />}>
            <ul className="space-y-2 text-sm">{status.map(([n, s]) => <li key={n} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2"><span className="truncate">{n}</span><span className={`rounded-full px-2 text-xs ${s === "Online" ? "bg-success/30 text-success" : "bg-muted text-muted-foreground"}`}>{s}</span></li>)}</ul>
          </Box>
          <Box title="Quick Stats" icon={<IndianRupee className="size-5" />}>
            <ul className="space-y-2 text-sm">{quick.map(([n, v]) => <li key={n} className="flex justify-between gap-2"><span>{n}</span><b>{v}</b></li>)}</ul>
          </Box>
        </div>
      </main>
    </div>
  );
}
