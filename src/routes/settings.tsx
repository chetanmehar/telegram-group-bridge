import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Menu, Crown, Zap, Layers, Users, Send, Infinity as Inf, Settings, Rocket, ShieldCheck, SlidersHorizontal, Gauge, RefreshCw, Copy, Image, Tag, PenLine, Shuffle, Clock, AlertTriangle, CalendarDays, Timer, Briefcase, Globe, BarChart3, FileText, Download, ChevronLeft, ChevronRight } from "lucide-react";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Advanced Forward Settings — Yonic Forward Pro" },
      { name: "description", content: "Sending mode, speed, threads, forward options and limits." },
      { property: "og:title", content: "Advanced Forward Settings — Yonic Forward Pro" },
      { property: "og:description", content: "Sending mode, speed, threads, forward options and limits." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

const MODES = [
  { k: "Ultra Fast (Recommended)", d: "Multi-thread, Multi-account, Maximum Speed" },
  { k: "Fast Mode", d: "High speed with smart delay" },
  { k: "Safe Mode", d: "Medium speed, low ban risk" },
  { k: "Custom Mode", d: "Set your own speed and threads" },
];
const FWD = [
  { k: "Forward as Copy (Not as Forwarded)", I: Copy, on: true }, { k: "Preserve Media (Photo/Video/File)", I: Image, on: true },
  { k: "Remove Forward Tag", I: Tag, on: true }, { k: "Add Custom Caption", I: PenLine, on: true }, { k: "Random Caption (From List)", I: Shuffle, on: false },
];
const SAFE = [
  { k: "Auto Delay Between Messages", I: Clock, on: true }, { k: "Random Delay (5 – 30 Seconds)", I: Shuffle, on: true },
  { k: "Handle FloodWait (Auto Retry)", I: RefreshCw, on: true }, { k: "Account Rotation (Smart)", I: Users, on: true }, { k: "Stop on Error (After 5 Fails)", I: AlertTriangle, on: false },
];
const TABS = [{ k: "Forward Settings", I: Settings }, { k: "Speed Control", I: Rocket }, { k: "Safety & Limits", I: ShieldCheck }, { k: "Message Control", I: SlidersHorizontal }];

function SettingsPage() {
  const [tab, setTab] = useState("Forward Settings");
  const [mode, setMode] = useState(MODES[0]!.k);
  const [speed, setSpeed] = useState(1000);
  const [threads, setThreads] = useState(50);
  const [t, setT] = useState<Record<string, boolean>>(Object.fromEntries([...FWD, ...SAFE, { k: "Ultra Parallel", on: true }, { k: "Smart Distribution", on: true }].map((x) => [x.k, x.on])));
  const [limits, setLimits] = useState({ per: "Unlimited", daily: "Unlimited", delay: "2 Seconds" });
  const [notice, setNotice] = useState("");
  const flip = (k: string) => setT({ ...t, [k]: !t[k] });
  const sel = "rounded-full border border-primary bg-input px-2 py-1 text-[11px]";
  const box = "glass space-y-2 rounded-2xl p-2.5";
  const head = "flex items-center gap-1.5 text-sm font-semibold";

  return (
    <main className="min-h-screen bg-app px-3 py-4 text-foreground">
      <div className="mx-auto max-w-md space-y-4">
        <header className="flex items-center gap-3">
          <Link to="/groups" aria-label="Menu" className="glass grid size-11 place-items-center rounded-full"><Menu className="size-5" /></Link>
          <Crown className="size-6 text-gold" fill="currentColor" />
          <div className="min-w-0 flex-1"><p className="truncate font-semibold">Yonic Forward Pro</p><p className="text-xs text-muted-foreground">Mini App</p></div>
          <span className="flex items-center gap-1 rounded-full border border-gold px-3 py-1 text-sm font-bold"><Crown className="size-4 text-gold" /> PRO</span>
        </header>

        <div className="text-center">
          <h1 className="text-2xl font-black italic">Advanced Forward Settings</h1>
          <p className="text-sm text-accent-foreground">Speed • Control • Safety • Power</p>
        </div>

        <section className="grid grid-cols-4 gap-2">
          {[{ v: `${speed.toLocaleString()} Msg/s`, l: "Max Speed", I: Zap, c: "stat-purple" }, { v: "50", l: "Active Accounts", I: Layers, c: "stat-blue" }, { v: "12,840", l: "Total Groups", I: Users, c: "stat-green" }, { v: "∞", l: "Unlimited Sending", I: Send, c: "stat-purple" }].map(({ v, l, I, c }) => (
            <div key={l} className={`${c} flex items-center gap-1.5 rounded-xl border p-2`}><I className="size-5 shrink-0" /><div className="min-w-0"><p className="truncate text-xs font-bold">{v}</p><p className="truncate text-[9px] text-muted-foreground">{l}</p></div></div>
          ))}
        </section>

        <nav className="grid grid-cols-4 gap-1.5">
          {TABS.map(({ k, I }) => <button key={k} onClick={() => setTab(k)} className={`flex items-center justify-center gap-1 rounded-xl px-1 py-2 text-[10px] ${tab === k ? "btn-glow" : "glass"}`}><I className="size-4 shrink-0" />{k}</button>)}
        </nav>

        <div className="grid grid-cols-2 gap-2">
          <section className={box}>
            <p className={head}><Rocket className="size-4" /> Sending Mode</p>
            {MODES.map((m) => (
              <button key={m.k} onClick={() => setMode(m.k)} className={`flex w-full items-start gap-2 rounded-lg border p-1.5 text-left ${mode === m.k ? "border-primary bg-primary/20" : "border-border"}`}>
                <span className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border-2 ${mode === m.k ? "border-primary" : "border-muted-foreground"}`}>{mode === m.k && <span className="size-2 rounded-full bg-primary" />}</span>
                <span className="min-w-0"><span className="block text-[11px] font-semibold">{m.k}</span><span className="block text-[9px] text-muted-foreground">{m.d}</span></span>
              </button>
            ))}
          </section>
          <section className={box}>
            <p className={head}><Zap className="size-4" /> Speed & Threads</p>
            <label className="block text-[11px]"><span className="flex items-center justify-between"><span className="flex items-center gap-1"><Gauge className="size-4" />Messages per Second</span><b>{speed}</b></span>
              <input type="range" min={10} max={1000} step={10} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="w-full accent-primary" /></label>
            <label className="block text-[11px]"><span className="flex items-center justify-between"><span className="flex items-center gap-1"><Layers className="size-4" />Parallel Threads</span><b>{threads}</b></span>
              <input type="range" min={1} max={50} value={threads} onChange={(e) => setThreads(Number(e.target.value))} className="w-full accent-primary" /></label>
            {[{ k: "Ultra Parallel", d: "Send from all accounts at once", I: Zap }, { k: "Smart Distribution", d: "Auto balance load between accounts", I: RefreshCw }].map(({ k, d, I }) => (
              <div key={k} className="flex items-center gap-1.5 rounded-lg border border-success p-1.5"><I className="size-4 shrink-0 text-success" /><div className="min-w-0 flex-1"><p className="text-[11px] font-semibold">{k}</p><p className="text-[9px] text-muted-foreground">{d}</p></div><Toggle on={!!t[k]} label={k} onClick={() => flip(k)} /></div>
            ))}
          </section>

          <section className={box}>
            <p className={head}><Send className="size-4" /> Forward Options</p>
            {FWD.map(({ k, I }) => <Row key={k} k={k} I={I} on={!!t[k]} onClick={() => flip(k)} />)}
          </section>
          <section className={box}>
            <p className={head}><ShieldCheck className="size-4" /> Anti-Flood & Safety</p>
            {SAFE.map(({ k, I }) => <Row key={k} k={k} I={I} on={!!t[k]} onClick={() => flip(k)} />)}
          </section>

          <section className={box}>
            <p className={head}><Layers className="size-4" /> Message Limits</p>
            <label className="flex items-center justify-between gap-1 text-[10px]"><span className="flex items-center gap-1"><Inf className="size-4" />Per Account</span><select aria-label="Messages per Account" className={sel} value={limits.per} onChange={(e) => setLimits({ ...limits, per: e.target.value })}>{["50", "100", "500", "Unlimited"].map((o) => <option key={o}>{o}</option>)}</select></label>
            <label className="flex items-center justify-between gap-1 text-[10px]"><span className="flex items-center gap-1"><CalendarDays className="size-4" />Daily Limit</span><select aria-label="Daily Limit" className={sel} value={limits.daily} onChange={(e) => setLimits({ ...limits, daily: e.target.value })}>{["100", "1,000", "10,000", "Unlimited"].map((o) => <option key={o}>{o}</option>)}</select></label>
            <label className="flex items-center justify-between gap-1 text-[10px]"><span className="flex items-center gap-1"><Timer className="size-4" />Account Delay</span><select aria-label="Delay Between Accounts" className={sel} value={limits.delay} onChange={(e) => setLimits({ ...limits, delay: e.target.value })}>{["1 Second", "2 Seconds", "5 Seconds", "10 Seconds"].map((o) => <option key={o}>{o}</option>)}</select></label>
          </section>
          <section className={box}>
            <p className={head}><Briefcase className="size-4" /> Additional Tools</p>
            <div className="grid grid-cols-2 gap-1.5">
              {[{ k: "Test Send", d: "Send to 1 group", I: Globe }, { k: "Speed Test", d: "Check real speed", I: BarChart3 }, { k: "Drafts", d: "Save messages", I: FileText }, { k: "Import List", d: "Bulk messages", I: Download }].map(({ k, d, I }) => (
                <button key={k} onClick={() => setNotice(`${k}: Telegram is not connected yet.`)} className="flex items-center gap-1 rounded-lg border border-border p-1.5 text-left"><I className="size-4 shrink-0" /><span className="min-w-0"><span className="block text-[10px] font-semibold">{k}</span><span className="block text-[8px] text-muted-foreground">{d}</span></span></button>
              ))}
            </div>
          </section>
        </div>

        {notice && <p role="status" className="glass rounded-xl p-2 text-center text-xs text-gold">{notice}</p>}
        <button onClick={() => setNotice("Sending is not connected yet.")} className="btn-glow flex w-full items-center justify-center gap-3 rounded-full py-4">
          <Send className="size-7" /><span className="text-left"><span className="block text-xl font-bold">Start Mass Forward</span><span className="text-sm opacity-80">(Using Advanced Settings)</span></span>
        </button>

        <div className="flex items-center justify-between gap-2">
          <Link to="/schedule" className="glass flex items-center gap-1 rounded-xl px-4 py-2.5 text-sm"><ChevronLeft className="size-4" /> Previous</Link>
          <div className="text-center"><p className="text-sm">Page 4 of 6</p><div className="mt-1 flex justify-center gap-1.5">{[0, 1, 2, 3, 4].map((i) => <span key={i} className={`size-2 rounded-full ${i === 3 ? "bg-primary" : "bg-muted-foreground"}`} />)}</div></div>
          <Link to="/analytics" className="btn-glow flex items-center gap-1 rounded-xl px-4 py-2.5 text-sm">Next <ChevronRight className="size-4" /></Link>
        </div>
      </div>
    </main>
  );
}

function Row({ k, I, on, onClick }: { k: string; I: typeof Zap; on: boolean; onClick: () => void }) {
  return <div className="flex items-center gap-1.5 border-b border-border pb-1.5 last:border-0"><I className="size-4 shrink-0" /><span className="min-w-0 flex-1 text-[10px] leading-tight">{k}</span><Toggle on={on} label={k} onClick={onClick} /></div>;
}
function Toggle({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return <button aria-label={label} onClick={onClick} className={`relative h-5 w-9 shrink-0 rounded-full ${on ? "bg-success" : "bg-muted"}`}><span className={`absolute top-0.5 size-4 rounded-full bg-white transition-all ${on ? "left-4.5" : "left-0.5"}`} /></button>;
}
