import { useSyncExternalStore } from "react";
import { z } from "zod";

export const STATUSES = ["Open", "In Progress", "Resolved", "Closed"] as const;
export const PRIORITIES = ["High", "Medium", "Low"] as const;
export const ADMINS = ["Unassigned", "Owner", "Support Admin 1", "Support Admin 2"] as const;
export type Status = (typeof STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type Msg = { from: "user" | "admin" | "auto"; text: string; at: number };
export type Ticket = { id: number; user: string; userId: string; plan: string; subject: string; priority: Priority; status: Status; assignee: string; createdAt: number; firstResponseAt?: number; messages: Msg[] };
export type Faq = { id: number; q: string; a: string; active: boolean };
export type Canned = { id: number; title: string; text: string };

const handle = z.string().regex(/^@[A-Za-z0-9_]{5,32}$/, "Use a valid @username");
export const settingsSchema = z.object({
  enabled: z.boolean(), allowTickets: z.boolean(), autoReplyOn: z.boolean(), showFaq: z.boolean(),
  supportUsername: handle, supportMessage: z.string().trim().min(1).max(500),
  autoReply: z.string().trim().min(1).max(1000), helpTitle: z.string().trim().min(1).max(100), helpBody: z.string().trim().min(1).max(3000),
});
export type SupportSettings = z.infer<typeof settingsSchema>;
export const faqSchema = z.object({ q: z.string().trim().min(3).max(200), a: z.string().trim().min(3).max(2000), active: z.boolean() });
export const cannedSchema = z.object({ title: z.string().trim().min(1).max(60), text: z.string().trim().min(1).max(1000) });
const textSchema = z.string().trim().min(1, "Message cannot be empty").max(2000);
const newTicketSchema = z.object({ user: handle, userId: z.string().regex(/^\d{5,15}$/), plan: z.string().min(1).max(30), subject: z.string().trim().min(3).max(120), message: z.string().trim().min(5, "Describe your issue in detail").max(2000), priority: z.enum(PRIORITIES) });

export const MINI_APP_USER = { user: "@chetanmehar", userId: "761245001", plan: "Pro" };
const BASE = Date.UTC(2026, 11, 1, 10, 0);
const m = (n: number) => BASE + n * 60000;
const seed = (): Ticket[] => [
  { id: 24860, user: "@user_1245", userId: "761245890", plan: "Pro", subject: "Payment not added", priority: "High", status: "Open", assignee: "Unassigned", createdAt: m(0), firstResponseAt: m(4), messages: [{ from: "user", text: "Sir, maine payment kar diya hai lekin plan abhi tak activate nahi hua hai. Kripya check karein.", at: m(0) }, { from: "admin", text: "Hi! Aapka payment verify kar liya gaya hai. Ab aapka Pro Plan activate kar diya gaya hai. ✅", at: m(4) }, { from: "user", text: "Thank you! Ab kaam kar raha hai. 🙏", at: m(6) }] },
  { id: 24859, user: "@rahul_tech", userId: "761245102", plan: "Basic", subject: "Plan not activated", priority: "High", status: "Open", assignee: "Unassigned", createdAt: m(-3), messages: [{ from: "user", text: "Basic plan liya tha, activate nahi hua.", at: m(-3) }] },
  { id: 24858, user: "@game_king", userId: "761245310", plan: "Free", subject: "Forward not working", priority: "Medium", status: "Open", assignee: "Support Admin 1", createdAt: m(-6), firstResponseAt: m(-3), messages: [{ from: "user", text: "Forward start nahi ho raha.", at: m(-6) }, { from: "admin", text: "Kripya Forward Settings mein delay check karein.", at: m(-3) }] },
  { id: 24857, user: "@prince_007", userId: "761245411", plan: "Ultra", subject: "Add more accounts", priority: "Medium", status: "In Progress", assignee: "Owner", createdAt: m(-10), firstResponseAt: m(-8), messages: [{ from: "user", text: "Mujhe aur accounts add karne hain.", at: m(-10) }, { from: "admin", text: "Hum check kar rahe hain.", at: m(-8) }] },
  { id: 24856, user: "@user_9981", userId: "761245512", plan: "Pro", subject: "Refund request", priority: "High", status: "Open", assignee: "Unassigned", createdAt: m(-13), messages: [{ from: "user", text: "Refund chahiye.", at: m(-13) }] },
  { id: 24855, user: "@amit_verma", userId: "761245613", plan: "Basic", subject: "Plan expiry issue", priority: "Low", status: "Resolved", assignee: "Support Admin 2", createdAt: m(-16), firstResponseAt: m(-14), messages: [{ from: "user", text: "Plan jaldi expire ho gaya.", at: m(-16) }, { from: "admin", text: "Expiry date theek kar di gayi hai.", at: m(-14) }] },
  { id: 24854, user: "@vip_user01", userId: "761245714", plan: "Pro", subject: "Group not adding", priority: "Medium", status: "In Progress", assignee: "Support Admin 1", createdAt: m(-20), firstResponseAt: m(-17), messages: [{ from: "user", text: "Group add nahi ho raha.", at: m(-20) }, { from: "admin", text: "Group link bhejiye.", at: m(-17) }] },
  { id: 24853, user: "@sk_official", userId: "761245815", plan: "Free", subject: "Need help (How to use)", priority: "Low", status: "Closed", assignee: "Owner", createdAt: m(-23), firstResponseAt: m(-21), messages: [{ from: "user", text: "App kaise use karein?", at: m(-23) }, { from: "admin", text: "Help Center ki guide dekhiye.", at: m(-21) }] },
];
const seedFaqs = (): Faq[] => [
  { id: 1, q: "Yonic Forward Pro क्या है?", a: "Telegram groups में messages forward करने वाला Mini App है।", active: true },
  { id: 2, q: "Account कैसे जोड़ें?", a: "Menu से Multi Accounts खोलें और Add Account दबाएँ।", active: true },
  { id: 3, q: "Plan कैसे खरीदें?", a: "Plans & Subscription खोलें और plan चुनें।", active: true },
  { id: 4, q: "Forward काम नहीं कर रहा, क्या करें?", a: "Forward Settings में speed और delay जाँचें, फिर Support Ticket बनाएँ।", active: true },
];
export const defaultSupportSettings: SupportSettings = { enabled: true, allowTickets: true, autoReplyOn: true, showFaq: true, supportUsername: "@AdsFarming_bot", supportMessage: "Facing any issue? Our support team is ready to assist you with setup, payments, forwarding, or any other query.", autoReply: "👋 Hello!\nआपका Support Ticket प्राप्त हो गया है।\nहम जल्द ही आपकी समस्या का समाधान करेंगे।\nकृपया कुछ समय प्रतीक्षा करें। 🙏", helpTitle: "We're Here to Help You!", helpBody: "Read the FAQ below or create a support ticket. Our team replies as soon as possible." };
const seedCanned = (): Canned[] => [
  { id: 1, title: "Payment verified", text: "Hi! Aapka payment verify kar liya gaya hai. Plan activate kar diya gaya hai. ✅" },
  { id: 2, title: "Checking", text: "Hum aapki problem check kar rahe hain, thoda samay dijiye." },
  { id: 3, title: "Need details", text: "Kripya screenshot aur apna User ID bhejiye." },
];

type State = { tickets: Ticket[]; faqs: Faq[]; settings: SupportSettings; canned: Canned[] };
let state: State = { tickets: seed(), faqs: seedFaqs(), settings: defaultSupportSettings, canned: seedCanned() };
const initial = state;
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => { state = { ...state, ...next }; listeners.forEach(f => f()); };
const subscribe = (f: () => void) => { listeners.add(f); return () => listeners.delete(f); };
export function useSupport() { return useSyncExternalStore(subscribe, () => state, () => initial); }
export function getSupport() { return state; }
export function resetSupportStore() { state = { tickets: seed(), faqs: seedFaqs(), settings: defaultSupportSettings, canned: seedCanned() }; listeners.forEach(f => f()); }
const update = (id: number, fn: (t: Ticket) => Ticket) => { if (!state.tickets.some(t => t.id === id)) throw new Error("Ticket not found"); set({ tickets: state.tickets.map(t => (t.id === id ? fn(t) : t)) }); };

export function createTicket(input: z.input<typeof newTicketSchema>, now: number) {
  const s = state.settings;
  if (!s.enabled) throw new Error("Support is currently turned off");
  if (!s.allowTickets) throw new Error("Ticket creation is turned off");
  const d = newTicketSchema.parse(input);
  const id = Math.max(0, ...state.tickets.map(t => t.id)) + 1;
  const messages: Msg[] = [{ from: "user", text: d.message, at: now }];
  if (s.autoReplyOn) messages.push({ from: "auto", text: s.autoReply, at: now });
  set({ tickets: [{ id, user: d.user, userId: d.userId, plan: d.plan, subject: d.subject, priority: d.priority, status: "Open", assignee: "Unassigned", createdAt: now, messages }, ...state.tickets] });
  return id;
}
/** Admin reply; the first admin reply (not auto reply) sets response time and moves Open → In Progress. */
export function replyTicket(id: number, text: string, now: number) {
  const body = textSchema.parse(text);
  update(id, t => { if (t.status === "Closed") throw new Error("Reopen the ticket before replying"); return { ...t, firstResponseAt: t.firstResponseAt ?? now, status: t.status === "Open" ? "In Progress" : t.status, messages: [...t.messages, { from: "admin", text: body, at: now }] }; });
}
export function userReply(id: number, user: string, text: string, now: number) {
  const body = textSchema.parse(text);
  update(id, t => { if (t.user !== user) throw new Error("Not your ticket"); if (t.status === "Closed") throw new Error("This ticket is closed"); return { ...t, status: t.status === "Resolved" ? "Open" : t.status, messages: [...t.messages, { from: "user", text: body, at: now }] }; });
}
export function setStatus(ids: number[], status: Status) { const set2 = new Set(ids); set({ tickets: state.tickets.map(t => (set2.has(t.id) ? { ...t, status } : t)) }); }
export function setPriority(ids: number[], priority: Priority) { const s2 = new Set(ids); set({ tickets: state.tickets.map(t => (s2.has(t.id) ? { ...t, priority } : t)) }); }
export function assignTicket(ids: number[], admin: string) { if (!(ADMINS as readonly string[]).includes(admin)) throw new Error("Unknown admin"); const s2 = new Set(ids); set({ tickets: state.tickets.map(t => (s2.has(t.id) ? { ...t, assignee: admin } : t)) }); }
export function deleteTickets(ids: number[]) { const s2 = new Set(ids); set({ tickets: state.tickets.filter(t => !s2.has(t.id)) }); }
export function saveFaq(input: z.input<typeof faqSchema>, id?: number) { const f = faqSchema.parse(input); if (id === undefined) { set({ faqs: [...state.faqs, { id: Math.max(0, ...state.faqs.map(x => x.id)) + 1, ...f }] }); } else { set({ faqs: state.faqs.map(x => (x.id === id ? { id, ...f } : x)) }); } }
export function deleteFaq(id: number) { set({ faqs: state.faqs.filter(f => f.id !== id) }); }
export function saveSupportSettings(input: SupportSettings) { set({ settings: settingsSchema.parse(input) }); }
export function addCanned(input: z.input<typeof cannedSchema>) { const c = cannedSchema.parse(input); set({ canned: [...state.canned, { id: Math.max(0, ...state.canned.map(x => x.id)) + 1, ...c }] }); }
export function deleteCanned(id: number) { set({ canned: state.canned.filter(c => c.id !== id) }); }
export function visibleFaqs(s: State) { return s.settings.showFaq ? s.faqs.filter(f => f.active) : []; }
/** Average minutes from ticket creation to first human reply; null when nothing answered. */
export function avgResponseMinutes(tickets: Ticket[]) { const r = tickets.filter(t => t.firstResponseAt !== undefined).map(t => ((t.firstResponseAt ?? 0) - t.createdAt) / 60000); return r.length ? Math.round(r.reduce((a, b) => a + b, 0) / r.length) : null; }
export const fmt = (ms: number) => new Date(ms).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
