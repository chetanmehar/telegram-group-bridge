import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Menu, Crown, Users, User, Send, Zap, ShieldCheck, Server, Mail, Clock, Timer,
  UsersRound, Bold, Italic, Underline, Link2, Unlink, Smile, FileText, Image,
  Video, File, BarChart3, Pencil, ChevronRight, Check, Rocket, Bell,
} from "lucide-react";

import { AppMenu } from "@/components/AppMenu";
import { useAppearance } from "@/lib/appearance-store";
import { Button } from "@/components/ui/button";
import { useGroupState, forwardingGroups } from "@/lib/group-store";
import { useContent, contentAt, renderVariables } from "@/lib/content-store";
import { useAppSettings, effectiveLimits } from "@/lib/app-settings-store";
import { usePlans } from "@/lib/plan-store";
import { MiniAppContent, MiniTemplatePicker } from "@/components/MiniAppContent";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Yonic Forward Pro — Telegram Mass Forward" },
      { name: "description", content: "Telegram mini app to forward one message to all your groups." },
      { property: "og:title", content: "Yonic Forward Pro" },
      { property: "og:description", content: "Telegram mini app to forward one message to all your groups." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

const STATS = [
  { label: "Total Groups", value: "12,840", Icon: Users, tone: "stat-purple" },
  { label: "Total Accounts", value: "50", Icon: User, tone: "stat-blue" },
  { label: "Messages Sent", value: "9,87,430", Icon: Send, tone: "stat-green" },
  { label: "Speed", value: "1,000 Msg/Sec", Icon: Zap, tone: "stat-gold" },
  { label: "Success Rate", value: "99.98%", Icon: ShieldCheck, tone: "stat-green" },
  { label: "Server", value: "Ultra Fast", Icon: Server, tone: "stat-blue" },
];
const TABS = [
  { k: "Forward", Icon: Mail }, { k: "Schedule", Icon: Clock },
  { k: "Auto", Icon: Timer }, { k: "Accounts", Icon: UsersRound },
];
const TYPES = [
  { k: "Text", Icon: FileText }, { k: "Photo", Icon: Image }, { k: "Video", Icon: Video },
  { k: "File", Icon: File }, { k: "Poll", Icon: BarChart3 },
];

function Index() {
  const settings = useAppSettings();
  const { theme, preview } = useAppearance();
  const appName = preview ? theme.name : settings.name;
  const tagline = preview ? theme.tagline : settings.description;
  const plans = usePlans();
  const plan = plans.find(p => p.id === "pro");
  const limits = effectiveLimits(settings, plan ?? { accounts: settings.maxAccounts, groups: settings.maxGroups, daily: settings.dailyForwards });
  const [notice, setNotice] = useState("");
  const content = useContent();
  const [tab, setTab] = useState("Forward");
  const [type, setType] = useState("Text");
  const [msg, setMsg] = useState("");
  const [activeOnly, setActiveOnly] = useState(true);
  const groupState = useGroupState(); const catalogue = groupState.groups;
  const groups = forwardingGroups(catalogue).slice(0, limits.groups);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const allOn = groups.length > 0 && groups.every(g => selected.has(g.id));

  return (
    <main className="min-h-screen bg-app px-3 py-4 text-foreground">
      <div className="mx-auto max-w-md space-y-4">
        <header className="flex items-center gap-3">
          <AppMenu />
          <div className="min-w-0 flex-1">
            {theme.showName && <p className="break-words font-semibold">{appName}</p>}
            <p className="text-xs text-muted-foreground">Mini App</p>
          </div>
          {theme.showBadge && <span className="flex items-center gap-1 rounded-full border border-gold px-3 py-1 text-sm font-bold"><Crown className="size-4 text-gold" /> PRO</span>}
          <Button asChild variant="outline" size="icon"><Link to="/notifications" aria-label="Notifications"><Bell /></Link></Button>
        </header>

        <div className="flex items-center justify-center gap-3 py-2">
          {theme.showLogo && (theme.logo ? <img src={theme.logo} alt="App logo" className="size-12 shrink-0 object-contain" /> : <Crown className="size-12 shrink-0 text-gold drop-shadow-lg" fill="currentColor" />)}
          <div>
            {theme.showName && <h1 className="break-words text-2xl font-black italic">{appName}</h1>}
            <p className="break-words text-sm text-muted-foreground">{tagline}</p>
          </div>
        </div>

        <MiniAppContent />
        <p className="text-xs text-muted-foreground">{limits.accounts} accounts · {limits.groups} groups · {limits.daily} forwards/day · delay ≥ {settings.delaySeconds}s</p>
        <p className="text-xs text-muted-foreground">Default: {settings.language === "hi" ? "Hindi" : "English"} · {settings.timezone} · New users: {plans.find(p => p.id === settings.defaultPlan)?.name}</p>
        {theme.components.links && <div className="flex flex-wrap gap-2">{[["Bot", `https://t.me/${settings.botUsername.slice(1)}`], ["Support", settings.supportLink], ["Channel", settings.channelLink], ["Group", settings.groupLink]].map(([label, url]) => url && <Button key={label} asChild size="sm" variant="outline"><a href={url} target="_blank" rel="noopener noreferrer"><Link2 />{label}</a></Button>)}</div>}
        {!settings.registration && <p className="text-xs text-gold">New user registration disabled by Owner.</p>}
        {notice && settings.systemNotifications && <p role="status" className="text-sm text-gold">{notice}</p>}

        {theme.components.stats && <section className="grid grid-cols-3 gap-2">
          {STATS.map(({ label, value, Icon, tone }) => (
            <div key={label} className={`${tone} flex items-center gap-2 rounded-xl border p-2`}>
              <Icon className="size-6 shrink-0" />
              <div className="min-w-0">
                <p className="truncate text-[10px] text-muted-foreground">{label}</p>
                <p className="truncate text-sm font-bold">{label === "Total Groups" ? groupState.stats?.total?.toLocaleString() ?? "—" : value}</p>
              </div>
            </div>
          ))}
        </section>}

        {theme.components.tabs && <nav className="grid grid-cols-4 gap-2">
          {TABS.filter(t => t.k === "Accounts" ? settings.features.accounts : t.k === "Schedule" || t.k === "Auto" ? settings.features.scheduler : settings.features.forwarding).map(({ k, Icon }) => (
            k === "Schedule" || k === "Auto" ? (
              <Link key={k} to="/schedule" className="glass flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-medium"><Icon className="size-4" />{k}</Link>
            ) : k === "Accounts" ? (
              <Link key={k} to="/accounts" className="glass flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-medium"><Icon className="size-4" />{k}</Link>
            ) : (
            <button key={k} onClick={() => setTab(k)} className={`flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-medium ${tab === k ? "btn-glow" : "glass"}`}>
              <Icon className="size-4" />{k}
            </button>
            )
          ))}
        </nav>}

        <section className="glass space-y-3 rounded-2xl p-3">
          <p className="flex items-center gap-2 break-words font-semibold"><Pencil className="size-4 shrink-0" />{contentAt(content, "Compose Label")?.text ?? "Compose Message"}</p>
          <textarea value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Write your message..." rows={2}
            className="w-full resize-none rounded-xl border border-border bg-input/40 p-3 text-sm outline-hidden focus:border-primary" />
          <div className="flex flex-wrap items-center gap-3">
            {[Bold, Italic, Underline, Link2, Unlink, Smile].map((I, i) => <button key={i} aria-label="format" className="text-muted-foreground hover:text-foreground"><I className="size-5" /></button>)}
            <Link to="/settings" className="glass ml-auto rounded-xl px-3 py-1.5 text-sm">Settings</Link>
            {settings.features.templates && <MiniTemplatePicker onChoose={text => setMsg(renderVariables(text))} />}
          </div>
        </section>

        <div className="grid grid-cols-5 gap-1.5">
          {TYPES.filter(t => t.k === "Text" || settings.features.media).map(({ k, Icon }) => (
            <button key={k} onClick={() => setType(k)} className={`flex items-center justify-center gap-1 rounded-xl py-2 text-xs ${type === k ? "btn-glow" : "glass"}`}>
              <Icon className="size-4" />{k}
            </button>
          ))}
        </div>

        <section className="glass overflow-hidden rounded-2xl">
          <Link to="/groups" className="flex items-center justify-between border-b border-border p-3 font-semibold">Select Groups ({groups.length}) <span className="text-xs text-primary">Manage →</span></Link>
          <div className="flex items-center gap-3 border-b border-border p-3 text-sm">
            <Box on={allOn} onClick={() => setSelected(allOn ? new Set() : new Set(groups.map(g => g.id)))} />
            <span className="flex-1">Select All Groups ({groups.length})</span>
            <Check className="size-4 text-success" /> Active Only
            <button aria-label="Active only" onClick={() => setActiveOnly(!activeOnly)} className={`relative h-6 w-11 rounded-full transition ${activeOnly ? "bg-success" : "bg-muted"}`}>
              <span className={`absolute top-0.5 size-5 rounded-full bg-white transition ${activeOnly ? "left-5" : "left-0.5"}`} />
            </button>
          </div>
          {groups.map((g) => (
            <div key={g.id} className="flex items-center gap-3 border-b border-border p-3 last:border-0">
              <Box on={selected.has(g.id)} onClick={() => setSelected(s => { const next = new Set(s); next.has(g.id) ? next.delete(g.id) : next.add(g.id); return next; })} />
              <div className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/30 font-bold">{g.name[0]}</div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{g.name}</p>
                <p className="text-xs text-accent-foreground">{g.members?.toLocaleString() ?? "Unknown"} members</p>
              </div>
              <span className="rounded-full bg-success px-2.5 py-0.5 text-xs font-semibold text-success-foreground">Active</span>
              <Pencil className="size-4 text-muted-foreground" />
              <ChevronRight className="size-4 text-muted-foreground" />
            </div>
          ))}
          {!groups.length && <p className="p-3 text-sm text-muted-foreground">No groups available for forwarding</p>}
        </section>

        <button disabled={!settings.features.forwarding || limits.daily === 0 || groups.length === 0} onClick={() => setNotice("Sample only: Telegram sending is not connected. API limits and FloodWait must be respected.")} className="btn-glow flex w-full items-center justify-center gap-3 rounded-full py-4">
          <Rocket className="size-8" />
          <span className="min-w-0 break-words text-left"><span className="block text-xl font-bold">{contentAt(content, "Forward Button")?.text ?? "Start Mass Forward"}</span><span className="text-sm opacity-80">(High Speed Mode)</span></span>
        </button>
      </div>
    </main>
  );
}

function Box({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button aria-label="select" onClick={onClick} className={`grid size-6 shrink-0 place-items-center rounded-md border-2 ${on ? "border-primary bg-primary" : "border-muted-foreground"}`}>
      {on && <Check className="size-4 text-primary-foreground" />}
    </button>
  );
}
