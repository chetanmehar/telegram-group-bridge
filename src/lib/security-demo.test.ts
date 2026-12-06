import { beforeEach, describe, expect, it } from "vitest";
import { addIp, emergencyLockdown, buildBackup, restoreBackup } from "./security-demo";
import { getAppSettings, resetAppSettingsStore, saveAppSettings } from "./app-settings-store";
import { getPlans } from "./plan-store";
beforeEach(() => { resetAppSettingsStore(); });
describe("security demo", () => {
  it("validates whitelist IPs", () => {
    expect(addIp([], "203.0.113.5")).toEqual(["203.0.113.5"]);
    expect(addIp([], "10.0.0.0/8")).toEqual(["10.0.0.0/8"]);
    expect(() => addIp([], "999.1.1.1")).toThrow();
    expect(() => addIp(["1.1.1.1"], "1.1.1.1")).toThrow();
  });
  it("lockdown enables maintenance", () => {
    emergencyLockdown();
    expect(getAppSettings().maintenance).toBe(true);
  });
  it("backup round-trips and rejects bad files", () => {
    const b = buildBackup();
    saveAppSettings({ ...getAppSettings(), name: "Changed" }, getPlans().filter(p => p.active).map(p => p.id));
    restoreBackup(b);
    expect(getAppSettings().name).toBe("Yonic Forward Pro");
    expect(() => restoreBackup("{}")).toThrow();
  });
});
