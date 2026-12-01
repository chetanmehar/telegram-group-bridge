import { z } from "zod";
import { getAppSettings, saveAppSettings, settingsSchema as appSchema } from "./app-settings-store";
import { getPlans } from "./plan-store";
import { getScheduler, setTaskStatus } from "./scheduler-store";

/** IPv4 address or IPv4 CIDR (e.g. 203.0.113.0/24). */
export const ipSchema = z.string().trim().regex(/^((25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(25[0-5]|2[0-4]\d|1?\d?\d)(\/(3[0-2]|[12]?\d))?$/, "Enter a valid IPv4 address or CIDR");
export function addIp(list: string[], ip: string) { const v = ipSchema.parse(ip); if (list.includes(v)) throw new Error("IP already in whitelist"); if (list.length >= 50) throw new Error("Whitelist is full (50)"); return [...list, v]; }
const activePlanIds = () => getPlans().filter(p => p.active).map(p => p.id);
export function setMiniAppMaintenance(on: boolean) { saveAppSettings({ ...getAppSettings(), maintenance: on }, activePlanIds()); }
/** Emergency lockdown: Mini App goes into maintenance and every active scheduled task is paused. Returns paused count. */
export function emergencyLockdown() {
  setMiniAppMaintenance(true);
  const ids = getScheduler().tasks.filter(t => t.status === "Active").map(t => t.id);
  if (ids.length) setTaskStatus(ids, "Paused");
  return ids.length;
}
export function buildBackup() { return JSON.stringify({ version: 1, appSettings: getAppSettings() }, null, 2); }
export function restoreBackup(text: string) {
  let raw: unknown; try { raw = JSON.parse(text); } catch { throw new Error("Backup file is not valid JSON"); }
  const parsed = z.object({ version: z.literal(1), appSettings: appSchema }).safeParse(raw);
  if (!parsed.success) throw new Error("Backup file is invalid or from another app");
  saveAppSettings(parsed.data.appSettings, activePlanIds());
}
