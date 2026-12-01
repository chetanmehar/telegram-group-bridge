import { beforeEach, describe, expect, it } from "vitest";
import { demoUsers } from "./admin-demo";
import { alertEvents, blankNotification, cancelNotification, getNotificationStore, miniAppNotifications, notificationRecipients, notificationReport, previewUserId, readManagedNotification, resetNotificationStore, saveNotification, saveNotificationSettings, saveNotificationTemplate, validateNotification } from "./notification-store";

beforeEach(resetNotificationStore);
const message = () => ({ ...blankNotification(), title: "Owner update", message: "New message" });
describe("Owner notification rules", () => {
  it("applies changed Welcome templates to Mini App without sending", () => {
    const template = getNotificationStore().templates.find(t => t.id === "welcome");
    if (!template) throw new Error("Missing welcome template");
    saveNotificationTemplate({ ...template, message: "Owner's new welcome" });
    expect(miniAppNotifications(getNotificationStore()).find(n => n.id === 7)?.details).toBe("Owner's new welcome");
    expect(getNotificationStore().records).toHaveLength(0);
  });
  it("shows published in-app previews to all non-banned users only", () => {
    const saved = saveNotification(message());
    expect(saved.recipientIds).toHaveLength(5);
    expect(saved.recipientIds).not.toContain("7894561230");
    expect(miniAppNotifications(getNotificationStore()).find(n => n.id === saved.id)?.details).toBe("New message");
  });
  it.each(["success", "pending", "expiry", "referral", "forward"])("updates %s template messages in the Mini App", id => {
    const template = getNotificationStore().templates.find(t => t.id === id);
    if (!template) throw new Error("Missing sample template");
    saveNotificationTemplate({ ...template, message: `Owner updated ${id}` });
    expect(miniAppNotifications(getNotificationStore()).some(n => n.details === `Owner updated ${id}`)).toBe(true);
  });
  it("restricts selected-user previews", () => {
    const saved = saveNotification({ ...message(), audience: "Selected Users", selectedIds: ["6982347201"] });
    expect(saved.recipientIds).toEqual(["6982347201"]);
    expect(miniAppNotifications(getNotificationStore(), previewUserId).some(n => n.id === saved.id)).toBe(false);
    expect(miniAppNotifications(getNotificationStore(), "6982347201").some(n => n.id === saved.id)).toBe(true);
  });
  it.each([ ["Free", ["7123456789"]], ["Basic", ["6982347201"]], ["Pro", ["7345892010", "7564321098"]], ["Premium", ["7012345678"]] ] as const)("targets %s without renaming plans", (audience, ids) => {
    expect(notificationRecipients({ audience, selectedIds: [] }, demoUsers, "2026-12-01").map(u => u.id)).toEqual([...ids]);
  });
  it("keeps push queued and never claims a delivery", () => {
    const saved = saveNotification({ ...message(), channel: "Push" });
    expect(saved.status).toBe("Queued");
    expect(saved.pushRecipientIds).not.toContain("7012345678");
    expect(miniAppNotifications(getNotificationStore()).some(n => n.id === saved.id)).toBe(false);
    expect(notificationReport([saved])[0]).toMatchObject({ delivered: 0, failed: 0, availablePreview: 0, pendingPush: 4 });
  });
  it("keeps scheduled notifications out of Mini App until a future service exists", () => {
    const saved = saveNotification({ ...message(), scheduled: true, scheduleAt: new Date(Date.now() + 86400000).toISOString() });
    expect(saved.status).toBe("Scheduled");
    expect(miniAppNotifications(getNotificationStore()).some(n => n.id === saved.id)).toBe(false);
    expect(() => validateNotification({ ...message(), scheduled: true, scheduleAt: "2020-01-01T00:00:00Z" }, Date.now())).toThrow("future");
  });
  it("pins previews above other notices", () => {
    const pin = saveNotification({ ...message(), pinned: true });
    saveNotification({ ...message(), title: "Later unpinned" });
    expect(miniAppNotifications(getNotificationStore())[0]?.id).toBe(pin.id);
  });
  it("preserves silent and read state across navigation", () => {
    const saved = saveNotification({ ...message(), silent: true });
    readManagedNotification(saved.id);
    expect(miniAppNotifications(getNotificationStore()).find(n => n.id === saved.id)).toMatchObject({ silent: true, read: true });
  });
  it("cancels an in-app preview without fake reports", () => {
    const saved = saveNotification(message()); cancelNotification(saved.id);
    expect(miniAppNotifications(getNotificationStore()).some(n => n.id === saved.id)).toBe(false);
    expect(notificationReport(getNotificationStore().records)[0]?.delivered).toBe(0);
  });
  it("honors in-app and push settings", () => {
    saveNotificationSettings({ ...getNotificationStore().settings, inApp: false, push: false });
    expect(miniAppNotifications(getNotificationStore())).toEqual([]);
    expect(() => saveNotification(message())).toThrow("disabled");
    expect(() => saveNotification({ ...message(), channel: "Push" })).toThrow("disabled");
  });
  it("validates photo, video and file notifications", () => {
    const attachment = { name: "photo.png", size: 100, mime: "image/png", previewUrl: "blob:sample" };
    const saved = saveNotification({ ...message(), type: "Photo", attachment });
    expect(miniAppNotifications(getNotificationStore()).find(n => n.id === saved.id)?.attachment).toEqual(attachment);
    expect(() => validateNotification({ ...message(), type: "Video", attachment }, Date.now())).toThrow("MP4");
    expect(() => validateNotification({ ...message(), type: "File", attachment: null }, Date.now())).toThrow("Attach");
  });
  it("keeps withdrawal alerts absent", () => {
    expect(alertEvents).not.toContain("Withdrawal");
    expect(() => saveNotificationTemplate({ id: "", name: "Withdrawal", title: "Withdrawal", message: "Test", active: true, event: "Withdrawal" } as unknown as Parameters<typeof saveNotificationTemplate>[0])).toThrow();
  });
  it("shows newly created templates and hides disabled templates", () => {
    saveNotificationTemplate({ id: "", name: "New custom alert", title: "Custom alert", message: "New alert body", event: "Plan Expired", active: true });
    expect(miniAppNotifications(getNotificationStore()).some(n => n.details === "New alert body")).toBe(true);
    const template = getNotificationStore().templates.find(t => t.name === "New custom alert");
    if (!template) throw new Error("Missing custom template");
    saveNotificationTemplate({ ...template, active: false });
    expect(miniAppNotifications(getNotificationStore()).some(n => n.details === "New alert body")).toBe(false);
  });
});