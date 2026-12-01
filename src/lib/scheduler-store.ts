import { useSyncExternalStore } from "react";
import { z } from "zod";

export const TASK_TYPES = ["Forward", "Broadcast", "Plan Reminder", "Auto Join", "Auto Forward", "Welcome", "Campaign"] as const;
export const REPEATS = ["Once", "Every 30 Min", "Daily", "Weekly", "Monthly", "Real-time"] as const;
export const TASK_STATUSES = ["Active", "Scheduled", "Paused", "Stopped", "Failed"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];
export const MINI_APP_OWNER = "@chetanmehar";

export const taskInputSchema = z.object({
  name: z.string().trim().min(2, "Task name is required").max(80),
  type: z.enum(TASK_TYPES), owner: z.string().regex(/^@[A-Za-z0-9_]{3,32}$/, "Use a valid @username"),
  accounts: z.number().int().min(0).max(10000), groups: z.number().int().min(0).max(100000000),
  message: z.string().trim().max(4000), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date"), time: z.string().regex(/^\d{2}:\d{2}$/, "Choose a time"),
  repeat: z.enum(REPEATS),
}).superRefine((t, ctx) => {
  if (["Forward", "Broadcast", "Welcome", "Campaign", "Plan Reminder"].includes(t.type) && t.message.length < 2) ctx.addIssue({ code: "custom", path: ["message"], message: "Message is required" });
  if (["Forward", "Auto Forward", "Auto Join"].includes(t.type) && t.accounts < 1) ctx.addIssue({ code: "custom", path: ["accounts"], message: "Select at least one account" });
  if (["Forward", "Auto Forward"].includes(t.type) && t.groups < 1) ctx.addIssue({ code: "custom", path: ["groups"], message: "Select at least one group" });
});
export type TaskInput = z.infer<typeof taskInputSchema>;
export type Task = TaskInput & { id: number; status: TaskStatus; retries: number; runs: number };
export type Rule = { id: number; name: string; trigger: string; on: boolean };
export type Log = { id: number; taskId: number; text: string; at: string };
export const settingsSchema = z.object({ schedulerOn: z.boolean(), rulesOn: z.boolean(), autoForward: z.boolean(), autoJoin: z.boolean(), autoWelcome: z.boolean(), expiryReminder: z.boolean(), recurringCampaigns: z.boolean(), autoRetry: z.boolean(), keywordFilter: z.boolean(), delaySeconds: z.number().int().min(1).max(3600), maxRetries: z.number().int().min(0).max(10) });
export type AutomationSettings = z.infer<typeof settingsSchema>;
export const defaultAutomation: AutomationSettings = { schedulerOn: true, rulesOn: true, autoForward: true, autoJoin: true, autoWelcome: true, expiryReminder: true, recurringCampaigns: true, autoRetry: true, keywordFilter: true, delaySeconds: 5, maxRetries: 3 };

const seedTasks = (): Task[] => [
  { id: 1, name: "Daily Promo Forward", type: "Forward", owner: "@user_1245", accounts: 10, groups: 25, message: "🔥 Daily promo offer", date: "2026-12-01", time: "14:00", repeat: "Daily", status: "Active", retries: 0, runs: 12 },
  { id: 2, name: "New Update Broadcast", type: "Broadcast", owner: "@chetanmehar", accounts: 5, groups: 120, message: "📢 New Update Available", date: "2026-12-01", time: "09:00", repeat: "Daily", status: "Active", retries: 0, runs: 8 },
  { id: 3, name: "Plan Expiry Reminder", type: "Plan Reminder", owner: "@chetanmehar", accounts: 8, groups: 0, message: "Aapka plan {days} din mein expire hoga", date: "2026-12-01", time: "18:00", repeat: "Daily", status: "Active", retries: 0, runs: 30 },
  { id: 4, name: "Auto Join New Groups", type: "Auto Join", owner: "@rahul_tech", accounts: 12, groups: 0, message: "", date: "2026-12-01", time: "00:00", repeat: "Every 30 Min", status: "Paused", retries: 0, runs: 44 },
  { id: 5, name: "Auto Forward from Source", type: "Auto Forward", owner: "@game_king", accounts: 6, groups: 15, message: "", date: "2026-12-01", time: "00:00", repeat: "Real-time", status: "Failed", retries: 1, runs: 3 },
  { id: 6, name: "Weekend Campaign", type: "Campaign", owner: "@vip_user01", accounts: 4, groups: 60, message: "🎁 Weekend offer", date: "2026-12-05", time: "10:00", repeat: "Weekly", status: "Scheduled", retries: 0, runs: 0 },
];
const seedRules = (): Rule[] => [
  { id: 1, name: "Auto Forward New Posts", trigger: "New Post", on: true }, { id: 2, name: "Auto Join User to Groups", trigger: "New User", on: true },
  { id: 3, name: "Auto Send Welcome Msg", trigger: "User Start", on: true }, { id: 4, name: "Plan Expiry Auto Message", trigger: "Plan Expiry", on: true },
  { id: 5, name: "Auto Broadcast (Every 6H)", trigger: "Time Based", on: false },
];
type State = { tasks: Task[]; rules: Rule[]; logs: Log[]; settings: AutomationSettings };
const fresh = (): State => ({ tasks: seedTasks(), rules: seedRules(), logs: [{ id: 1, taskId: 5, text: "Auto Forward from Source failed: account session not connected (sample)", at: "01 Dec, 03:20 pm" }], settings: defaultAutomation });
let state = fresh(); const initial = state;
const ls = new Set<() => void>();
const set = (n: Partial<State>) => { state = { ...state, ...n }; ls.forEach(f => f()); };
export function useScheduler() { return useSyncExternalStore(f => { ls.add(f); return () => { ls.delete(f); }; }, () => state, () => initial); }
export function getScheduler() { return state; }
export function resetSchedulerStore() { state = fresh(); ls.forEach(f => f()); }
const stamp = () => new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
const log = (taskId: number, text: string): Log[] => [{ id: Math.max(0, ...state.logs.map(l => l.id)) + 1, taskId, text, at: stamp() }, ...state.logs].slice(0, 200);

export function createTask(input: TaskInput) {
  if (!state.settings.schedulerOn) throw new Error("Task Scheduler is turned off by the Owner");
  const t = taskInputSchema.parse(input);
  const id = Math.max(0, ...state.tasks.map(x => x.id)) + 1;
  set({ tasks: [{ ...t, id, status: "Scheduled", retries: 0, runs: 0 }, ...state.tasks], logs: log(id, `Created "${t.name}" for ${t.owner}`) });
  return id;
}
export function editTask(id: number, input: TaskInput) { const t = taskInputSchema.parse(input); if (!state.tasks.some(x => x.id === id)) throw new Error("Task not found"); set({ tasks: state.tasks.map(x => (x.id === id ? { ...x, ...t } : x)), logs: log(id, `Edited "${t.name}"`) }); }
/** Stopped tasks cannot be resumed; they must be duplicated. */
export function setTaskStatus(ids: number[], status: "Active" | "Paused" | "Stopped") {
  if (status === "Active" && !state.settings.schedulerOn) throw new Error("Task Scheduler is turned off by the Owner");
  const s = new Set(ids); let logs = state.logs;
  const tasks = state.tasks.map(t => { if (!s.has(t.id) || (t.status === "Stopped" && status !== "Stopped")) return t; logs = [{ id: logs.length + 1000 + t.id, taskId: t.id, text: `${status === "Active" ? "Resumed" : status} "${t.name}"`, at: stamp() }, ...logs]; return { ...t, status }; });
  set({ tasks, logs });
}
export function duplicateTask(id: number) { const t = state.tasks.find(x => x.id === id); if (!t) throw new Error("Task not found"); const { id: _i, status: _s, retries: _r, runs: _n, ...rest } = t; return createTask({ ...rest, name: `${t.name} (copy)`.slice(0, 80) }); }
export function deleteTasks(ids: number[]) { const s = new Set(ids); set({ tasks: state.tasks.filter(t => !s.has(t.id)) }); }
/** Re-queues failed tasks that are still under the retry limit. */
export function retryFailed() {
  const { autoRetry, maxRetries } = state.settings; if (!autoRetry) throw new Error("Auto Retry is off");
  let n = 0; const tasks = state.tasks.map(t => (t.status === "Failed" && t.retries < maxRetries ? (n++, { ...t, status: "Scheduled" as const, retries: t.retries + 1 }) : t));
  set({ tasks, logs: n ? log(0, `Re-queued ${n} failed task(s) for retry`) : state.logs }); return n;
}
export function saveRule(input: { name: string; trigger: string; on: boolean }, id?: number) { const r = z.object({ name: z.string().trim().min(2).max(80), trigger: z.string().trim().min(2).max(40), on: z.boolean() }).parse(input); set({ rules: id === undefined ? [...state.rules, { id: Math.max(0, ...state.rules.map(x => x.id)) + 1, ...r }] : state.rules.map(x => (x.id === id ? { id, ...r } : x)) }); }
export function deleteRule(id: number) { set({ rules: state.rules.filter(r => r.id !== id) }); }
export function saveAutomation(input: AutomationSettings) { set({ settings: settingsSchema.parse(input) }); }
export function tasksFor(tasks: Task[], owner: string) { return tasks.filter(t => t.owner === owner); }
