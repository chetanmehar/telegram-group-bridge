import { createContext, useContext, useSyncExternalStore, type CSSProperties } from "react";
import { z } from "zod";

export const presetNames = ["Purple", "Blue", "Green", "Gold", "Pink"] as const;
export type Preset = typeof presetNames[number];
const color = z.string().regex(/^#[0-9a-f]{6}$/i, "Choose a six-digit color");
const image = z.string().max(3000000).refine(v => !v || /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v), "Use a local PNG, JPEG or WebP image");
export const appearanceSchema = z.object({
  name: z.string().trim().min(1).max(60), tagline: z.string().trim().min(1).max(300),
  primary: color, secondary: color, background: color, card: color, text: color,
  logo: image, icon: image, favicon: image,
  font: z.enum(["System", "Arial", "Georgia", "Verdana", "Trebuchet MS"]), fontSize: z.number().int().min(12).max(20), radius: z.number().int().min(0).max(24),
  sidebar: z.enum(["Modern", "Compact", "Minimal"]), button: z.enum(["Gradient", "Solid", "Outline"]), cards: z.enum(["Glass", "Solid", "Outline"]),
  animated: z.boolean(), glass: z.boolean(), dark: z.boolean(), showLogo: z.boolean(), showName: z.boolean(), showAvatar: z.boolean(), showBadge: z.boolean(),
  pageWidth: z.enum(["Compact", "Comfortable", "Wide"]), components: z.object({ stats: z.boolean(), tabs: z.boolean(), links: z.boolean() }),
});
export type Appearance = z.infer<typeof appearanceSchema>;
export const defaultAppearance: Appearance = { name: "Yonic Forward Pro", tagline: "Telegram Mass Forward System", primary: "#a73be4", secondary: "#16b9e4", background: "#100b25", card: "#211439", text: "#f5f3ff", logo: "", icon: "", favicon: "", font: "System", fontSize: 14, radius: 12, sidebar: "Modern", button: "Gradient", cards: "Glass", animated: true, glass: true, dark: true, showLogo: true, showName: true, showAvatar: true, showBadge: true, pageWidth: "Compact", components: { stats: true, tabs: true, links: true } };
export const presetColors: Record<Preset, { primary: string; secondary: string; background: string; card: string }> = {
  Purple: { primary: "#a73be4", secondary: "#16b9e4", background: "#100b25", card: "#211439" },
  Blue: { primary: "#2583e9", secondary: "#21c9bd", background: "#091a25", card: "#132c3c" },
  Green: { primary: "#29b56e", secondary: "#e6bc42", background: "#0b201b", card: "#17392b" },
  Gold: { primary: "#dfb235", secondary: "#42a5cd", background: "#1a1913", card: "#302d21" },
  Pink: { primary: "#e7489b", secondary: "#42c8d6", background: "#230f20", card: "#3b2035" },
};
export function choosePreset(a: Appearance, preset: Preset): Appearance { return { ...a, ...presetColors[preset], text: "#f5f3ff", dark: true }; }
export function setDarkMode(a: Appearance, dark: boolean): Appearance { return { ...a, dark, background: dark ? defaultAppearance.background : "#f4f6fa", card: dark ? defaultAppearance.card : "#ffffff", text: dark ? defaultAppearance.text : "#18202a" }; }
export function readableInk(hex: string) { const c = [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); const [r = 0, g = 0, b = 0] = c; return .2126 * r + .7152 * g + .0722 * b > .179 ? "oklch(0.12 0 0)" : "oklch(0.99 0 0)"; }
export function themeVariables(a: Appearance): CSSProperties { const c = (v: string) => `oklch(from ${v} l c h)`; return {
  "--primary": c(a.primary), "--ring": c(a.primary), "--primary-foreground": readableInk(a.primary), "--secondary": c(a.secondary), "--secondary-foreground": readableInk(a.secondary), "--accent": c(a.card), "--accent-foreground": c(a.secondary), "--background": c(a.background), "--card": c(a.card), "--popover": c(a.card), "--foreground": c(a.text), "--card-foreground": c(a.text), "--popover-foreground": c(a.text), "--muted": c(a.card), "--muted-foreground": `color-mix(in oklab, ${c(a.text)} 75%, ${c(a.background)})`, "--input": c(a.card), "--border": `color-mix(in oklab, ${c(a.primary)} 40%, ${c(a.card)})`, "--radius": `${a.radius}px`, "--theme-font": a.font === "System" ? "system-ui, sans-serif" : `${a.font}, ${a.font === "Georgia" ? "serif" : "sans-serif"}`, "--theme-font-size": `${a.fontSize}px`, "--theme-width": a.pageWidth === "Compact" ? "28rem" : a.pageWidth === "Comfortable" ? "42rem" : "72rem",
} as CSSProperties; }
let current = defaultAppearance;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => listeners.delete(fn); };
export function getAppearance() { return current; }
export function applyAppearance(input: Appearance) { current = appearanceSchema.parse(input); listeners.forEach(fn => fn()); }
export function resetAppearanceStore() { current = defaultAppearance; listeners.forEach(fn => fn()); }
export function useSavedAppearance() { return useSyncExternalStore(subscribe, () => current, () => defaultAppearance); }
export const AppearanceContext = createContext<{ theme: Appearance; preview: boolean }>({ theme: defaultAppearance, preview: false });
export function useAppearance() { return useContext(AppearanceContext); }
export function previewUrl(a: Appearance, page = "/") { return `${page}?appearancePreview=${encodeURIComponent(JSON.stringify(appearanceSchema.parse(a)))}`; }
export function readPreview(search: string): Appearance | null { try { const raw = new URLSearchParams(search).get("appearancePreview"); return raw ? appearanceSchema.parse(JSON.parse(raw)) : null; } catch { return null; } }
export function validateImage(file: { type: string; size: number }) { if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) throw new Error("Use PNG, JPEG or WebP images"); if (file.size > 2 * 1024 * 1024) throw new Error("Image must be 2 MB or smaller"); }
