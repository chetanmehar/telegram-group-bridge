export const logTypes = ["Activity", "Forwarding", "Payment", "Login", "Error"] as const;
export type LogType = (typeof logTypes)[number];
export type LogStatus = "Success" | "Pending" | "Failed" | "Info" | "Warning";
export type LogEntry = { id: string; at: string; type: LogType; userId: string; user: string; action: string; details: string; status: LogStatus };

export const demoLogs: LogEntry[] = [
  { id: "L1", at: "2026-12-01T22:24", type: "Payment", userId: "100245", user: "@user_1245", action: "Plan Purchase", details: "Pro Plan (₹499)", status: "Success" },
  { id: "L2", at: "2026-12-01T22:22", type: "Forwarding", userId: "100311", user: "@rahul_tech", action: "Forward Start", details: "5 Groups, 12 Msg", status: "Success" },
  { id: "L3", at: "2026-12-01T22:18", type: "Activity", userId: "100402", user: "@amit_verma", action: "Add Account", details: "1 Account Added", status: "Success" },
  { id: "L4", at: "2026-12-01T22:15", type: "Payment", userId: "100518", user: "@vip_user01", action: "Deposit", details: "₹2,000 (USDT)", status: "Pending" },
  { id: "L5", at: "2026-12-01T22:12", type: "Login", userId: "100607", user: "@sandeep_07", action: "Login", details: "New Device (Android)", status: "Success" },
  { id: "L6", at: "2026-12-01T21:55", type: "Error", userId: "system", user: "System", action: "API request", details: "API request failed (Timeout)", status: "Failed" },
  { id: "L7", at: "2026-12-01T21:40", type: "Error", userId: "system", user: "System", action: "Backup", details: "Auto backup completed", status: "Info" },
  { id: "L8", at: "2026-12-01T20:15", type: "Error", userId: "system", user: "System", action: "Server load", details: "High server load (82%)", status: "Warning" },
  { id: "L9", at: "2026-11-30T18:05", type: "Forwarding", userId: "100245", user: "@user_1245", action: "Forward Stop", details: "3 Groups failed", status: "Failed" },
  { id: "L10", at: "2026-11-29T11:30", type: "Payment", userId: "100311", user: "@rahul_tech", action: "Plan Purchase", details: "Basic Plan (₹199)", status: "Success" },
  { id: "L11", at: "2026-11-28T09:12", type: "Login", userId: "100402", user: "@amit_verma", action: "Login", details: "Web (Chrome)", status: "Success" },
  { id: "L12", at: "2026-11-26T16:44", type: "Activity", userId: "100518", user: "@vip_user01", action: "Group Added", details: "Crypto Signals", status: "Success" },
];

export type LogFilter = { type: LogType | "All"; status: LogStatus | "All"; query: string; from: string; to: string };

export function filterLogs(logs: LogEntry[], f: LogFilter) {
  const q = f.query.trim().toLowerCase().replace(/^@/, "");
  return logs.filter(l => (f.type === "All" || l.type === f.type) && (f.status === "All" || l.status === f.status)
    && (!f.from || l.at.slice(0, 10) >= f.from) && (!f.to || l.at.slice(0, 10) <= f.to)
    && (!q || l.userId.toLowerCase().includes(q) || l.user.toLowerCase().replace(/^@/, "").includes(q) || l.action.toLowerCase().includes(q) || l.details.toLowerCase().includes(q)));
}

const cell = (v: string) => /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : (/^[=+\-@]/.test(v) ? `'${v}` : v);
export const logColumns = ["Time", "Type", "User ID", "User", "Action", "Details", "Status"];
export const logRow = (l: LogEntry) => [l.at.replace("T", " "), l.type, l.userId, l.user, l.action, l.details, l.status];
export function logsCsv(logs: LogEntry[]) { return [logColumns, ...logs.map(logRow)].map(r => r.map(cell).join(",")).join("\n"); }
