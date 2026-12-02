import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { CalendarClock, CalendarPlus, Play, Pause, Square, Clock, Repeat, Bot, Send, Users, Megaphone, FileText, Search, Pencil, Copy, Trash2, Plus, Settings, RotateCcw, AlertTriangle } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useManagedGroups, forwardingGroups } from "@/lib/group-store";
import { useAccountsDemo, accountCanForward } from "@/lib/accounts-demo";
import { useScheduler, TASK_TYPES, REPEATS, TASK_STATUSES, createTask, editTask, setTaskStatus, duplicateTask, deleteTasks, retryFailed, saveRule, deleteRule, saveAutomation, type TaskInput, type TaskStatus, type AutomationSettings } from "@/lib/scheduler-store";

export const Route = createFileRoute("/admin_/scheduler")({ head: () => ({ meta: [
  { title: "Scheduler & Automation Manager — Yonic Forward Pro Admin" }, { name: "description", content: "Owner preview for every user's scheduled tasks, recurring campaigns, automation rules, retries and logs." },
  { property: "og:title", content: "Scheduler & Automation Manager — Yonic Forward Pro Admin" }, { property: "og:description", content: "View and manage sample scheduled tasks and automation shared with the Mini App." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
] }), component: SchedulerManager });

const tabs = [["Task Scheduler", CalendarClock], ["Automation Rules", Bot], ["Recurring Tasks", Repeat], ["Auto Forward", Send], ["Auto Join", Users], ["Campaigns", Megaphone], ["Task Logs", FileText]] as const;
type Tab = (typeof tabs)[number][0];
const field = "w-full min-w-0 rounded-md border border-border bg-input p-2 text-sm outline-hidden focus:border-primary";
const stColor: Record<TaskStatus, string> = { Active: "bg-success/30 text-success", Scheduled: "bg-primary/30", Paused: "bg-gold/30 text-gold", Stopped: "bg-destructive/30 text-destructive", Failed: "bg-destructive/50" };
const blank: TaskInput = { name: "", type: "Forward", owner: "@chetanmehar", accounts: 1, groups: 1, message: "", date: "2026-12-02", time: "14:00", repeat: "Daily" };
function Box({ title, icon, extra, children }: { title: string; icon: ReactNode; extra?: ReactNode; children: ReactNode }) { return <section className="glass min-w-0 rounded-xl p-3"><header className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-bold">{icon}{title}</h2>{extra}</header>{children}</section>; }
function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) { return <label className="flex items-center justify-between gap-3 border-b border-border py-2 text-sm"><span className="min-w-0">{label}</span><input type="checkbox" role="switch" aria-label={label} checked={value} onChange={e => onChange(e.target.checked)} className="size-4 shrink-0 accent-primary" /></label>; }
const errText = (e: unknown) => { if (e instanceof Error) { try { const j = JSON.parse(e.message) as { message?: string }[]; return j[0]?.message ?? "Please check the fields"; } catch { return e.message; } } return "Something went wrong"; };

function SchedulerManager() {
  const s = useScheduler();
  const maxGroups = forwardingGroups(useManagedGroups(true)).length;
  const maxAccounts = useAccountsDemo().accounts.filter(accountCanForward).length;
  const [tab, setTab] = useState<Tab>("Task Scheduler");
  const [form, setForm] = useState<TaskInput>(blank);
  const [editId, setEditId] = useState<number | null>(null);
  const [q, setQ] = useState(""); const [statusF, setStatusF] = useState<"All" | TaskStatus>("All");
  const [sel, setSel] = useState<number[]>([]); const [bulk, setBulk] = useState("");
  const [notice, setNotice] = useState("");
  const [rule, setRule] = useState({ name: "", trigger: "" });
  const [cfg, setCfg] = useState<AutomationSettings>(s.settings);
  const run = (fn: () => void, ok: string) => { try { fn(); setNotice(ok); } catch (e) { setNotice(errText(e)); } };
  const typeFilter: Partial<Record<Tab, (t: (typeof s.tasks)[number]) => boolean>> = { "Recurring Tasks": t => t.repeat !== "Once", "Auto Forward": t => t.type === "Auto Forward", "Auto Join": t => t.type === "Auto Join", Campaigns: t => t.type === "Campaign" || t.type === "Broadcast" };
  const list = s.tasks.filter(t => (typeFilter[tab]?.(t) ?? true) && (statusF === "All" || t.status === statusF) && `${t.name} ${t.owner} ${t.type}`.toLowerCase().includes(q.toLowerCase()));
  const c = (st: TaskStatus) => s.tasks.filter(t => t.status === st).length;
  const stats = [["Total Tasks", s.tasks.length, CalendarClock, "stat-blue"], ["Active", c("Active"), Play, "stat-green"], ["Paused", c("Paused"), Pause, "stat-gold"], ["Stopped", c("Stopped"), Square, "stat-pink"], ["Scheduled", c("Scheduled"), Clock, "stat-purple"], ["Failed", c("Failed"), AlertTriangle, "stat-pink"]] as const;
  const submit = () => {
    if (form.accounts > maxAccounts) return setNotice(`Only ${maxAccounts} forwarding-ready accounts available`);
    if (form.groups > maxGroups && form.type !== "Broadcast" && form.type !== "Plan Reminder") return setNotice(`Only ${maxGroups} active forwarding groups available`);
    run(() => { if (editId) editTask(editId, form); else createTask(form); setForm(blank); setEditId(null); }, editId ? "Task updated" : "Scheduled task added (preview — nothing is sent)");
  };
  const applyBulk = () => { if (!sel.length || !bulk) return setNotice("Select tasks and an action"); run(() => { if (bulk === "Delete") deleteTasks(sel); else setTaskStatus(sel, bulk as "Active" | "Paused" | "Stopped"); }, `Applied to ${sel.length} task(s)`); setSel([]); };
  const showTable = tab !== "Automation Rules" && tab !== "Task Logs";

  return (
    <AdminShell>
      <section className="glass flex flex-wrap items-center gap-4 rounded-xl border-primary p-4"><CalendarClock className="size-14 shrink-0 text-primary" /><div className="min-w-0 flex-1"><h1 className="text-2xl font-extrabold italic">Scheduler & Automation Manager</h1><p className="text-sm text-muted-foreground">Schedule forwarding, messages, campaigns and automate tasks for all users. Sample data — no task actually runs or sends yet.</p></div></section>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">{stats.map(([l, v, I, k]) => <div key={l} className="glass flex items-center gap-3 rounded-xl p-3"><div className={`${k} grid size-11 shrink-0 place-items-center rounded-xl`}><I className="size-5" /></div><div><p className="text-xs">{l}</p><p className="text-lg font-bold">{v}</p></div></div>)}</div>
      <nav className="flex gap-2 overflow-x-auto">{tabs.map(([l, I]) => <button key={l} onClick={() => setTab(l)} className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm ${tab === l ? "btn-glow" : "glass"}`}><I className="size-4" />{l}</button>)}</nav>
      {!s.settings.schedulerOn && <p className="rounded-lg border border-destructive p-2 text-sm">Task Scheduler is OFF — users cannot create or resume tasks.</p>}
      {notice && <p role="status" className="rounded-lg border border-primary p-2 text-sm">{notice}</p>}

      {showTable && <div className="grid gap-3 xl:grid-cols-[1fr_2fr]">
        <Box title={editId ? `Edit Task #${editId}` : "Create New Scheduled Task"} icon={<CalendarPlus className="size-5" />}>
          <div className="grid gap-2 text-sm">
            <label>Task Name<input aria-label="Task name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className={field} /></label>
            <label>Task Type<select aria-label="Task type" value={form.type} onChange={e => setForm({ ...form, type: e.target.value as TaskInput["type"] })} className={field}>{TASK_TYPES.map(t => <option key={t}>{t}</option>)}</select></label>
            <label>User<input aria-label="Task user" value={form.owner} onChange={e => setForm({ ...form, owner: e.target.value })} className={field} /></label>
            <div className="grid grid-cols-2 gap-2"><label>Accounts (max {maxAccounts})<input aria-label="Accounts" type="number" min={0} value={form.accounts} onChange={e => setForm({ ...form, accounts: Number(e.target.value) })} className={field} /></label><label>Groups (max {maxGroups})<input aria-label="Groups" type="number" min={0} value={form.groups} onChange={e => setForm({ ...form, groups: Number(e.target.value) })} className={field} /></label></div>
            <label>Message / Content<textarea aria-label="Message content" value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} rows={3} className={field} /></label>
            <div className="grid grid-cols-2 gap-2"><input aria-label="Schedule date" type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} className={field} /><input aria-label="Schedule time" type="time" value={form.time} onChange={e => setForm({ ...form, time: e.target.value })} className={field} /></div>
            <label>Repeat / Recurring<select aria-label="Repeat" value={form.repeat} onChange={e => setForm({ ...form, repeat: e.target.value as TaskInput["repeat"] })} className={field}>{REPEATS.map(r => <option key={r}>{r}</option>)}</select></label>
            <button onClick={submit} className="btn-glow rounded-lg py-2 font-semibold">{editId ? "Save Task" : "Add Scheduled Task"}</button>
            {editId && <button onClick={() => { setEditId(null); setForm(blank); }} className="rounded-lg border border-border py-1.5">Cancel edit</button>}
          </div>
        </Box>
        <Box title={`Scheduled Tasks (${list.length})`} icon={<CalendarClock className="size-5" />} extra={<button onClick={() => { try { setNotice(`${retryFailed()} failed task(s) re-queued`); } catch (err) { setNotice(err instanceof Error ? err.message : "Retry failed"); } }} className="flex items-center gap-1 rounded-md border border-gold px-2 py-1 text-xs"><RotateCcw className="size-3" />Retry Failed</button>}>
          <div className="mb-2 flex flex-wrap gap-2"><label className="flex min-w-48 flex-1 items-center gap-2 rounded-md border border-border px-2"><Search className="size-4" /><input aria-label="Search tasks" value={q} onChange={e => setQ(e.target.value)} placeholder="Search by name, user, type…" className="w-full bg-transparent py-1.5 text-sm outline-hidden" /></label><select aria-label="Status filter" value={statusF} onChange={e => setStatusF(e.target.value as "All" | TaskStatus)} className={`${field} w-auto`}><option>All</option>{TASK_STATUSES.map(x => <option key={x}>{x}</option>)}</select></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-xs"><thead><tr className="border-b border-border text-left"><th><input type="checkbox" aria-label="Select all tasks" checked={list.length > 0 && list.every(t => sel.includes(t.id))} onChange={e => setSel(e.target.checked ? list.map(t => t.id) : [])} /></th><th>Task</th><th>User</th><th>Type</th><th>Acc.</th><th>Groups</th><th>Schedule</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>{list.map(t => <tr key={t.id} className="border-b border-border/50"><td className="py-1.5"><input type="checkbox" aria-label={`Select ${t.name}`} checked={sel.includes(t.id)} onChange={e => setSel(e.target.checked ? [...sel, t.id] : sel.filter(x => x !== t.id))} /></td><td>{t.name}</td><td>{t.owner}</td><td>{t.type}</td><td>{t.accounts}</td><td>{t.groups || "—"}</td><td className="whitespace-nowrap">{t.repeat}, {t.time}</td><td><span className={`rounded-full px-2 ${stColor[t.status]}`}>{t.status}</span></td>
              <td className="flex gap-1.5 py-1.5">
                {t.status === "Active" ? <button aria-label={`Pause ${t.name}`} onClick={() => run(() => setTaskStatus([t.id], "Paused"), "Task paused")}><Pause className="size-4 text-gold" /></button> : <button aria-label={`Resume ${t.name}`} disabled={t.status === "Stopped"} onClick={() => run(() => setTaskStatus([t.id], "Active"), "Task resumed")} className="disabled:opacity-30"><Play className="size-4 text-success" /></button>}
                <button aria-label={`Stop ${t.name}`} onClick={() => run(() => setTaskStatus([t.id], "Stopped"), "Task stopped")}><Square className="size-4 text-destructive" /></button>
                <button aria-label={`Edit ${t.name}`} onClick={() => { const { id: _i, status: _s, retries: _r, runs: _n, ...rest } = t; setForm(rest); setEditId(t.id); }}><Pencil className="size-4" /></button>
                <button aria-label={`Duplicate ${t.name}`} onClick={() => run(() => duplicateTask(t.id), "Task duplicated")}><Copy className="size-4" /></button>
                <button aria-label={`Delete ${t.name}`} onClick={() => run(() => deleteTasks([t.id]), "Task deleted")}><Trash2 className="size-4 text-destructive" /></button>
              </td></tr>)}</tbody></table>{!list.length && <p className="p-3 text-center text-sm text-muted-foreground">No tasks found</p>}</div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm"><span>Bulk Actions:</span><select aria-label="Bulk action" value={bulk} onChange={e => setBulk(e.target.value)} className={`${field} w-auto`}><option value="">Select Action</option><option value="Active">Resume</option><option value="Paused">Pause</option><option value="Stopped">Stop</option><option>Delete</option></select><button onClick={applyBulk} className="btn-glow rounded-md px-3 py-1.5">Apply</button></div>
        </Box>
      </div>}

      {tab === "Task Logs" && <Box title="Task History & Logs" icon={<FileText className="size-5" />}><ul className="space-y-1.5 text-sm">{s.logs.map(l => <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 border-b border-border py-1"><span>{l.text}</span><span className="text-xs text-muted-foreground">{l.at}</span></li>)}</ul></Box>}

      <div className="grid gap-3 lg:grid-cols-2">
        <Box title={`Automation Rules (${s.rules.length})`} icon={<Bot className="size-5" />}>
          <div className="mb-2 grid grid-cols-[1fr_1fr_auto] gap-2"><input aria-label="Rule name" value={rule.name} onChange={e => setRule({ ...rule, name: e.target.value })} placeholder="Rule name" className={field} /><input aria-label="Rule trigger" value={rule.trigger} onChange={e => setRule({ ...rule, trigger: e.target.value })} placeholder="Trigger" className={field} /><button onClick={() => run(() => { saveRule({ ...rule, on: true }); setRule({ name: "", trigger: "" }); }, "Rule added")} className="btn-glow flex items-center gap-1 rounded-md px-2 text-sm"><Plus className="size-4" />Add Rule</button></div>
          <ul className="space-y-1 text-sm">{s.rules.map(r => <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border py-1"><span className="min-w-0">{r.name} <span className="text-xs text-muted-foreground">· {r.trigger}</span></span><span className="flex items-center gap-2"><button aria-label={`Toggle ${r.name}`} onClick={() => run(() => saveRule({ name: r.name, trigger: r.trigger, on: !r.on }, r.id), "Rule updated")} className={`rounded-full px-2 text-xs ${r.on ? "bg-success/30 text-success" : "bg-muted"}`}>{r.on ? "ON" : "OFF"}</button><button aria-label={`Delete rule ${r.name}`} onClick={() => run(() => deleteRule(r.id), "Rule deleted")}><Trash2 className="size-4 text-destructive" /></button></span></li>)}</ul>
        </Box>
        <Box title="Global Automation Settings" icon={<Settings className="size-5" />}>
          <div className="grid gap-x-4 sm:grid-cols-2">
            {([["schedulerOn", "Enable Task Scheduler"], ["rulesOn", "Enable Automation Rules"], ["autoForward", "Auto Forward (Real-time)"], ["autoJoin", "Auto Join Groups / Channels"], ["autoWelcome", "Auto Welcome Message"], ["expiryReminder", "Auto Plan Expiry Reminder"], ["recurringCampaigns", "Auto Recurring Campaigns"], ["autoRetry", "Auto Retry Failed Tasks"], ["keywordFilter", "Auto Filter (Keywords)"]] as const).map(([k, l]) => <Toggle key={k} label={l} value={cfg[k]} onChange={v => setCfg({ ...cfg, [k]: v })} />)}
            <label className="py-2 text-sm">Delay Between Forwards (sec)<input aria-label="Delay between forwards" type="number" min={1} value={cfg.delaySeconds} onChange={e => setCfg({ ...cfg, delaySeconds: Number(e.target.value) })} className={field} /></label>
            <label className="py-2 text-sm">Retry on Failed Task (times)<input aria-label="Max retries" type="number" min={0} value={cfg.maxRetries} onChange={e => setCfg({ ...cfg, maxRetries: Number(e.target.value) })} className={field} /></label>
          </div>
          <p className="text-xs text-muted-foreground">Telegram API limits and FloodWait always take priority over this delay.</p>
          <button onClick={() => run(() => saveAutomation(cfg), "Automation settings saved — Mini App updated")} className="btn-glow mt-2 rounded-md px-4 py-2 text-sm">Save Settings</button>
        </Box>
      </div>
    </AdminShell>
  );
}
