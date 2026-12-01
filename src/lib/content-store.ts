import { useSyncExternalStore } from "react";
import { z } from "zod";

export const contentKinds = ["Message Templates", "Button Templates", "App Text & Labels", "Banners & Media", "Static Pages"] as const;
export const contentSlots = ["Library", "Welcome", "Payment Success", "Payment Pending", "Plan Purchase", "Referral", "Forwarding", "App Subtitle", "Compose Label", "Forward Button"] as const;
export const variableValues = { user_name: "Chetan", username: "@chetanmehar", plan_name: "Pro", amount: "₹499", app_name: "Yonic Forward Pro", referral_code: "CHETAN123", support_link: "https://t.me/AdsFarming_bot" };
export type Variable = keyof typeof variableValues;
export function renderVariables(text: string, values: Partial<Record<Variable, string>> = {}) {
  return text.replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (match: string, key: string) => {
    if (!(key in variableValues)) return match;
    const variable = key as Variable;
    return values[variable] ?? variableValues[variable];
  });
}
const httpsUrl = z.string().max(2048).url().refine(value => {
  const url = new URL(value);
  return url.protocol === "https:" && !url.username && !url.password;
}, "Button links must use HTTPS without embedded credentials");
export const contentButtonSchema = z.object({ text: z.string().trim().min(1, "Button label is required").max(64), url: httpsUrl });
export const contentMediaSchema = z.object({ name: z.string().min(1).max(255), size: z.number().int().positive().max(5 * 1024 * 1024), mime: z.enum(["image/jpeg", "image/png", "image/webp"]), url: z.string().startsWith("blob:"), alt: z.string().trim().min(1, "Image description is required").max(200) });
export const contentSchema = z.object({
  id: z.string().min(1).max(100), name: z.string().trim().min(1, "Name is required").max(100),
  kind: z.enum(contentKinds), slot: z.enum(contentSlots), text: z.string().max(4096),
  buttons: z.array(contentButtonSchema).max(8), media: contentMediaSchema.nullable(), active: z.boolean(),
}).superRefine((data, ctx) => {
  if (["Message Templates", "App Text & Labels", "Static Pages"].includes(data.kind) && !data.text.trim()) ctx.addIssue({ code: "custom", path: ["text"], message: "Content text is required" });
  if (data.kind === "Button Templates" && !data.buttons.length) ctx.addIssue({ code: "custom", path: ["buttons"], message: "Add at least one inline button" });
  if (data.kind === "Banners & Media" && !data.media) ctx.addIssue({ code: "custom", path: ["media"], message: "Choose an image" });
  if (data.kind === "App Text & Labels" && (data.text.length > 80 || data.buttons.length || data.media)) ctx.addIssue({ code: "custom", message: "Labels must be under 80 characters, without buttons or media" });
  for (const token of data.text.matchAll(/\{\{(.*?)\}\}/g)) {
    if (!((token[1]?.trim() ?? "") in variableValues)) ctx.addIssue({ code: "custom", message: `Unknown variable: ${token[0]}` });
  }
  const allowed: Record<typeof contentSlots[number], typeof contentKinds[number][]> = {
    Library: [...contentKinds], Welcome: ["Message Templates"], "Payment Success": ["Message Templates"], "Payment Pending": ["Message Templates"], "Plan Purchase": ["Message Templates"], Referral: ["Message Templates"], Forwarding: ["Message Templates"], "App Subtitle": ["App Text & Labels"], "Compose Label": ["App Text & Labels"], "Forward Button": ["App Text & Labels"],
  };
  if (!allowed[data.slot].includes(data.kind)) ctx.addIssue({ code: "custom", message: "Choose a placement matching this content type" });
});
export type ContentItem = z.infer<typeof contentSchema>;
export type ContentRecord = { draft: ContentItem; published: ContentItem | null; updatedAt: string };
export function blankContent(kind: ContentItem["kind"] = "Message Templates"): ContentItem { return { id: "", name: "", kind, slot: "Library", text: "", buttons: [], media: null, active: true }; }
const seed = (id: string, name: string, slot: ContentItem["slot"], text: string, kind: ContentItem["kind"] = "Message Templates", buttons: ContentItem["buttons"] = []): ContentRecord => {
  const item: ContentItem = { id, name, slot, text, kind, buttons, media: null, active: true };
  return { draft: item, published: item, updatedAt: "01 Dec 2026 · Sample" };
};
const initial = [
  seed("welcome", "Start / Welcome Message", "Welcome", "👋 Welcome, {{user_name}}!\nYonic Forward Pro\nChoose a plan and get started.", "Message Templates", [{ text: "Open Bot", url: "https://t.me/AdsFarming_bot" }]),
  seed("plan", "Plan Purchase Message", "Plan Purchase", "Your {{plan_name}} plan purchase request is ready for review."),
  seed("success", "Payment Success Message", "Payment Success", "Payment of {{amount}} approved for {{user_name}}."),
  seed("pending", "Payment Pending Message", "Payment Pending", "Your payment of {{amount}} is awaiting approval."),
  seed("referral", "Referral Invite Message", "Referral", "Invite your friends to {{app_name}}. Your referral code: {{referral_code}}."),
  seed("forward", "Forwarding Message", "Forwarding", "Hello from {{app_name}}!"),
  seed("limit", "Daily Limit Reached", "Library", "Your {{plan_name}} daily limit has been reached."),
  seed("maintenance", "Maintenance Message", "Library", "Scheduled maintenance. Please check back later."),
  seed("buttons", "Bot & Support Buttons", "Library", "", "Button Templates", [{ text: "Telegram Bot", url: "https://t.me/AdsFarming_bot" }]),
  seed("subtitle", "App Subtitle", "App Subtitle", "Telegram Mass Forward System", "App Text & Labels"),
  seed("compose", "Composer Heading", "Compose Label", "Compose Message", "App Text & Labels"),
  seed("forward-label", "Forward Action Label", "Forward Button", "Start Mass Forward", "App Text & Labels"),
  seed("about", "About", "Library", "Yonic Forward Pro · Telegram Mini App\nForwarding, payments and account services are not connected in this preview.", "Static Pages"),
  seed("terms", "Terms", "Library", "Only use groups and bot contacts with permission. Telegram limits and FloodWait must be respected.", "Static Pages"),
];
let records: ContentRecord[] = initial;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(listener => listener());
const subscribe = (listener: () => void) => { listeners.add(listener); return () => listeners.delete(listener); };
export function useContent() { return useSyncExternalStore(subscribe, () => records, () => initial); }
export function getContent() { return records; }
export function publishedContent(list: ContentRecord[]) { return list.flatMap(r => r.published?.active ? [r.published] : []); }
export function contentAt(list: ContentRecord[], slot: ContentItem["slot"]) { return publishedContent(list).find(item => item.slot === slot); }
export function saveContent(input: ContentItem, publish = false) {
  const item = contentSchema.parse(input);
  if (records.some(r => r.draft.id !== item.id && r.draft.name.toLowerCase() === item.name.toLowerCase())) throw new Error("A template with this name already exists");
  if (item.slot !== "Library" && records.some(r => r.draft.id !== item.id && (r.draft.slot === item.slot || r.published?.slot === item.slot))) throw new Error("This placement already has a template; edit that template instead");
  const old = records.find(r => r.draft.id === item.id);
  const record: ContentRecord = { draft: item, published: publish ? structuredClone(item) : old?.published ?? null, updatedAt: new Date().toISOString() };
  records = old ? records.map(r => r.draft.id === item.id ? record : r) : [...records, record]; emit(); return record;
}
export function deleteContent(ids: string[]) { records = records.filter(r => !ids.includes(r.draft.id)); emit(); }
export function resetContentStore() { records = initial; emit(); }