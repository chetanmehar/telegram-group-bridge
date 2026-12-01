import { beforeEach, describe, expect, it } from "vitest";
import { createTicket, replyTicket, getSupport, resetSupportStore, saveSupportSettings, avgResponseMinutes, saveFaq, visibleFaqs, setStatus, userReply, MINI_APP_USER } from "./support-store";

const t0 = Date.UTC(2026, 11, 2);
const make = () => createTicket({ ...MINI_APP_USER, subject: "Forward issue", message: "Forward is not working", priority: "Medium" }, t0);
beforeEach(resetSupportStore);

describe("support store", () => {
  it("adds auto reply when on and skips it when off", () => {
    const id = make();
    expect(getSupport().tickets.find(t => t.id === id)?.messages.map(m => m.from)).toEqual(["user", "auto"]);
    saveSupportSettings({ ...getSupport().settings, autoReplyOn: false });
    const id2 = make();
    expect(getSupport().tickets.find(t => t.id === id2)?.messages.map(m => m.from)).toEqual(["user"]);
  });
  it("blocks tickets when support or ticket creation is off", () => {
    saveSupportSettings({ ...getSupport().settings, allowTickets: false });
    expect(make).toThrow();
    saveSupportSettings({ ...getSupport().settings, allowTickets: true, enabled: false });
    expect(make).toThrow();
  });
  it("first admin reply sets response time and moves to In Progress; auto reply does not count", () => {
    const id = make();
    expect(getSupport().tickets.find(t => t.id === id)?.firstResponseAt).toBeUndefined();
    replyTicket(id, "Checking", t0 + 5 * 60000);
    const t = getSupport().tickets.find(x => x.id === id);
    expect(t?.status).toBe("In Progress");
    expect(avgResponseMinutes(t ? [t] : [])).toBe(5);
  });
  it("closed tickets refuse replies until reopened; user reply reopens resolved", () => {
    const id = make();
    setStatus([id], "Closed");
    expect(() => replyTicket(id, "hi", t0)).toThrow();
    setStatus([id], "Resolved");
    userReply(id, MINI_APP_USER.user, "Still broken", t0);
    expect(getSupport().tickets.find(x => x.id === id)?.status).toBe("Open");
  });
  it("inactive FAQs and FAQ page off hide FAQs from users", () => {
    saveFaq({ q: "Hidden question?", a: "Hidden answer", active: false });
    expect(visibleFaqs(getSupport()).some(f => f.q === "Hidden question?")).toBe(false);
    saveSupportSettings({ ...getSupport().settings, showFaq: false });
    expect(visibleFaqs(getSupport())).toEqual([]);
  });
  it("rejects invalid support username", () => {
    expect(() => saveSupportSettings({ ...getSupport().settings, supportUsername: "bad name" })).toThrow();
  });
});
