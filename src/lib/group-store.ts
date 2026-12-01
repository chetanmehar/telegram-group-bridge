import { useSyncExternalStore } from "react";
import { z } from "zod";
import Papa from "papaparse";
import { getAppSettings, canCreateGroup } from "./app-settings-store";
import { getPlans } from "./plan-store";
import { SAMPLE_GROUPS, type Group } from "./groups";

export const managedGroupSchema = z.object({
  id: z.string().trim().regex(/^(?:-?\d{1,24}|@[a-zA-Z0-9_]{3,32})$/, "Use a Telegram ID or @username"),
  name: z.string().trim().min(1).max(100),
  username: z.string().trim().max(200).refine(v => !v || /^@[a-zA-Z0-9_]{3,32}$/.test(v) || /^https:\/\/t\.me\/[a-zA-Z0-9_+/-]+$/.test(v), "Use @username or a t.me link"),
  members: z.number().int().min(0).max(1000000000),
  type: z.enum(["Group", "Channel"]), active: z.boolean(), forwarding: z.boolean(),
  source: z.boolean(), autoJoin: z.boolean(), forceJoin: z.boolean(),
  priority: z.number().int().min(1).max(1000), delay: z.number().int().min(0).max(86400),
});
export type ManagedGroup = z.infer<typeof managedGroupSchema>;
const initial: ManagedGroup[] = SAMPLE_GROUPS.slice(0, 12).map((g, i) => ({ ...g,
  type: i % 2 === 0 ? "Group" : "Channel", username: `@YonicDemo${i + 1}`,
  forwarding: true, source: i < 9, autoJoin: false, forceJoin: false, priority: i + 1, delay: i % 4 * 5,
}));
let groups = initial;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const emit = () => listeners.forEach(fn => fn());
export function useManagedGroups() { return useSyncExternalStore(subscribe, () => groups, () => initial); }
export function getManagedGroups() { return groups; }
export function forwardingGroups(list: ManagedGroup[]) { return list.filter(g => g.active && g.forwarding).sort((a, b) => a.priority - b.priority); }
export function saveManagedGroup(input: ManagedGroup, originalId?: string) {
  const next = managedGroupSchema.parse(input);
  if (groups.some(g => g.id === next.id && g.id !== originalId)) throw new Error("This Telegram ID already exists");
  if (originalId && !groups.some(g => g.id === originalId)) throw new Error("Group no longer exists");
  groups = originalId ? groups.map(g => g.id === originalId ? next : g) : [...groups, next]; emit();
}
export function patchManagedGroups(ids: string[], patch: Partial<ManagedGroup>) {
  const next = groups.map(g => ids.includes(g.id) ? managedGroupSchema.parse({ ...g, ...patch, id: g.id }) : g);
  groups = next; emit();
}
export function deleteManagedGroups(ids: string[]) { groups = groups.filter(g => !ids.includes(g.id)); emit(); }
export function resetGroupStore() { groups = initial; emit(); }
export function updateMiniGroups(next: Group[]) {
  const visible = forwardingGroups(groups); const visibleIds = new Set(visible.map(g => g.id));
  const settings = getAppSettings();
  const added = next.filter(g => !groups.some(old => old.id === g.id));
  const planCap = getPlans().find(p => p.id === "pro")?.groups ?? settings.maxGroups;
  if (added.length && (!canCreateGroup(settings, groups.length) || groups.length + added.length > Math.min(settings.maxGroups, planCap))) throw new Error("Owner settings block new groups or the group limit is reached");
  const parsed = next.map(g => {
    const old = groups.find(x => x.id === g.id);
    if (old && !visibleIds.has(g.id)) throw new Error("Owner disabled this group");
    return managedGroupSchema.parse({ type: "Group", username: "", source: false, autoJoin: false, forceJoin: false, priority: 100, delay: 0, forwarding: true, ...old, ...g });
  });
  if (new Set(parsed.map(g => g.id)).size !== parsed.length) throw new Error("Duplicate group ID");
  groups = [...groups.filter(g => !visibleIds.has(g.id)), ...parsed]; emit();
}
export function groupCsv(list: ManagedGroup[]) { return Papa.unparse(list, { escapeFormulae: true }); }
export function importManagedGroups(text: string) {
  const result = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: "greedy" });
  if (result.errors.length || !result.data.length) throw new Error("Invalid or empty CSV");
  const bool = (v: string | undefined) => { if (v !== "true" && v !== "false") throw new Error("CSV booleans must be true or false"); return v === "true"; };
  const parsed = result.data.map(r => managedGroupSchema.parse({ ...r,
    id: r['id']?.replace(/^'(?=[-+@=])/, ""), username: r['username']?.replace(/^'(?=[-+@=])/, ""),
    members: Number(r['members']), priority: Number(r['priority']), delay: Number(r['delay']),
    active: bool(r['active']), forwarding: bool(r['forwarding']), source: bool(r['source']), autoJoin: bool(r['autoJoin']), forceJoin: bool(r['forceJoin']),
  }));
  if (new Set(parsed.map(g => g.id)).size !== parsed.length) throw new Error("Duplicate IDs in CSV");
  // Import is add-only: it never silently enables an existing disabled group.
  if (parsed.some(g => groups.some(x => x.id === g.id))) throw new Error("CSV contains existing IDs; edit those groups instead");
  groups = [...groups, ...parsed]; emit(); return parsed.length;
}