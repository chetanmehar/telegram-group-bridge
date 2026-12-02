import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useScheduler, tasksFor, createTask, setTaskStatus, deleteTasks, MINI_APP_OWNER, REPEATS } from "@/lib/scheduler-store";
import { Menu, Crown, CalendarClock, Clock, Send, RefreshCw, CheckCircle2, CalendarDays, Megaphone, Layers, CalendarPlus, Type, Image, PlayCircle, File, Bold, Italic, Underline, Link2, Code, Smile, Repeat, Hourglass, Plus, Users, Search, Check, ChevronRight, ChevronLeft, Zap, Timer, ShieldCheck, Pencil, Pause, Play, Trash2, ArrowRight } from "lucide-react";

import { useAppSettings, effectiveLimits } from "@/lib/app-settings-store";
import { usePlans } from "@/lib/plan-store";
import { AppMenu } from "@/components/AppMenu";
import { useManagedGroups, forwardingGroups } from "@/lib/group-store";

export const Route = createFileRoute("/schedule")({
  head: () => ({
    meta: [
      { title: "Message Scheduler & Automation — Yonic Forward Pro" },
      { name: "description", content: "Schedule messages, auto forward, repeat and campaigns." },
      { property: "og:title", content: "Message Scheduler & Automation — Yonic Forward Pro" },
      { property: "og:description", content: "Schedule messages, auto forward, repeat and campaigns." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SchedulePage,
});

type Item = { id: number; text: string; groups: number; time: string; repeat: string; running: boolean };
const TABS = [{ k: "Schedule", I: CalendarDays }, { k: "Auto Forward", I: RefreshCw }, { k: "Campaigns", I: Megaphone }, { k: "Bulk Plan", I: Layers }];
const TOOLS = [
  { k: "Auto Forward (New Messages)", I: Send }, { k: "Auto Repeat (Loop)", I: RefreshCw }, { k: "Random Delay (5 – 30 Sec)", I: Timer },
  { k: "Multi Account Sending", I: Users }, { k: "Anti-Flood Protection", I: ShieldCheck },
];
const fmt = (t: string) => { const [h = 0, m = 0] = t.split(":").map(Number); return `${String(h % 12 || 12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };

function SchedulePage() {
  const settings = useAppSettings();
  const plans = usePlans();
  const limits = effectiveLimits(settings, plans.find(p => p.id === "pro") ?? { accounts: settings.maxAccounts, groups: settings.maxGroups, daily: settings.dailyForwards });
  const [tab, setTab] = useState("Schedule");
  const [type, setType] = useState("Text");
  const [msg, setMsg] = useState("");
  const [date, setDate] = useState("2026-11-08");
  const [time, setTime] = useState("14:30");
  const [repeat, setRepeat] = useState("Daily");
  const [duration, setDuration] = useState("No Limit");
  const catalogue = useManagedGroups();
  const GROUPS = forwardingGroups(catalogue).slice(0, limits.groups);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [activeOnly, setActiveOnly] = useState(true);
  const [q, setQ] = useState("");
  const [tools, setTools] = useState<Record<string, boolean>>(Object.fromEntries(TOOLS.map((t) => [t.k, true])));
  const sched = useScheduler();
  const items: Item[] = tasksFor(sched.tasks, MINI_APP_OWNER).map((t) => ({ id: t.id, text: (t.message || t.name).slice(0, 28), groups: t.groups, time: fmt(t.time), repeat: t.repeat, running: t.status === "Active" }));
  const [schedNote, setSchedNote] = useState("");
  const selectedCount = GROUPS.filter(g => sel.has(g.id)).length;
  const allSel = GROUPS.length > 0 && selectedCount === GROUPS.length;
  const add = () => {
    if (!settings.features.forwarding || limits.daily === 0 || !msg.trim() || selectedCount === 0) return;
    try {
      createTask({ name: msg.trim().slice(0, 40), type: "Forward", owner: MINI_APP_OWNER, accounts: 1, groups: selectedCount, message: msg.trim(), date, time, repeat: (REPEATS as readonly string[]).includes(repeat) ? (repeat as (typeof REPEATS)[number]) : "Once" });
      setMsg(""); setSchedNote("Added to schedule");
    } catch (e) { setSchedNote(e instanceof Error && !e.message.startsWith("[") ? e.message : "Check the schedule details"); }
  };
  const STATS = [
    { v: String(items.length), l: "Scheduled", I: Clock, t: "stat-purple" }, { v: "18", l: "Auto Forward", I: Send, t: "stat-blue" },
    { v: String(items.filter((i) => i.running).length), l: "Running", I: RefreshCw, t: "stat-green" }, { v: "1,25,640", l: "Total Sent", I: CheckCircle2, t: "stat-blue" },
  ];
  const sel2 = "w-full rounded-full border border-border bg-input px-3 py-1.5 text-xs";

  return (
    <main className="min-h-screen bg-app px-3 py-4 text-foreground">
      <div className="mx-auto max-w-md space-y-4">
        <header className="flex items-center gap-3">
          <AppMenu />
          <div className="min-w-0 flex-1"><p className="truncate font-semibold">{settings.name}</p><p className="text-xs text-muted-foreground">Mini App</p></div>
          <span className="flex items-center gap-1 rounded-full border border-gold px-3 py-1 text-sm font-bold"><Crown className="size-4 text-gold" /> PRO</span>
        </header>

        <div className="flex items-center justify-center gap-3">
          <CalendarClock className="size-12 shrink-0 text-primary" />
          <div><h1 className="text-lg font-bold">Message Scheduler & Automation</h1><p className="text-xs text-muted-foreground">Schedule, Auto Forward, Repeat & Smart Campaigns</p></div>
        </div>

        <p className="text-xs text-muted-foreground">{limits.daily} forwards/day · minimum delay {settings.delaySeconds}s · {settings.timezone} · Sample only</p>
        <section className="grid grid-cols-4 gap-2">
          {STATS.map(({ v, l, I, t }) => (
            <div key={l} className={`${t} flex items-center gap-1.5 rounded-xl border p-2`}>
              <I className="size-5 shrink-0" /><div className="min-w-0"><p className="truncate text-sm font-bold leading-none">{v}</p><p className="truncate text-[9px] text-muted-foreground">{l}</p></div>
            </div>
          ))}
        </section>

        <nav className="grid grid-cols-4 gap-1.5">
          {TABS.map(({ k, I }) => <button key={k} onClick={() => setTab(k)} className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] ${tab === k ? "btn-glow" : "glass"}`}><I className="size-4" />{k}</button>)}
        </nav>

        <section className="glass space-y-3 rounded-2xl p-3">
          <p className="flex items-center gap-2 font-semibold"><CalendarPlus className="size-5" /> Create Schedule</p>
          <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-3">
            <div className="space-y-2">
              <p className="text-xs font-medium">Message Type</p>
              <div className="grid grid-cols-4 gap-1">
                {[{ k: "Text", I: Type }, { k: "Photo", I: Image }, { k: "Video", I: PlayCircle }, { k: "File", I: File }].map(({ k, I }) => (
                  <button key={k} onClick={() => setType(k)} className={`flex flex-col items-center rounded-lg py-1 text-[10px] ${type === k ? "btn-glow" : "glass"}`}><I className="size-4" />{k}</button>
                ))}
              </div>
              <div className="rounded-xl border border-border bg-input/40 p-2">
                <textarea value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Write your message..." rows={3} className="w-full resize-none bg-transparent text-sm outline-hidden" />
                <div className="flex items-center gap-2 text-muted-foreground">
                  {[Bold, Italic, Underline, Link2, Code, Smile].map((I, i) => <I key={i} className="size-4" />)}
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <p className="flex items-center gap-1 text-xs font-medium"><CalendarDays className="size-4" /> Schedule Time</p>
              <input type="date" aria-label="Date" value={date} onChange={(e) => setDate(e.target.value)} className={sel2} />
              <input type="time" aria-label="Time" value={time} onChange={(e) => setTime(e.target.value)} className={sel2} />
              <label className="flex items-center gap-1 text-xs"><Repeat className="size-4 shrink-0" />
                <select aria-label="Repeat" value={repeat} onChange={(e) => setRepeat(e.target.value)} className={sel2}>{["Once", "Daily", "Weekly", "Monthly"].map((o) => <option key={o}>{o}</option>)}</select></label>
              <label className="flex items-center gap-1 text-xs"><Hourglass className="size-4 shrink-0" />
                <select aria-label="Duration" value={duration} onChange={(e) => setDuration(e.target.value)} className={sel2}>{["No Limit", "1 Day", "7 Days", "30 Days"].map((o) => <option key={o}>{o}</option>)}</select></label>
            </div>
          </div>
          <button onClick={add} disabled={!sched.settings.schedulerOn || !settings.features.forwarding || limits.daily === 0 || !msg.trim() || !selectedCount} className="btn-glow flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold disabled:opacity-50"><Plus className="size-4" /> Add to Schedule</button>
          {!sched.settings.schedulerOn && <p className="text-center text-xs text-destructive">Scheduler is turned off by the Owner.</p>}
          {schedNote && <p role="status" className="text-center text-xs text-gold">{schedNote}</p>}
        </section>

        <div className="grid grid-cols-2 gap-2">
          <section className="glass space-y-2 rounded-2xl p-2.5">
            <div className="flex items-center justify-between"><p className="flex items-center gap-1 text-sm font-semibold"><Users className="size-4" /> Select Groups</p><span className="rounded-full border border-primary px-2 text-[9px]">{selectedCount}</span></div>
            <div className="flex items-center gap-2 text-[11px]">
              <button aria-label="Select all groups" onClick={() => setSel(allSel ? new Set() : new Set(GROUPS.map((g) => g.id)))}><Box on={allSel} /></button>
              <span className="flex-1">Select All</span>
              <Toggle on={activeOnly} label="Active only" onClick={() => setActiveOnly(!activeOnly)} />
            </div>
            <label className="flex items-center gap-1 rounded-full border border-border px-2"><Search className="size-3" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search groups..." className="w-full bg-transparent py-1 text-[11px] outline-hidden" /></label>
            {GROUPS.filter((g) => g.name.toLowerCase().includes(q.toLowerCase())).map((g) => (
              <div key={g.id} className="flex items-center gap-1.5">
                <button aria-label={`Select ${g.name}`} onClick={() => { const s = new Set(sel); s.has(g.id) ? s.delete(g.id) : s.add(g.id); setSel(s); }}><Box on={sel.has(g.id)} /></button>
                <div className="min-w-0 flex-1"><p className="truncate text-[11px] font-semibold">{g.name}</p><p className="text-[9px] text-muted-foreground">{g.members?.toLocaleString() ?? "Unknown"} members</p></div>
                <ChevronRight className="size-3 shrink-0" />
              </div>
            ))}
          </section>
          <section className="glass space-y-2 rounded-2xl p-2.5">
            <p className="flex items-center gap-1 text-sm font-semibold"><Zap className="size-4" /> Automation Tools</p>
            {TOOLS.map(({ k, I }) => (
              <div key={k} className="flex items-center gap-1.5 rounded-lg border border-border p-1.5">
                <I className="size-4 shrink-0" /><span className="min-w-0 flex-1 text-[10px] leading-tight">{k}</span>
                <Toggle on={!!tools[k]} label={k} onClick={() => setTools({ ...tools, [k]: !tools[k] })} />
              </div>
            ))}
          </section>
        </div>

        <section className="glass overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between p-3"><p className="flex items-center gap-2 font-semibold"><CalendarDays className="size-5" /> Scheduled Messages ({items.length})</p><span className="flex items-center gap-1 text-xs">View All <ArrowRight className="size-3" /></span></div>
          <table className="w-full text-[11px]">
            <thead className="text-muted-foreground"><tr className="border-y border-border"><th className="p-1.5">#</th><th className="text-left">Message</th><th>Groups</th><th>Time</th><th>Repeat</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {items.map((it, i) => (
                <tr key={it.id} className="border-b border-border last:border-0">
                  <td className="p-1.5 text-center">{i + 1}</td>
                  <td className="max-w-24 truncate">{it.text}</td>
                  <td className="text-center">{it.groups.toLocaleString()}</td>
                  <td className="text-center">{it.time}</td>
                  <td className="text-center">{it.repeat}</td>
                  <td className={`text-center ${it.running ? "text-success" : "text-accent-foreground"}`}>● {it.running ? "Running" : "Scheduled"}</td>
                  <td><div className="flex justify-center gap-1">
                    <Pencil className="size-3.5" />
                    <button aria-label={`${it.running ? "Pause" : "Start"} ${i + 1}`} onClick={() => { try { setTaskStatus([it.id], it.running ? "Paused" : "Active"); } catch (e) { setSchedNote(e instanceof Error ? e.message : "Not allowed"); } }}>{it.running ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}</button>
                    <button aria-label={`Delete ${i + 1}`} onClick={() => deleteTasks([it.id])}><Trash2 className="size-3.5 text-destructive" /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

      </div>
    </main>
  );
}

function Toggle({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return <button aria-label={label} onClick={onClick} className={`relative h-5 w-9 shrink-0 rounded-full ${on ? "bg-success" : "bg-muted"}`}><span className={`absolute top-0.5 size-4 rounded-full bg-white transition-all ${on ? "left-4.5" : "left-0.5"}`} /></button>;
}
function Box({ on }: { on: boolean }) {
  return <span className={`grid size-5 shrink-0 place-items-center rounded border-2 ${on ? "border-primary bg-primary" : "border-muted-foreground"}`}>{on && <Check className="size-3 text-primary-foreground" />}</span>;
}
