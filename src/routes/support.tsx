import { PageContent } from "@/components/MiniAppContent";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Headphones, Crown, Bell, User, Plus, List, HelpCircle, BookOpen, Send, Users, Mail, MessageCircle, Ticket, Paperclip, Rocket, Settings, ArrowLeftRight, Layers, CreditCard, PlayCircle, ChevronDown, Activity, ShieldCheck, CheckCircle2 } from "lucide-react";
import { AppMenu } from "@/components/AppMenu";
import { useSupport, createTicket, visibleFaqs, fmt, MINI_APP_USER } from "@/lib/support-store";

export const Route = createFileRoute("/support")({
  head: () => ({
    meta: [
      { title: "Support Center — Yonic Forward Pro" },
      { name: "description", content: "Get help, create tickets, read FAQs and contact the support team." },
      { property: "og:title", content: "Support Center — Yonic Forward Pro" },
      { property: "og:description", content: "Get help, create tickets, read FAQs and contact the support team." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SupportPage,
});

const ST = { Open: "border-sky-400 text-sky-300", "In Progress": "border-gold text-gold", Resolved: "border-success text-success", Closed: "border-destructive text-destructive" };
const GUIDES: [string, typeof Rocket][] = [["Getting Started", Rocket], ["Setup Accounts", Settings], ["How to Forward", ArrowLeftRight], ["Speed & Limits", Layers], ["Payment & Plans", CreditCard], ["Video Tutorials", PlayCircle]];
const SYS = ["Forwarding System", "Payment & Wallet", "Account Login", "API & Services", "Website / Mini App"];

function SupportPage() {
  const [tab, setTab] = useState("Support");
  const sup = useSupport();
  const cfg = sup.settings;
  const tickets = sup.tickets.filter((t) => t.user === MINI_APP_USER.user);
  const faqs = visibleFaqs(sup);
  const tgLink = `https://t.me/${cfg.supportUsername.slice(1)}`;
  const [subject, setSubject] = useState("");
  const [msg, setMsg] = useState("");
  const [file, setFile] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const box = "glass rounded-2xl p-3";

  const submit = () => {
    if (!subject) return setNotice("Select an issue type");
    try {
      const id = createTicket({ ...MINI_APP_USER, subject, message: msg, priority: "Medium" }, Date.now());
      setSubject(""); setMsg(""); setFile("");
      setNotice(`Ticket #${id} created`);
    } catch (e) { setNotice(e instanceof Error && !e.message.startsWith("[") ? e.message : "Describe your issue in detail"); }
  };

  return (
    <main className="min-h-screen bg-app px-3 py-4 text-foreground">
      <div className="mx-auto max-w-md space-y-4">
        <header className="flex items-center gap-3">
          <AppMenu />
          <Headphones className="size-9 shrink-0" />
          <div className="min-w-0 flex-1"><h1 className="truncate text-lg font-black italic">Support Center & Help Desk</h1><p className="truncate text-[10px] text-muted-foreground">Get Help, Solve Issues & Contact Our Team</p></div>
          <span className="flex items-center gap-1 rounded-full border border-gold px-2 py-1 text-xs font-bold"><Crown className="size-4 text-gold" /> PRO</span>
          <Bell className="size-5 shrink-0" /><User className="size-5 shrink-0" />
        </header><PageContent slot="Help Center" /><PageContent slot="Support Page" />

        <nav className="flex gap-1.5 overflow-x-auto">
          {([["Support", Headphones], ["Create Ticket", Plus], ["My Tickets", List], ["FAQ", HelpCircle], ["Guides", BookOpen], ["Contact Us", Send]] as const).map(([k, I]) => (
            <button key={k} onClick={() => setTab(k)} className={`flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-[11px] ${tab === k ? "btn-glow" : "glass"}`}><I className="size-4" />{k}</button>
          ))}
        </nav>

        <section className="glass relative overflow-hidden rounded-2xl p-4">
          <h2 className="text-2xl font-black italic">{cfg.helpTitle}</h2>
          <p className="mt-1 max-w-[75%] whitespace-pre-wrap text-xs text-muted-foreground">{cfg.supportMessage}</p>
          <p className="mt-1 max-w-[75%] whitespace-pre-wrap text-[11px]">{cfg.helpBody}</p>
          <MessageCircle className="absolute -right-2 bottom-1 size-20 text-primary/40" />
        </section>

        <div className="grid grid-cols-2 gap-2">
          {[{ t: "Telegram Support", s: cfg.supportUsername, b: "● Online", I: Send, c: "bg-sky-500" }, { t: "Support Group", s: "@YonicHelpGroup", b: "● Join Now", I: Users, c: "bg-primary" },
            { t: "Email Support", s: "support@yonic.app", b: "24–48 Hours", I: Mail, c: "bg-fuchsia-500" }, { t: "Live Chat", s: "Chat with our team", b: "● Online", I: MessageCircle, c: "bg-violet-500" }].map(({ t, s, b, I, c }) => (
            <button key={t} onClick={() => t === "Telegram Support" ? window.open(tgLink, "_blank", "noopener,noreferrer") : setNotice(`${t}: contact link is not set up yet`)} className="glass flex items-center gap-2 rounded-2xl p-2.5 text-left">
              <span className={`grid size-10 shrink-0 place-items-center rounded-full ${c}`}><I className="size-5 text-white" /></span>
              <span className="min-w-0"><span className="block text-xs font-bold">{t}</span><span className="block truncate text-[10px] text-muted-foreground">{s}</span><span className={`mt-0.5 inline-block rounded-full border px-1.5 text-[9px] ${b.startsWith("●") ? "border-success text-success" : "border-border"}`}>{b}</span></span>
            </button>
          ))}
        </div>

        {notice && <p role="status" className="glass rounded-xl p-2 text-center text-xs text-gold">{notice}</p>}

        {!cfg.enabled || !cfg.allowTickets ? <p className="glass rounded-2xl p-3 text-center text-xs">{!cfg.enabled ? "Support is currently turned off by the Owner." : "Ticket creation is currently turned off."}</p> : <section className={box}>
          <p className="mb-2 flex items-center gap-1.5 font-semibold"><Ticket className="size-4" /> Create Support Ticket</p>
          <label className="mb-1 block text-xs">Subject</label>
          <select aria-label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full rounded-xl border border-border bg-input px-2 py-2 text-xs">
            <option value="">Select Issue Type...</option>
            {["Forward not working", "Payment not credited", "Account login issue", "Need plan upgrade", "Other"].map((o) => <option key={o}>{o}</option>)}
          </select>
          <label className="mb-1 mt-2 block text-xs">Message / Description</label>
          <textarea aria-label="Message / Description" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Describe your issue in detail..." rows={3} className="w-full rounded-xl border border-border bg-input px-2 py-2 text-xs" />
          <label className="mb-1 mt-2 block text-xs">Attach File (Optional)</label>
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-border px-2 py-1.5 text-xs">
            <span className="flex items-center gap-1 rounded-lg border border-border px-2 py-1"><Paperclip className="size-3.5" />Choose File</span>
            <span className="truncate text-muted-foreground">{file || "No file chosen"}</span>
            <input type="file" className="hidden" onChange={(e) => setFile(e.target.files?.[0]?.name ?? "")} />
          </label>
          <button onClick={submit} className="btn-glow mt-3 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold"><Send className="size-4" />Submit Ticket</button>
        </section>}

        <section className={box}>
          <p className="mb-2 flex items-center gap-1.5 font-semibold"><List className="size-4" /> My Tickets</p>
          <table className="w-full text-[11px]">
            <thead><tr className="border-b border-border text-left"><th className="py-1">#</th><th>Subject</th><th>Status</th><th>Last Update</th></tr></thead>
            <tbody>{tickets.map((t) => (
              <tr key={t.id} className="border-b border-border/50 align-top"><td className="py-1.5">#{t.id}</td><td>{t.subject}{t.messages.filter((m) => m.from !== "user").slice(-1).map((m, i) => <span key={i} className="mt-0.5 block whitespace-pre-wrap text-[10px] text-muted-foreground">↳ {m.text}</span>)}</td><td><span className={`rounded-full border px-1.5 text-[10px] ${ST[t.status]}`}>{t.status}</span></td><td className="text-[10px]">{fmt(t.messages[t.messages.length - 1]?.at ?? t.createdAt)}</td></tr>
            ))}</tbody>
          </table>
        </section>

        <section className={box}>
          <p className="mb-2 flex items-center gap-1.5 font-semibold"><BookOpen className="size-4" /> Quick Help & Guides</p>
          <div className="grid grid-cols-3 gap-1.5">{GUIDES.map(([t, I]) => (
            <button key={t} onClick={() => setNotice(`${t} guide coming soon`)} className="flex flex-col items-center gap-1 rounded-xl border border-border p-2 text-[10px]"><I className="size-5" />{t}</button>
          ))}</div>
        </section>

        {faqs.length > 0 && <section className={box}>
          <p className="mb-2 flex items-center gap-1.5 font-semibold"><HelpCircle className="size-4" /> Frequently Asked Questions (FAQ)</p>
          <div className="space-y-1.5">{faqs.map(({ q, a }, i) => (
            <div key={q} className="rounded-xl border border-border">
              <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex w-full items-center justify-between px-3 py-2 text-left text-xs">{q}<ChevronDown className={`size-4 transition-transform ${open === i ? "rotate-180" : ""}`} /></button>
              {open === i && <p className="px-3 pb-2 text-[11px] text-muted-foreground">{a}</p>}
            </div>
          ))}</div>
        </section>}

        <section className={box}>
          <div className="mb-2 flex items-center justify-between"><p className="flex items-center gap-1.5 font-semibold"><Activity className="size-4" /> System Status</p><span className="rounded-full border border-success px-2 text-[10px] text-success">● All Systems Operational</span></div>
          <div className="grid grid-cols-[1fr_auto] items-center gap-2">
            <div className="space-y-1.5">{SYS.map((s) => (
              <p key={s} className="flex items-center justify-between rounded-xl border border-border px-2 py-1.5 text-[11px]"><span className="flex items-center gap-1.5"><CheckCircle2 className="size-4 text-success" />{s}</span><span className="text-success">Operational</span></p>
            ))}</div>
            <div className="w-24 text-center"><ShieldCheck className="mx-auto size-14 text-success" /><p className="text-xs font-bold">All Systems Running Smoothly</p></div>
          </div>
        </section>

        <section className={`${box} text-center`}>
          <Headphones className="mx-auto size-10 text-primary" />
          <p className="text-2xl font-black italic text-gold">24×7 Support</p>
          <div className="my-2 grid grid-cols-2 gap-1 text-left text-xs">{["Quick Response", "Issue Resolution", "Technical Help", "Account & Billing"].map((t) => <p key={t} className="flex items-center gap-1"><CheckCircle2 className="size-4 text-success" />{t}</p>)}</div>
          <button onClick={() => window.open(tgLink, "_blank", "noopener,noreferrer")} className="w-full rounded-xl bg-gold py-2.5 text-sm font-bold text-black">Contact Now →</button>
        </section>
      </div>
    </main>
  );
}
