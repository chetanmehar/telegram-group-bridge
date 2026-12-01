import { useSyncExternalStore } from "react";
import { z } from "zod";

export const featureLabels = { groups: "Groups Manager", accounts: "Multi Accounts", scheduler: "Scheduler", forwarding: "Forwarding", analytics: "Analytics & Reports", wallet: "Wallet & Payments", referrals: "Referral & Rewards", notifications: "Notifications Center", support: "Support / Help", plans: "Plans & Subscription", templates: "Message Templates", media: "Media Forwarding" };
export type FeatureKey = keyof typeof featureLabels;
export const routeFeatures: Record<string, FeatureKey> = { "/groups": "groups", "/accounts": "accounts", "/schedule": "scheduler", "/settings": "forwarding", "/analytics": "analytics", "/wallet": "wallet", "/referrals": "referrals", "/notifications": "notifications", "/support": "support", "/plans": "plans" };
const link = z.string().max(2048).refine(value => { if (!value) return true; try { const u = new URL(value); return u.protocol === "https:" && !u.username && !u.password; } catch { return false; } }, "Use a valid HTTPS link without credentials");
export const settingsSchema = z.object({
  name: z.string().trim().min(1).max(60), description: z.string().trim().min(1).max(300),
  botUsername: z.string().regex(/^@[A-Za-z0-9_]{5,32}$/, "Use a valid @bot_username"), supportLink: link, channelLink: link, groupLink: link,
  language: z.enum(["en", "hi"]), defaultPlan: z.string().min(1).max(100), timezone: z.string().max(100).refine(value => { try { new Intl.DateTimeFormat("en", { timeZone: value }); return true; } catch { return false; } }, "Choose a valid timezone"),
  features: z.object({ groups: z.boolean(), accounts: z.boolean(), scheduler: z.boolean(), forwarding: z.boolean(), analytics: z.boolean(), wallet: z.boolean(), referrals: z.boolean(), notifications: z.boolean(), support: z.boolean(), plans: z.boolean(), templates: z.boolean(), media: z.boolean() }),
  registration: z.boolean(), accountCreation: z.boolean(), groupCreation: z.boolean(),
  maxAccounts: z.number().int().min(0).max(1000000), maxGroups: z.number().int().min(0).max(100000000), dailyForwards: z.number().int().min(0).max(100000000), delaySeconds: z.number().min(1).max(86400),
  forceJoin: z.boolean(), forceChannel: link, forceGroup: link,
  maintenance: z.boolean(), maintenanceMessage: z.string().trim().min(1).max(1000), systemNotifications: z.boolean(),
}).superRefine((s, ctx) => { if (s.forceJoin && !s.forceChannel && !s.forceGroup) ctx.addIssue({ code: "custom", message: "Force Join needs a channel or group HTTPS link" }); });
export type AppSettings = z.infer<typeof settingsSchema>;
export const defaultSettings: AppSettings = { name: "Yonic Forward Pro", description: "Telegram Mass Forward System", botUsername: "@AdsFarming_bot", supportLink: "https://t.me/AdsFarming_bot", channelLink: "", groupLink: "", language: "en", defaultPlan: "free", timezone: "Asia/Kolkata", features: { groups: true, accounts: true, scheduler: true, forwarding: true, analytics: true, wallet: true, referrals: true, notifications: true, support: true, plans: true, templates: true, media: true }, registration: true, accountCreation: true, groupCreation: true, maxAccounts: 50, maxGroups: 12840, dailyForwards: 1000, delaySeconds: 5, forceJoin: false, forceChannel: "", forceGroup: "", maintenance: false, maintenanceMessage: "We are currently updating the app. Please try again later.", systemNotifications: true };
let settings = defaultSettings;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => listeners.delete(fn); };
export function useAppSettings() { return useSyncExternalStore(subscribe, () => settings, () => defaultSettings); }
export function getAppSettings() { return settings; }
export function saveAppSettings(input: AppSettings, activePlanIds: string[]) { const next = settingsSchema.parse(input); if (!activePlanIds.includes(next.defaultPlan)) throw new Error("Default plan must be an active plan"); settings = next; listeners.forEach(fn => fn()); }
export function resetAppSettingsStore() { settings = defaultSettings; listeners.forEach(fn => fn()); }
export function isAdminPath(path: string) { return path === "/users" || path === "/admin" || path.startsWith("/admin/"); }
export function blockedReason(path: string, s: AppSettings): "maintenance" | "feature" | null { if (isAdminPath(path)) return null; if (s.maintenance) return "maintenance"; if (path === "/notifications" && !s.systemNotifications) return "feature"; const feature = routeFeatures[path]; return feature && !s.features[feature] ? "feature" : null; }
export function effectiveLimits(s: AppSettings, plan: { accounts: number; groups: number; daily: number }) { return { accounts: Math.min(s.maxAccounts, plan.accounts), groups: Math.min(s.maxGroups, plan.groups), daily: Math.min(s.dailyForwards, plan.daily) }; }
export function canCreateAccount(s: AppSettings, count: number) { return s.features.accounts && s.accountCreation && count < s.maxAccounts && !s.maintenance; }
export function canCreateGroup(s: AppSettings, count: number) { return s.features.groups && s.groupCreation && count < s.maxGroups && !s.maintenance; }
export function safeForwardDelay(s: AppSettings, apiIntervalMs: number, floodWaitUntilMs: number, nowMs: number) { return Math.max(s.delaySeconds * 1000, apiIntervalMs, floodWaitUntilMs - nowMs, 0); }