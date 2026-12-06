import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { ShieldCheck, Lock, KeyRound, Smartphone, History, Database, Globe, Bell, Wrench, Siren, HardDriveDownload, Trash2, LogOut, AlertTriangle } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useAppSettings } from "@/lib/app-settings-store";
import { addIp, emergencyLockdown, setMiniAppMaintenance, buildBackup, restoreBackup } from "@/lib/security-demo";

export const Route = createFileRoute("/admin_/security")({ head: () => ({ meta: [
  { title: "System Security & Owner Control — Yonic Forward Pro Admin" }, { name: "description", content: "Owner-only security preview: login protection, alerts, IP whitelist, maintenance, emergency lockdown and backup." },
  { property: "og:title", content: "System Security & Owner Control — Yonic Forward Pro Admin" }, { property: "og:description", content: "Owner-only security controls preview for the Admin Panel and Mini App." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
] }), component: SecurityPage });

function Box({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) { return <section className="glass min-w-0 rounded-xl p-3"><h2 className="mb-2 flex items-center gap-2 font-bold">{icon}{title}</h2>{children}</section>; }
function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) { return <label className="flex items-center justify-between gap-3 border-b border-border py-2 text-sm"><span className="min-w-0">{label}</span><input type="checkbox" role="switch" aria-label={label} checked={value} onChange={e => onChange(e.target.checked)} className="size-4 shrink-0 accent-primary" /></label>; }
const Pending = ({ children }: { children: ReactNode }) => <p className="rounded-md border border-gold/60 p-2 text-xs text-gold">{children}</p>;
const field = "w-full min-w-0 rounded-md border border-border bg-input p-2 text-sm outline-hidden focus:border-primary";

function SecurityPage() {
  const app = useAppSettings();
  const [notice, setNotice] = useState("");
  const [ips, setIps] = useState<string[]>([]); const [ip, setIp] = useState("");
  const [alerts, setAlerts] = useState({ suspicious: true, newDevice: true, telegram: true, email: false });
  const [confirmLock, setConfirmLock] = useState(false);
  const run = (fn: () => void, ok: string) => { try { fn(); setNotice(ok); } catch (e) { setNotice(e instanceof Error ? e.message : "Something went wrong"); } };
  const download = () => { const url = URL.createObjectURL(new Blob([buildBackup()], { type: "application/json" })); const a = document.createElement("a"); a.href = url; a.download = "yonic-settings-backup.json"; a.click(); URL.revokeObjectURL(url); setNotice("Backup downloaded"); };
  const loginNote = "Owner login is not connected yet. This works after real Owner sign-in is added.";

  return (
    <AdminShell>
      <section className="glass flex flex-wrap items-center gap-4 rounded-xl border-primary p-4"><ShieldCheck className="size-14 shrink-0 text-success" /><div className="min-w-0 flex-1"><h1 className="text-2xl font-extrabold italic">System Security & Owner Control</h1><p className="text-sm text-muted-foreground">Only the Owner controls the Admin Panel and Mini App — no other admins.</p></div></section>
      <p className="flex items-start gap-2 rounded-lg border border-destructive p-2 text-sm"><AlertTriangle className="size-4 shrink-0 text-destructive" />Preview: the Admin Panel is not protected yet. Anyone with the link can open it until Owner login is connected.</p>
      {notice && <p role="status" className="rounded-lg border border-primary p-2 text-sm">{notice}</p>}
      <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
        <Box title="Owner Account & Login Protection" icon={<Lock className="size-5" />}>
          <ul className="mb-2 space-y-1 text-sm"><li>Owner: <b>@chetanmehar</b></li><li>Role: Owner (full control)</li><li>Protection: <span className="text-destructive">Not connected</span></li></ul>
          <div className="grid gap-2 text-sm">{["Change Owner Password", "Enable 2FA", "Telegram OTP", "Email OTP"].map(l => <button key={l} disabled className="rounded-md border border-border p-2 opacity-50">{l}</button>)}</div>
          <div className="mt-2"><Pending>{loginNote}</Pending></div>
        </Box>
        <Box title="Active Sessions & Login History" icon={<Smartphone className="size-5" />}>
          <p className="text-sm text-muted-foreground">No real sessions are recorded yet.</p>
          <button disabled className="mt-2 flex w-full items-center justify-center gap-2 rounded-md border border-destructive p-2 text-sm opacity-50"><LogOut className="size-4" />Logout All Devices</button>
          <div className="mt-2 flex items-center gap-2 text-sm"><History className="size-4" />Login History: empty</div>
          <div className="mt-2"><Pending>{loginNote}</Pending></div>
        </Box>
        <Box title="API Keys & Database Security" icon={<KeyRound className="size-5" />}>
          <ul className="space-y-1 text-sm"><li>Telegram Bot API key: <span className="text-muted-foreground">not added</span></li><li className="flex items-center gap-1"><Database className="size-4" />Database: <span className="text-muted-foreground">not connected</span></li></ul>
          <button disabled className="mt-2 w-full rounded-md border border-border p-2 text-sm opacity-50">Regenerate API Keys</button>
          <div className="mt-2"><Pending>Keys will be stored as secrets, never shown on this page, once the backend is connected.</Pending></div>
        </Box>
        <Box title="IP Whitelist (draft)" icon={<Globe className="size-5" />}>
          <div className="flex gap-2"><input aria-label="IP address" value={ip} onChange={e => setIp(e.target.value)} placeholder="203.0.113.5 or 10.0.0.0/8" className={field} /><button onClick={() => run(() => { setIps(addIp(ips, ip)); setIp(""); }, "IP added to draft whitelist")} className="btn-glow rounded-md px-3 text-sm">Add</button></div>
          <ul className="mt-2 space-y-1 text-sm">{ips.map(x => <li key={x} className="flex justify-between border-b border-border py-1">{x}<button aria-label={`Remove ${x}`} onClick={() => setIps(ips.filter(y => y !== x))}><Trash2 className="size-4 text-destructive" /></button></li>)}{!ips.length && <li className="text-muted-foreground">No IPs — all allowed</li>}</ul>
          <div className="mt-2"><Pending>Draft only — not enforced until Owner login is connected.</Pending></div>
        </Box>
        <Box title="Login Alerts (draft)" icon={<Bell className="size-5" />}>
          <Toggle label="Suspicious Login Alerts" value={alerts.suspicious} onChange={v => setAlerts({ ...alerts, suspicious: v })} />
          <Toggle label="New Device Login Alerts" value={alerts.newDevice} onChange={v => setAlerts({ ...alerts, newDevice: v })} />
          <Toggle label="Send via Telegram" value={alerts.telegram} onChange={v => setAlerts({ ...alerts, telegram: v })} />
          <Toggle label="Send via Email" value={alerts.email} onChange={v => setAlerts({ ...alerts, email: v })} />
          <div className="mt-2"><Pending>No alerts are sent yet.</Pending></div>
        </Box>
        <Box title="Admin-Only Maintenance Mode" icon={<Wrench className="size-5" />}>
          <Toggle label="Maintenance Mode (Mini App closed, Admin open)" value={app.maintenance} onChange={v => run(() => setMiniAppMaintenance(v), v ? "Mini App is now in maintenance" : "Mini App is open again")} />
          <p className="mt-2 text-xs text-muted-foreground">This really applies to the Mini App in this preview.</p>
        </Box>
        <Box title="Emergency Lockdown" icon={<Siren className="size-5 text-destructive" />}>
          <p className="text-sm">Closes the Mini App and pauses every active scheduled task.</p>
          {!confirmLock ? <button onClick={() => setConfirmLock(true)} className="mt-2 w-full rounded-md bg-destructive p-2 text-sm font-bold text-destructive-foreground">Emergency Lockdown</button>
            : <div className="mt-2 flex gap-2"><button onClick={() => { try { emergencyLockdown(); setNotice("Lockdown active: Mini App closed; scheduled runs are skipped while maintenance is on"); } catch (err) { setNotice(err instanceof Error ? err.message : "Lockdown failed"); } setConfirmLock(false); }} className="flex-1 rounded-md bg-destructive p-2 text-sm font-bold text-destructive-foreground">Confirm Lockdown</button><button onClick={() => setConfirmLock(false)} className="flex-1 rounded-md border border-border p-2 text-sm">Cancel</button></div>}
          <p className="mt-2 text-xs text-muted-foreground">To end it, switch Maintenance off and resume tasks in Scheduler.</p>
        </Box>
        <Box title="Backup & Restore" icon={<HardDriveDownload className="size-5" />}>
          <button onClick={download} className="btn-glow w-full rounded-md p-2 text-sm">Download Settings Backup</button>
          <label className="mt-2 block cursor-pointer rounded-md border border-border p-2 text-center text-sm">Restore from Backup<input aria-label="Restore backup file" type="file" accept="application/json,.json" className="hidden" onChange={async e => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; if (f.size > 200000) return setNotice("Backup file is too large"); const t = await f.text(); run(() => restoreBackup(t), "App Settings restored from backup"); }} /></label>
          <p className="mt-2 text-xs text-muted-foreground">Covers App Settings in this preview session.</p>
        </Box>
      </div>
    </AdminShell>
  );
}
