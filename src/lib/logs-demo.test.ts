import { describe, it, expect } from "vitest";
import { demoLogs, filterLogs, logsCsv } from "@/lib/logs-demo";
const base = { type: "All" as const, status: "All" as const, query: "", from: "", to: "" };
describe("logs filters", () => {
  it("searches by user id or username", () => {
    expect(filterLogs(demoLogs, { ...base, query: "100311" }).every(l => l.userId === "100311")).toBe(true);
    expect(filterLogs(demoLogs, { ...base, query: "@rahul_tech" }).length).toBe(2);
  });
  it("filters by date range and type", () => {
    const r = filterLogs(demoLogs, { ...base, type: "Payment", from: "2026-12-01", to: "2026-12-01" });
    expect(r.map(l => l.id)).toEqual(["L1", "L4"]);
  });
  it("escapes csv formulas", () => { expect(logsCsv([{ ...demoLogs[0]!, details: "=1+1" }])).toContain("'=1+1"); });
});
