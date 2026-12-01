import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Menu, Crown, Send, Users, CheckCircle2, PauseCircle, XCircle, Plus, QrCode, FileText, Settings, ChevronDown, ChevronLeft, ChevronRight, Zap, Signal, MoreVertical, Layers, RefreshCw, ShieldCheck, Gauge } from "lucide-react";

export const Route = createFileRoute("/accounts")({
  head: () => ({
    meta: [
      { title: "Multi Account Manager — Yonic Forward Pro" },
      { name: "description", content: "Add, manage and switch multiple Telegram accounts." },
      { property: "og:title", content: "Multi Account Manager — Yonic Forward Pro" },
      { property: "og:description", content: "Add, manage and switch multiple Telegram accounts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AccountsPage,
});

type Status = "Active" | "Paused" | "Banned";
type Acc = { id: number; name: string; phone: string; status: Status; speed: number };
const SAMPLE: Acc[] = Array.from({ length: 36 }, (_, i) => ({
  id: i + 1,
  name: `Account ${String(i + 1).padStart(2, "0")}${i === 0 ? " (Main)" : ""}`,
  phone: `+91 ${98 - (i % 9)}******${String(21 + i * 7).slice(-2)}`,
  status: i % 7 === 4 || i % 7 === 5 ? "Paused" : "Active",
  speed: i % 7 === 4 || i % 7 === 5 ? 0 : [1000, 980, 995, 1000][i % 4]!,
}));
const PER_PAGE = 6;
type Tab = "All" | Status;

function AccountsPage() {
  const [accs, setAccs] = useState(SAMPLE);
  const [tab, setTab] = useState<Tab>("All");
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState("");
  const [settings, setSettings] = useState({ parallel: true, rotate: true, health: true, speed: "1,000 Msg/s" });

  const c = { All: accs.length, Active: accs.filter((a) => a.status === "Active").length, Paused: accs.filter((a) => a.status === "Paused").length, Banned: accs.filter((a) => a.status === "Banned").length };
  const list = accs.filter((a) => tab === "All" || a.status === tab);
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const cur = Math.min(page, pages);
  const rows = list.slice((cur - 1) * PER_PAGE, cur * PER_PAGE);
  const toggle = (id: number) => setAccs(accs.map((a) => a.id !== id || a.status === "Banned" ? a : a.status === "Active" ? { ...a, status: "Paused", speed: 0 } : { ...a, status: "Active", speed: 1000 }));
  const soon = () => setNotice("Real Telegram account login is not connected yet.");

  const STATS = [
    { v: c.All, l: "Total Accounts", I: Users, t: "stat-purple" },
    { v: c.Active, l: "Active Accounts", I: CheckCircle2, t: "stat-green" },
    { v: c.Paused, l: "Paused", I: PauseCircle, t: "stat-gold" },
    { v: c.Banned, l: "Banned", I: XCircle, t: "stat-red" },
  ];
  const dot = { All: "", Active: "bg-success", Paused: "bg-gold", Banned: "bg-destructive" };

  return (
    <main className="min-h-screen bg-app px-3 py-4 text-foreground">
      <div className="mx-auto max-w-md space-y-4">
        <header className="flex items-center gap-3">
          <Link to="/groups" aria-label="Menu" className="glass grid size-11 place-items-center rounded-full"><Menu className="size-5" /></Link>
          <div className="min-w-0 flex-1"><p className="truncate font-semibold">Yonic Forward Pro</p><p className="text-xs text-muted-foreground">Mini App</p></div>
          <span className="flex items-center gap-1 rounded-full border border-gold px-3 py-1 text-sm font-bold"><Crown className="size-4 text-gold" /> PRO</span>
        </header>

        <div className="flex items-center justify-center gap-3">
          <div className="btn-glow grid size-14 shrink-0 place-items-center rounded-full"><Send className="size-7" /></div>
          <div><h1 className="text-xl font-bold">Multi Account Manager</h1><p className="text-xs text-muted-foreground">Add, Manage & Switch Multiple Telegram Accounts</p></div>
        </div>

        <section className="grid grid-cols-4 gap-2">
          {STATS.map(({ v, l, I, t }) => (
            <div key={l} className={`${t} flex items-center gap-1.5 rounded-xl border p-2`}>
              <I className="size-6 shrink-0" />
              <div className="min-w-0"><p className="font-bold leading-none">{v}</p><p className="truncate text-[9px] text-muted-foreground">{l}</p></div>
            </div>
          ))}
        </section>

        <div className="grid grid-cols-4 gap-1.5">
          {(["All", "Active", "Paused", "Banned"] as Tab[]).map((t) => (
            <button key={t} onClick={() => { setTab(t); setPage(1); }} className={`flex items-center justify-center gap-1 rounded-full py-2 text-[11px] ${tab === t ? "btn-glow" : "glass"}`}>
              {t !== "All" && <span className={`size-2 rounded-full ${dot[t]}`} />}{t === "All" ? "All Accounts" : t} ({c[t]})
            </button>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-1.5 text-[11px]">
          <button onClick={soon} className="btn-glow flex items-center justify-center gap-1 rounded-xl py-2"><Plus className="size-4" />Add Account</button>
          <button onClick={soon} className="glass flex items-center justify-center gap-1 rounded-xl py-2"><QrCode className="size-4" />Add via QR</button>
          <button onClick={soon} className="glass flex items-center justify-center gap-1 rounded-xl py-2"><FileText className="size-4" />Import Session</button>
          <button onClick={soon} className="glass flex items-center justify-center gap-1 rounded-xl py-2"><Settings className="size-4" />Bulk<ChevronDown className="size-3" /></button>
        </div>
        {notice && <p role="status" className="glass rounded-xl p-2 text-center text-xs text-gold">{notice}</p>}

        <section className="space-y-2">
          {rows.map((a) => (
            <div key={a.id} className="glass flex items-center gap-2 rounded-xl p-2.5">
              <div className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-foreground"><Send className="size-5 text-white" /></div>
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{a.name}</p><p className="text-xs text-muted-foreground">{a.phone}</p></div>
              <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${a.status === "Active" ? "border-success text-success" : a.status === "Paused" ? "border-gold text-gold" : "border-destructive text-destructive"}`}>● {a.status}</span>
              <span className={`flex w-20 items-center gap-0.5 text-xs font-semibold ${a.speed ? "text-gold" : "text-muted-foreground"}`}><Zap className="size-4" fill="currentColor" />{a.speed.toLocaleString()} Msg/s</span>
              <Signal className="size-4 shrink-0" />
              <button aria-label={`Toggle ${a.name}`} onClick={() => toggle(a.id)} className={`relative h-6 w-11 shrink-0 rounded-full ${a.status === "Active" ? "bg-success" : "bg-muted"}`}>
                <span className={`absolute top-0.5 size-5 rounded-full bg-white transition-all ${a.status === "Active" ? "left-5" : "left-0.5"}`} />
              </button>
              <MoreVertical className="size-4 shrink-0" />
            </div>
          ))}
        </section>

        <section className="glass space-y-3 rounded-2xl p-3">
          <p className="flex items-center gap-2 font-semibold"><Settings className="size-5" /> Account Settings</p>
          <div className="grid grid-cols-2 gap-2">
            <Setting I={Layers} t="Parallel Sending" d="Send from all accounts at once" on={settings.parallel} onClick={() => setSettings({ ...settings, parallel: !settings.parallel })} />
            <Setting I={RefreshCw} t="Auto Rotate Accounts" d="Distribute messages smartly" on={settings.rotate} onClick={() => setSettings({ ...settings, rotate: !settings.rotate })} />
            <Setting I={ShieldCheck} t="Account Health Check" d="Auto check ban/limit status" on={settings.health} onClick={() => setSettings({ ...settings, health: !settings.health })} />
            <div className="flex items-center gap-2 rounded-xl border border-border p-2">
              <Gauge className="size-6 shrink-0" />
              <div className="min-w-0 flex-1"><p className="text-xs font-semibold">Speed per Account</p>
                <select aria-label="Speed per Account" value={settings.speed} onChange={(e) => setSettings({ ...settings, speed: e.target.value })} className="mt-1 w-full rounded-full border border-primary bg-input px-2 py-0.5 text-[11px]">
                  {["100 Msg/s", "500 Msg/s", "1,000 Msg/s"].map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>
          </div>
        </section>

        <div className="flex items-center justify-between gap-2">
          <Link to="/" className="glass flex items-center gap-1 rounded-xl px-4 py-2.5 text-sm"><ChevronLeft className="size-4" /> Dashboard</Link>
          <div className="text-center">
            <p className="text-sm">Page {cur} of {pages}</p>
            <div className="mt-1 flex justify-center gap-1.5">{Array.from({ length: pages }, (_, i) => <button key={i} aria-label={`Page ${i + 1}`} onClick={() => setPage(i + 1)} className={`size-2 rounded-full ${i + 1 === cur ? "bg-primary" : "bg-muted-foreground"}`} />)}</div>
          </div>
          <button disabled={cur >= pages} onClick={() => setPage(cur + 1)} className="btn-glow flex items-center gap-1 rounded-xl px-4 py-2.5 text-sm disabled:opacity-40">Next <ChevronRight className="size-4" /></button>
        </div>
      </div>
    </main>
  );
}

function Setting({ I, t, d, on, onClick }: { I: typeof Layers; t: string; d: string; on: boolean; onClick: () => void }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-border p-2">
      <I className="size-6 shrink-0" />
      <div className="min-w-0 flex-1"><p className="text-xs font-semibold">{t}</p><p className="text-[10px] text-muted-foreground">{d}</p></div>
      <button aria-label={t} onClick={onClick} className={`relative h-6 w-11 shrink-0 rounded-full ${on ? "bg-success" : "bg-muted"}`}>
        <span className={`absolute top-0.5 size-5 rounded-full bg-white transition-all ${on ? "left-5" : "left-0.5"}`} />
      </button>
    </div>
  );
}
