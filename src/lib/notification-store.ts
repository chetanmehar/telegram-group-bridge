import { useSyncExternalStore } from "react";
import { z } from "zod";
import { demoUsers, isInactive, type DemoUser } from "./admin-demo";
import { broadcastDraftSchema, broadcastRecipients, eligibleRecipient } from "./broadcast-demo";
import { demoNotifications, type NotificationItem } from "./notifications-demo";

export const previewUserId = "7345892010";
export const notificationAudiences = ["All Users", "Selected Users", "Free", "Basic", "Pro", "Premium", "Active Users", "Inactive Users"] as const;
export const notificationTypes = ["Text", "Photo", "Video", "File"] as const;
export const alertEvents = ["Welcome", "Payment Success", "Payment Pending", "Payment Failed", "Plan Purchase", "Plan Expiry Reminder", "Plan Expired", "Referral Reward", "Forward Started"] as const;
export const templateSchema = z.object({
  id: z.string(), name: z.string().trim().min(1, "Enter a template name").max(100),
  event: z.enum(alertEvents), title: z.string().trim().min(1, "Enter a title").max(100),
  message: z.string().trim().min(1, "Enter a message").max(4096), active: z.boolean(),
});
export type NotificationTemplate = z.infer<typeof templateSchema>;
export const notificationDraftSchema = z.object({
  title: z.string().trim().min(1, "Enter a notification title").max(100),
  message: z.string().trim().max(4096), audience: z.enum(notificationAudiences),
  selectedIds: z.array(z.string().regex(/^\d{1,20}$/)).max(10000), type: z.enum(notificationTypes),
  attachment: broadcastDraftSchema.shape.attachment, channel: z.enum(["In-App", "Push", "Both"]),
  silent: z.boolean(), pinned: z.boolean(), scheduled: z.boolean(), scheduleAt: z.string().max(40),
});
export type NotificationDraft = z.infer<typeof notificationDraftSchema>;
export type NotificationRecord = NotificationDraft & {
  id: number; status: "Preview" | "Queued" | "Scheduled" | "Cancelled";
  recipientIds: string[]; pushRecipientIds: string[]; createdAt: string;
};
export const notificationSettingsSchema = z.object({ inApp: z.boolean(), push: z.boolean(), adminSound: z.boolean(), autoAlerts: z.boolean(), expiryDays: z.number().int().min(1).max(30), events: z.record(z.enum(alertEvents), z.boolean()) });
export type NotificationSettings = z.infer<typeof notificationSettingsSchema>;
export function blankNotification(): NotificationDraft { return { title: "", message: "", audience: "All Users", selectedIds: [], type: "Text", attachment: null, channel: "In-App", silent: false, pinned: false, scheduled: false, scheduleAt: "" }; }
const templates: NotificationTemplate[] = [
  { id: "welcome", name: "Welcome Message", event: "Welcome", title: "Welcome to Yonic Forward Pro", message: "Welcome! Your Mini App notification center is ready.", active: true },
  { id: "success", name: "Payment Success", event: "Payment Success", title: "Payment Success Alert", message: "Your payment has been approved. Sample template only — no payment processed.", active: true },
  { id: "pending", name: "Payment Pending", event: "Payment Pending", title: "Payment Pending Alert", message: "Your payment request is awaiting owner review.", active: true },
  { id: "plan", name: "Plan Purchase", event: "Plan Purchase", title: "Discover Your Plan Benefits", message: "Compare Free, Basic, Pro and Ultra plans. This preview does not change your subscription.", active: true },
  { id: "expiry", name: "Plan Expiry Reminder", event: "Plan Expiry Reminder", title: "Plan Expiry Reminder", message: "Your plan is approaching its expiry. Visit Plans to review renewal options.", active: true },
  { id: "referral", name: "Referral Reward", event: "Referral Reward", title: "Referral Reward Notification", message: "A referral reward is ready for review. Sample only — no wallet credit.", active: true },
  { id: "forward", name: "Forward Started", event: "Forward Started", title: "Forwarding Notification", message: "Your forwarding task status will appear here once sending is connected.", active: true },
];
const initialSettings: NotificationSettings = { inApp: true, push: true, adminSound: false, autoAlerts: true, expiryDays: 1, events: { Welcome: true, "Payment Success": true, "Payment Pending": true, "Payment Failed": false, "Plan Purchase": true, "Plan Expiry Reminder": true, "Plan Expired": true, "Referral Reward": true, "Forward Started": true } };
const initial = { templates, records: [] as NotificationRecord[], readIds: demoNotifications.filter(n => n.read).map(n => n.id), settings: initialSettings };
let state = initial;
const listeners = new Set<() => void>();
const emit = (next: typeof initial) => { state = next; listeners.forEach(fn => fn()); };
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export function useNotificationStore() { return useSyncExternalStore(subscribe, () => state, () => initial); }
export function getNotificationStore() { return state; }
export function resetNotificationStore() { emit(initial); }
export function notificationRecipients(draft: Pick<NotificationDraft, "audience" | "selectedIds">, users: DemoUser[], today: string) {
  return users.filter(u => !u.banned).filter(u => draft.audience === "All Users" || (draft.audience === "Selected Users" ? draft.selectedIds.includes(u.id) : draft.audience === "Active Users" ? !isInactive(u, today) : draft.audience === "Inactive Users" ? isInactive(u, today) : u.plan === (draft.audience === "Premium" ? "Ultra" : draft.audience)));
}
export function validateNotification(input: NotificationDraft, now: number) {
  const data = notificationDraftSchema.parse(input);
  if (data.type === "Text" && !data.message) throw new Error("Enter a text message");
  if (data.type !== "Text" && !data.attachment) throw new Error("Attach a media file");
  if (data.type !== "Text" && data.message.length > 1024) throw new Error("Keep media captions within 1024 characters");
  if (data.attachment && data.type === "Photo" && !/^image\/(jpeg|png|webp)$/.test(data.attachment.mime)) throw new Error("Use a JPEG, PNG or WebP photo");
  if (data.attachment && data.type === "Video" && data.attachment.mime !== "video/mp4") throw new Error("Use an MP4 video");
  if (data.type === "Text" && data.attachment) throw new Error("Text notifications cannot contain an attachment");
  if (data.scheduled && (!Number.isFinite(Date.parse(data.scheduleAt)) || Date.parse(data.scheduleAt) <= now)) throw new Error("Choose a future date and time");
  if (!data.scheduled && data.scheduleAt) throw new Error("Enable scheduling or clear the date");
  return data;
}
export function saveNotification(input: NotificationDraft) {
  const now = Date.now(); const data = validateNotification(input, now);
  if ((data.channel === "In-App" || data.channel === "Both") && !state.settings.inApp) throw new Error("In-app notifications are disabled in Settings");
  if ((data.channel === "Push" || data.channel === "Both") && !state.settings.push) throw new Error("Push notifications are disabled in Settings");
  const recipients = notificationRecipients(data, demoUsers, new Date(now).toISOString().slice(0, 10));
  if (!recipients.length) throw new Error("Select at least one eligible sample user");
  const record: NotificationRecord = { ...data, id: Math.max(1000, ...state.records.map(r => r.id)) + 1,
    status: data.scheduled ? "Scheduled" : data.channel === "Push" ? "Queued" : "Preview",
    recipientIds: recipients.map(u => u.id), pushRecipientIds: recipients.filter(u => broadcastRecipients.some(b => b.id === u.id && eligibleRecipient(b))).map(u => u.id), createdAt: new Date(now).toISOString() };
  emit({ ...state, records: [record, ...state.records] }); return record;
}
export function cancelNotification(id: number) {
  const old = state.records.find(r => r.id === id);
  if (!old || old.status === "Cancelled") throw new Error("Notification is unavailable");
  emit({ ...state, records: state.records.map(r => r.id === id ? { ...r, status: "Cancelled" } : r) });
}
export function saveNotificationTemplate(input: NotificationTemplate) {
  const data = templateSchema.parse(input);
  if (state.templates.some(t => t.id !== data.id && t.name.toLowerCase() === data.name.toLowerCase())) throw new Error("Template name already exists");
  const old = state.templates.find(t => t.id === data.id);
  const template = { ...data, id: old?.id ?? crypto.randomUUID() };
  emit({ ...state, templates: old ? state.templates.map(t => t.id === old.id ? template : t) : [...state.templates, template] });
}
export function deleteNotificationTemplate(id: string) { emit({ ...state, templates: state.templates.filter(t => t.id !== id) }); }
export function saveNotificationSettings(input: NotificationSettings) { emit({ ...state, settings: notificationSettingsSchema.parse(input) }); }
export type ManagedNotificationItem = NotificationItem & { pinned?: boolean; silent?: boolean; type?: NotificationDraft["type"]; attachment?: NotificationDraft["attachment"] };
export function miniAppNotifications(snapshot: typeof initial, userId = previewUserId): ManagedNotificationItem[] {
  if (!snapshot.settings.inApp) return [];
  const base: ManagedNotificationItem[] = demoNotifications.flatMap(n => {
    const templateId = n.id === 7 ? "welcome" : n.id === 3 ? "plan" : null;
    const template = snapshot.templates.find(t => t.id === templateId);
    if (templateId && !template?.active) return [];
    return [{ ...n, ...(template ? { title: template.title, summary: template.message, details: template.message } : {}), read: snapshot.readIds.includes(n.id) }];
  });
  const added: ManagedNotificationItem[] = snapshot.records.filter(r => r.status === "Preview" && r.channel !== "Push" && r.recipientIds.includes(userId)).map(r => ({
    id: r.id, category: "Announcements", title: r.title, summary: r.message || r.attachment?.name || "Media notification", details: r.message,
    time: "Session preview", read: snapshot.readIds.includes(r.id), pinned: r.pinned, silent: r.silent, type: r.type, attachment: r.attachment,
  }));
  const templatePreviews: ManagedNotificationItem[] = snapshot.templates.flatMap(t => {
    if (["welcome", "plan"].includes(t.id) || !t.active) return [];
    const id = -Math.abs(Array.from(t.id).reduce((hash, c) => (hash * 31 + c.charCodeAt(0)) | 0, 7));
    return [{ id, category: t.event === "Referral Reward" ? "Offers & Promotions" : t.event.startsWith("Plan") ? "Plan Updates" : "General Information", title: t.title, summary: t.message, details: t.message, time: "Template preview", read: snapshot.readIds.includes(id) }];
  });
  const combined: ManagedNotificationItem[] = [...added, ...base, ...templatePreviews];
  return combined.sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
}
export function readManagedNotification(id: number) { emit({ ...state, readIds: [...new Set([...state.readIds, id])] }); }
export function readAllManagedNotifications() { emit({ ...state, readIds: [...new Set([...state.readIds, ...miniAppNotifications(state).map(n => n.id)])] }); }
export function notificationReport(records: NotificationRecord[]) {
  return records.map(r => ({ id: r.id, title: r.title, audience: r.audience, channel: r.channel, status: r.status, recipients: r.recipientIds.length, availablePreview: r.status === "Preview" ? r.recipientIds.length : 0, delivered: 0, failed: 0, pendingPush: r.status !== "Cancelled" && r.channel !== "In-App" ? r.pushRecipientIds.length : 0, date: r.createdAt, schedule: r.scheduleAt }));
}