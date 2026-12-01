import { beforeEach, describe, expect, it } from "vitest";
import { createTask, getScheduler, resetSchedulerStore, saveAutomation, setTaskStatus, retryFailed, tasksFor, MINI_APP_OWNER, type TaskInput } from "./scheduler-store";
const base: TaskInput = { name: "Test", type: "Forward", owner: MINI_APP_OWNER, accounts: 1, groups: 2, message: "Hello", date: "2026-12-02", time: "10:00", repeat: "Daily" };
beforeEach(resetSchedulerStore);
describe("scheduler store", () => {
  it("forward task needs accounts, groups and message", () => {
    expect(() => createTask({ ...base, accounts: 0 })).toThrow();
    expect(() => createTask({ ...base, groups: 0 })).toThrow();
    expect(() => createTask({ ...base, message: "" })).toThrow();
  });
  it("mini app tasks are visible to owner list and per-user list", () => {
    const id = createTask(base);
    expect(getScheduler().tasks.some(t => t.id === id)).toBe(true);
    expect(tasksFor(getScheduler().tasks, MINI_APP_OWNER).some(t => t.id === id)).toBe(true);
  });
  it("scheduler off blocks new tasks and resume", () => {
    saveAutomation({ ...getScheduler().settings, schedulerOn: false });
    expect(() => createTask(base)).toThrow();
    expect(() => setTaskStatus([4], "Active")).toThrow();
  });
  it("stopped tasks cannot be resumed", () => {
    setTaskStatus([1], "Stopped"); setTaskStatus([1], "Active");
    expect(getScheduler().tasks.find(t => t.id === 1)?.status).toBe("Stopped");
  });
  it("retry re-queues failed tasks only under the max retries", () => {
    expect(retryFailed()).toBe(1);
    expect(getScheduler().tasks.find(t => t.id === 5)?.status).toBe("Scheduled");
    resetSchedulerStore(); saveAutomation({ ...getScheduler().settings, maxRetries: 1 });
    expect(retryFailed()).toBe(0);
  });
});
