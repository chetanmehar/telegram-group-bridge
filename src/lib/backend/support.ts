// Browser-safe Support & Help Desk rules: categories, statuses, priorities, settings and input schemas.
import { z } from "zod";

export const TICKET_STATUSES = ["new", "open", "pending", "in_progress", "resolved", "closed"] as const;
export const TICKET_PRIORITIES = ["low", "normal", "high", "urgent"] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];
/** Statuses that count toward a user's open-ticket limit. */
export const ACTIVE_STATUSES: TicketStatus[] = ["new", "open", "pending", "in_progress"];

export const DEFAULT_CATEGORIES = ["General Support", "Account Problems", "Telegram Connection", "Groups & Channels", "Forwarding Problems", "Scheduler Problems", "Subscription Problems", "Payment Problems", "Referral Problems", "Technical Issues", "Bug Reports", "Feature Requests", "Other"] as const;
export const categoryKey = (name: string) => name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export type SupportSettings = {
  enabled: boolean; newTickets: boolean; maxOpenPerUser: number; allowedTypes: string[]; maxAttachmentMb: number;
  defaultPriority: TicketPriority; ticketPrefix: string; welcomeMessage: string; workingHours: string; responseMessage: string; autoCloseDays: number;
};
export const defaultSupportSettings: SupportSettings = {
  enabled: true, newTickets: true, maxOpenPerUser: 3, allowedTypes: ["image/png", "image/jpeg", "image/webp", "application/pdf", "text/plain"], maxAttachmentMb: 5,
  defaultPriority: "normal", ticketPrefix: "TKT", welcomeMessage: "", workingHours: "", responseMessage: "", autoCloseDays: 0,
};
export const supportSettingsSchema = z.object({
  enabled: z.boolean(), newTickets: z.boolean(), maxOpenPerUser: z.number().int().min(1).max(50),
  allowedTypes: z.array(z.enum(["image/png", "image/jpeg", "image/webp", "application/pdf", "text/plain"])).max(5),
  maxAttachmentMb: z.number().min(0.1).max(20), defaultPriority: z.enum(TICKET_PRIORITIES), ticketPrefix: z.string().regex(/^[A-Z]{2,6}$/, "Use 2–6 capital letters"),
  welcomeMessage: z.string().trim().max(1000), workingHours: z.string().trim().max(200), responseMessage: z.string().trim().max(1000), autoCloseDays: z.number().int().min(0).max(365),
});
export function mergeSupportSettings(stored: unknown): SupportSettings {
  const r = supportSettingsSchema.partial().safeParse(stored ?? {});
  const out: SupportSettings = { ...defaultSupportSettings };
  if (r.success) for (const [k, v] of Object.entries(r.data)) if (v !== undefined) (out as Record<string, unknown>)[k] = v;
  return out;
}

export const createTicketSchema = z.object({
  subject: z.string().trim().min(3, "Subject is too short").max(120),
  category: z.string().trim().min(1).max(60),
  message: z.string().trim().min(5, "Describe your issue in detail").max(4000),
  idempotencyKey: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/, "Invalid request key"),
});
export type CreateTicketInput = z.infer<typeof createTicketSchema>;

export const formatTicketId = (prefix: string, n: number) => `${prefix}-${String(n).padStart(6, "0")}`;
export const ticketIdPattern = /^[A-Z]{2,6}-\d{6,}$/;
