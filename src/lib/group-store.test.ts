import { beforeEach, describe, expect, it } from "vitest";
import { resetGroupStore, getManagedGroups, forwardingGroups, patchManagedGroups, saveManagedGroup, importManagedGroups, groupCsv, updateMiniGroups } from "./group-store";
beforeEach(resetGroupStore);
const first = () => { const g = getManagedGroups()[0]; if (!g) throw new Error("Missing fixture"); return g; };
describe("Owner group controls", () => {
  it("disabled groups are unavailable for Mini App forwarding", () => {
    const g = first(); patchManagedGroups([g.id], { active: false });
    expect(forwardingGroups(getManagedGroups()).some(x => x.id === g.id)).toBe(false);
    expect(() => updateMiniGroups([g])).toThrow("Owner disabled");
    patchManagedGroups([g.id], { active: true }); expect(forwardingGroups(getManagedGroups()).some(x => x.id === g.id)).toBe(true);
  });
  it("group-wise forwarding permission excludes an active group", () => {
    const g = first(); patchManagedGroups([g.id], { forwarding: false });
    expect(forwardingGroups(getManagedGroups()).some(x => x.id === g.id)).toBe(false);
  });
  it("priority and delay edits survive in the forwarding catalogue", () => {
    const g = first(); patchManagedGroups([g.id], { priority: 2, delay: 15 });
    expect(forwardingGroups(getManagedGroups()).find(x => x.id === g.id)).toMatchObject({ priority: 2, delay: 15 });
  });
  it("validates additions and imports atomically, including quoted names", () => {
    const g = { ...first(), id: "@NewGroup", name: 'New, "Group"' };
    saveManagedGroup(g); expect(() => saveManagedGroup(g)).toThrow();
    const csv = groupCsv([{ ...g, id: "@Imported" }]); expect(importManagedGroups(csv)).toBe(1);
    expect(getManagedGroups().find(x => x.id === "@Imported")?.name).toBe('New, "Group"');
    const count = getManagedGroups().length;
    expect(() => importManagedGroups(groupCsv([{ ...g, id: "@Invalid", delay: -1 }]))).toThrow();
    expect(getManagedGroups()).toHaveLength(count);
  });
});