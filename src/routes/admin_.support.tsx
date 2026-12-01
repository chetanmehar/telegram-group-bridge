import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { Headphones, Ticket, MessageCircle, RefreshCw, CheckCircle2, XCircle, Clock, BookOpen, Settings, Zap, Layers, FileText, Search, Send, Pencil, Trash2, Plus, User, RotateCcw } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useSupport, STATUSES, PRIORITIES, ADMINS, replyTicket, setStatus, setPriority, assignTicket, deleteTickets, saveFaq, deleteFaq, saveSupportSettings, addCanned, deleteCanned, avgResponseMinutes, fmt, type Status, type Faq, type SupportSettings } from "@/lib/support-store";

export const Route = createFileRoute("/admin_/support")({ head: () => ({ meta: [
  { title: "Support & Help Desk Manager — Yonic Forward Pro Admin" }, { name: "description", content: "Owner preview for support tickets, replies, FAQs, help center, auto replies and response times." },
  { property: "og:title", content: "Support & Help Desk Manager — Yonic Forward Pro Admin" }, { property: "og:description", content: "Manage sample support tickets, FAQs and support settings shared with the Mini App." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
] }), component: SupportManager });

const tabs = [["Tickets", Ticket], ["FAQ Manager", BookOpen], ["Support Settings", Settings], ["Auto Reply", Zap], ["Canned Replies", Layers], ["Help Center Page", FileText]] as const;
type Tab = (typeof tabs)[number][0];
const field = "w-full min-w-0 rounded-md border border-border bg-input p-2 text-sm outline-hidden focus:border-primary";
const stColor: Record<Status, string> = { Open: "bg-primary/30 text-primary-foreground", "In Progress": "bg-gold/30 text-gold", Resolved: "bg-success/30 text-success", Closed: "bg-destructive/30 text-destructive" };
const prColor = { High: "bg-destructive/40", Medium: "bg-gold/40", Low: "bg-success/40" };
function Box({ title, icon, extra, children }: { title: string; icon: ReactNode; extra?: ReactNode; children: ReactNode }) { return <section className="glass min-w-0 rounded-xl p-3"><header className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-bold">{icon}{title}</h2>{extra}</header>{children}</section>; }
function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) { return <label className="flex items-center justify-between gap-3 border-b border-border py-2 text-sm"><span className="min-w-0">{label}</span><input type="checkbox" role="switch" aria-label={label} checked={value} onChange={e => onChange(e.target.checked)} className="size-4 shrink-0 accent-primary" /></label>; }

function SupportManager() {
  const s = useSupport();
  const [tab, setTab] = useState<Tab>("Tickets");
  const [filter, setFilter] = useState<"All" | Status>("All");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<number[]>([]);
  const [activeId, setActiveId] = useState<number>(s.tickets[0]?.id ?? 0);
  const [reply, setReply] = useState("");
  const [bulk, setBulk] = useState("");
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState<SupportSettings>(s.settings);
  const [faqEdit, setFaqEdit] = useState<{ id?: number; q: string; a: string; active: boolean } | null>(null);
  const [canned, setCanned] = useState({ title: "", text: "" });
  const run = (fn: () => void, ok: string) => { try { fn(); setNotice(ok); } catch (e) { setNotice(e instanceof Error ? (e.message.startsWith("[") ? "Please check the fields" : e.message) : "Something went wrong"); } };
  const count = (st: Status) => s.tickets.filter(t => t.status === st).length;
  const list = s.tickets.filter(t => (filter === "All" || t.status === filter) && `#${t.id} ${t.user} ${t.subject} ${t.messages.map(m => m.text).join(" ")}`.toLowerCase().includes(q.toLowerCase()));
  const active = s.tickets.find(t => t.id === activeId);
  const userTickets = active ? s.tickets.filter(t => t.user === active.user) : [];
  const avg = avgResponseMinutes(s.tickets);
  const stats = [["Total Tickets", s.tickets.length, Ticket, "stat-blue"], ["Open", count("Open"), MessageCircle, "stat-green"], ["In Progress", count("In Progress"), RefreshCw, "stat-gold"], ["Resolved", count("Resolved"), CheckCircle2, "stat-purple"], ["Closed", count("Closed"), XCircle, "stat-pink"], ["Avg. Response", avg === null ? "—" : `${avg} min`, Clock, "stat-blue"]] as const;
  const applyBulk = () => {
    if (!sel.length || !bulk) return setNotice("Select tickets and an action");
    const [kind, val] = bulk.split(":");
    run(() => { if (kind === "status") setStatus(sel, val as Status); else if (kind === "priority") setPriority(sel, val as (typeof PRIORITIES)[number]); else if (kind === "assign") assignTicket(sel, val ?? ""); else if (kind === "delete") deleteTickets(sel); }, `Bulk action applied to ${sel.length} ticket(s)`);
    setSel([]);
  };
  const saveSettings = (next: SupportSettings, ok: string) => run(() => saveSupportSettings(next), ok);

  return (
    <AdminShell>
      <section className="glass flex flex-wrap items-center gap-4 rounded-xl border-primary p-4">
        <Headphones className="size-14 shrink-0 text-primary" />
        <div className="min-w-0 flex-1"><h1 className="text-2xl font-extrabold italic">Support & Help Desk Manager</h1><p className="text-sm text-muted-foreground">Manage user support, tickets, replies, FAQs and help center from one place. Sample data — replies are not sent to Telegram yet.</p></div>
      </section>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">{stats.map(([l, v, I, k]) => <div key={l} className="glass flex items-center gap-3 rounded-xl p-3"><div className={`${k} grid size-11 shrink-0 place-items-center rounded-xl`}><I className="size-5" /></div><div className="min-w-0"><p className="truncate text-xs">{l}</p><p className="text-lg font-bold">{v}</p></div></div>)}</div>
      <nav className="flex gap-2 overflow-x-auto">{tabs.map(([l, I]) => <button key={l} onClick={() => { setTab(l); setDraft(s.settings); }} className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm ${tab === l ? "btn-glow" : "glass"}`}><I className="size-4" />{l}</button>)}</nav>
      {notice && <p role="status" className="rounded-lg border border-primary p-2 text-sm">{notice}</p>}

      {tab === "Tickets" && <div className="grid gap-3 xl:grid-cols-[1.4fr_1fr_0.8fr]">
        <Box title={`Support Tickets (${count("Open")} Open)`} icon={<Ticket className="size-5" />}>
          <label className="mb-2 flex items-center gap-2 rounded-md border border-border px-2"><Search className="size-4" /><input aria-label="Search tickets" value={q} onChange={e => setQ(e.target.value)} placeholder="Search by ID, username, message…" className="w-full bg-transparent py-2 text-sm outline-hidden" /></label>
          <div className="mb-2 flex gap-1.5 overflow-x-auto">{(["All", ...STATUSES] as const).map(f => <button key={f} onClick={() => setFilter(f)} className={`shrink-0 rounded-full px-3 py-1 text-xs ${filter === f ? "btn-glow" : "border border-border"}`}>{f} ({f === "All" ? s.tickets.length : count(f)})</button>)}</div>
          <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-xs"><thead><tr className="border-b border-border text-left"><th className="py-1"><input type="checkbox" aria-label="Select all tickets" checked={list.length > 0 && list.every(t => sel.includes(t.id))} onChange={e => setSel(e.target.checked ? list.map(t => t.id) : [])} /></th><th>#</th><th>User</th><th>Subject</th><th>Priority</th><th>Time</th><th>Status</th></tr></thead>
            <tbody>{list.map(t => <tr key={t.id} onClick={() => setActiveId(t.id)} className={`cursor-pointer border-b border-border/50 ${t.id === activeId ? "bg-primary/15" : ""}`}><td className="py-1.5" onClick={e => e.stopPropagation()}><input type="checkbox" aria-label={`Select ticket ${t.id}`} checked={sel.includes(t.id)} onChange={e => setSel(e.target.checked ? [...sel, t.id] : sel.filter(x => x !== t.id))} /></td><td>#{t.id}</td><td>{t.user}</td><td>{t.subject}</td><td><span className={`rounded px-1.5 ${prColor[t.priority]}`}>{t.priority}</span></td><td className="whitespace-nowrap">{fmt(t.createdAt)}</td><td><span className={`whitespace-nowrap rounded-full px-2 ${stColor[t.status]}`}>{t.status}</span></td></tr>)}</tbody></table>{!list.length && <p className="p-3 text-center text-sm text-muted-foreground">No tickets found</p>}</div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm"><span>Bulk Actions:</span><select aria-label="Bulk action" value={bulk} onChange={e => setBulk(e.target.value)} className={`${field} w-auto`}><option value="">Select Action</option>{STATUSES.map(x => <option key={x} value={`status:${x}`}>Mark {x}</option>)}{PRIORITIES.map(x => <option key={x} value={`priority:${x}`}>Priority {x}</option>)}{ADMINS.map(x => <option key={x} value={`assign:${x}`}>Assign: {x}</option>)}<option value="delete:">Delete</option></select><button onClick={applyBulk} className="btn-glow rounded-md px-3 py-1.5">Apply</button></div>
        </Box>
        <Box title={active ? `Ticket #${active.id}` : "Ticket"} icon={<MessageCircle className="size-5" />} extra={active && <span className={`rounded-full px-2 text-xs ${stColor[active.status]}`}>{active.status}</span>}>
          {active ? <>
            <p className="mb-2 text-sm"><b>{active.user}</b> · ID {active.userId} · <span className="rounded bg-primary/30 px-1">{active.plan}</span> · {active.subject}</p>
            <div className="max-h-80 space-y-2 overflow-y-auto">{active.messages.map((m, i) => <div key={i} className={`max-w-[85%] whitespace-pre-wrap rounded-xl p-2 text-sm ${m.from === "user" ? "glass" : "ml-auto bg-primary/40"}`}>{m.from === "auto" && <p className="text-[10px] text-gold">Auto Reply</p>}{m.text}<p className="text-right text-[10px] text-muted-foreground">{fmt(m.at)}</p></div>)}</div>
            <select aria-label="Canned reply" value="" onChange={e => setReply(e.target.value)} className={`${field} mt-2`}><option value="">Insert canned reply…</option>{s.canned.map(c => <option key={c.id} value={c.text}>{c.title}</option>)}</select>
            <div className="mt-2 flex gap-2"><textarea aria-label="Type your reply" value={reply} onChange={e => setReply(e.target.value)} rows={2} placeholder="Type your reply…" className={field} /><button aria-label="Send reply" onClick={() => run(() => { replyTicket(active.id, reply, Date.now()); setReply(""); }, "Reply added (shown in Mini App, not sent to Telegram)")} className="btn-glow grid size-11 shrink-0 place-items-center rounded-lg"><Send className="size-5" /></button></div>
          </> : <p className="text-sm text-muted-foreground">Select a ticket</p>}
        </Box>
        <div className="space-y-3">
          <Box title="User & Ticket Info" icon={<User className="size-5" />}>{active && <ul className="space-y-1 text-sm"><li><b>{active.user}</b></li><li>User ID: {active.userId}</li><li>Plan: {active.plan}</li><li>Tickets: {userTickets.length} ({userTickets.filter(t => t.status === "Open").length} Open)</li><li>Assigned: {active.assignee}</li><li className="pt-1 text-xs text-muted-foreground">History: {userTickets.map(t => `#${t.id} ${t.status}`).join(", ")}</li><li className="pt-1"><Link to="/users" className="text-primary underline">View Profile</Link></li></ul>}</Box>
          <Box title="Quick Actions" icon={<Zap className="size-5 text-gold" />}>{active && <div className="grid gap-2 text-sm">
            <button onClick={() => run(() => setStatus([active.id], "Resolved"), "Marked as Resolved")} className="rounded-md bg-success/30 p-2">Mark as Resolved</button>
            <button onClick={() => run(() => setStatus([active.id], "In Progress"), "Moved to In Progress")} className="rounded-md bg-gold/30 p-2">Move to In Progress</button>
            <button onClick={() => run(() => setStatus([active.id], "Open"), "Ticket reopened")} className="flex items-center justify-center gap-1 rounded-md bg-primary/30 p-2"><RotateCcw className="size-4" />Reopen</button>
            <button onClick={() => run(() => setStatus([active.id], "Closed"), "Ticket closed")} className="rounded-md bg-destructive/30 p-2">Close Ticket</button>
            <select aria-label="Assign to admin" value={active.assignee} onChange={e => run(() => assignTicket([active.id], e.target.value), `Assigned to ${e.target.value}`)} className={field}>{ADMINS.map(a => <option key={a}>{a}</option>)}</select>
            <select aria-label="Ticket priority" value={active.priority} onChange={e => run(() => setPriority([active.id], e.target.value as (typeof PRIORITIES)[number]), "Priority updated")} className={field}>{PRIORITIES.map(p => <option key={p}>{p}</option>)}</select>
          </div>}</Box>
        </div>
      </div>}

      {tab === "FAQ Manager" && <Box title={`FAQ / Help Center Manager (${s.faqs.length})`} icon={<BookOpen className="size-5" />} extra={<button onClick={() => setFaqEdit({ q: "", a: "", active: true })} className="btn-glow flex items-center gap-1 rounded-md px-3 py-1 text-sm"><Plus className="size-4" />Add FAQ</button>}>
        {faqEdit && <div className="mb-3 space-y-2 rounded-lg border border-primary p-2"><input aria-label="FAQ question" value={faqEdit.q} onChange={e => setFaqEdit({ ...faqEdit, q: e.target.value })} placeholder="Question" className={field} /><textarea aria-label="FAQ answer" value={faqEdit.a} onChange={e => setFaqEdit({ ...faqEdit, a: e.target.value })} placeholder="Answer" rows={3} className={field} /><Toggle label="Active" value={faqEdit.active} onChange={v => setFaqEdit({ ...faqEdit, active: v })} /><div className="flex gap-2"><button onClick={() => run(() => { saveFaq({ q: faqEdit.q, a: faqEdit.a, active: faqEdit.active }, faqEdit.id); setFaqEdit(null); }, "FAQ saved — Mini App updated")} className="btn-glow rounded-md px-3 py-1.5 text-sm">Save FAQ</button><button onClick={() => setFaqEdit(null)} className="rounded-md border border-border px-3 py-1.5 text-sm">Cancel</button></div></div>}
        <ul className="space-y-1.5">{s.faqs.map((f: Faq, i) => <li key={f.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border py-1.5 text-sm"><span className="min-w-0"><b>{i + 1}. {f.q}</b><span className="block truncate text-xs text-muted-foreground">{f.a}</span></span><span className="flex items-center gap-1.5"><button onClick={() => run(() => saveFaq({ q: f.q, a: f.a, active: !f.active }, f.id), "FAQ status updated")} className={`rounded-full px-2 text-xs ${f.active ? "bg-success/30 text-success" : "bg-muted"}`}>{f.active ? "Active" : "Inactive"}</button><button aria-label={`Edit FAQ ${i + 1}`} onClick={() => setFaqEdit({ id: f.id, q: f.q, a: f.a, active: f.active })}><Pencil className="size-4" /></button><button aria-label={`Delete FAQ ${i + 1}`} onClick={() => run(() => deleteFaq(f.id), "FAQ deleted")}><Trash2 className="size-4 text-destructive" /></button></span></li>)}</ul>
      </Box>}

      {tab === "Support Settings" && <Box title="Support Settings" icon={<Settings className="size-5" />}>
        <Toggle label="Enable Support System" value={draft.enabled} onChange={v => setDraft({ ...draft, enabled: v })} />
        <Toggle label="Allow Users to Create Tickets" value={draft.allowTickets} onChange={v => setDraft({ ...draft, allowTickets: v })} />
        <Toggle label="Auto Reply (Initial Response)" value={draft.autoReplyOn} onChange={v => setDraft({ ...draft, autoReplyOn: v })} />
        <Toggle label="Show Help / FAQ Page to Users" value={draft.showFaq} onChange={v => setDraft({ ...draft, showFaq: v })} />
        <label className="mt-2 block text-sm">Support Username<input aria-label="Support Username" value={draft.supportUsername} onChange={e => setDraft({ ...draft, supportUsername: e.target.value })} className={`${field} mt-1`} /></label>
        <label className="mt-2 block text-sm">Support Message<textarea aria-label="Support Message" value={draft.supportMessage} onChange={e => setDraft({ ...draft, supportMessage: e.target.value })} rows={3} className={`${field} mt-1`} /></label>
        <button onClick={() => saveSettings(draft, "Support settings saved — Mini App updated")} className="btn-glow mt-3 rounded-md px-4 py-2 text-sm">Save Settings</button>
      </Box>}

      {tab === "Auto Reply" && <Box title="Auto Reply Message (First Response)" icon={<Zap className="size-5" />}>
        <Toggle label="Auto Reply ON" value={draft.autoReplyOn} onChange={v => setDraft({ ...draft, autoReplyOn: v })} />
        <textarea aria-label="Auto reply message" value={draft.autoReply} onChange={e => setDraft({ ...draft, autoReply: e.target.value })} rows={6} className={`${field} mt-2`} />
        <button onClick={() => saveSettings(draft, "Auto reply saved — applies to new tickets")} className="btn-glow mt-3 rounded-md px-4 py-2 text-sm">Save Auto Reply</button>
      </Box>}

      {tab === "Canned Replies" && <Box title="Canned Replies" icon={<Layers className="size-5" />}>
        <div className="mb-3 grid gap-2 sm:grid-cols-[1fr_2fr_auto]"><input aria-label="Canned reply title" value={canned.title} onChange={e => setCanned({ ...canned, title: e.target.value })} placeholder="Title" className={field} /><input aria-label="Canned reply text" value={canned.text} onChange={e => setCanned({ ...canned, text: e.target.value })} placeholder="Reply text" className={field} /><button onClick={() => run(() => { addCanned(canned); setCanned({ title: "", text: "" }); }, "Canned reply added")} className="btn-glow rounded-md px-3 text-sm">Add</button></div>
        <ul className="space-y-1.5">{s.canned.map(c => <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 border-b border-border py-1.5 text-sm"><span className="min-w-0"><b>{c.title}</b><span className="block text-xs text-muted-foreground">{c.text}</span></span><button aria-label={`Delete ${c.title}`} onClick={() => run(() => deleteCanned(c.id), "Canned reply deleted")}><Trash2 className="size-4 text-destructive" /></button></li>)}</ul>
      </Box>}

      {tab === "Help Center Page" && <Box title="Help Center Content" icon={<FileText className="size-5" />}>
        <label className="block text-sm">Heading<input aria-label="Help heading" value={draft.helpTitle} onChange={e => setDraft({ ...draft, helpTitle: e.target.value })} className={`${field} mt-1`} /></label>
        <label className="mt-2 block text-sm">Content<textarea aria-label="Help content" value={draft.helpBody} onChange={e => setDraft({ ...draft, helpBody: e.target.value })} rows={5} className={`${field} mt-1`} /></label>
        <button onClick={() => saveSettings(draft, "Help Center saved — Mini App updated")} className="btn-glow mt-3 rounded-md px-4 py-2 text-sm">Save Help Center</button>
        <Link to="/support" className="ml-3 text-sm text-primary underline">Open Mini App Support</Link>
      </Box>}
    </AdminShell>
  );
}
