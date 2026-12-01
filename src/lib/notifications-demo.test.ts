import { describe, expect, it } from "vitest";
import { countUnread, demoNotifications, filterNotifications, markNotificationRead } from "./notifications-demo";
describe("Notification read state", () => {
  it("counts unread notices and reduces the counter when a notice is opened", () => {
    expect(countUnread(demoNotifications)).toBe(6);
    const read = markNotificationRead(demoNotifications, 1);
    expect(countUnread(read)).toBe(5);
    expect(countUnread(markNotificationRead(read, 1))).toBe(5);
    expect(countUnread(demoNotifications)).toBe(6);
  });
  it("filters categories independently of read state", () => {
    expect(filterNotifications(demoNotifications, "Announcements", "all").map((n) => n.id)).toEqual([1, 7, 11]);
    expect(filterNotifications(demoNotifications, "Announcements", "unread").map((n) => n.id)).toEqual([1]);
  });
  it("keeps opened notifications in history", () => {
    const items = markNotificationRead(demoNotifications, 5);
    expect(filterNotifications(items, "Security Alerts", "history").map((n) => n.id)).toEqual([5]);
    expect(filterNotifications(items, "Security Alerts", "unread")).toEqual([]);
  });
});