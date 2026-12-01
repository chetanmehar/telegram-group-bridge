import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef, useState, type ReactNode } from "react";
import { z } from "zod";
import { Users, UserRound, Crown, ShieldCheck, Ban, Search, Plus, Pencil, Eye, Download, Upload, Wallet, CalendarDays, Send, Activity, Trash2, Check, KeyRound, Settings, Home, Headphones, BarChart3, Clock, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AppMenu } from "@/components/AppMenu";
import { demoUsers, plans, roleNames, permissionNames, roleDraft, userSchema, resetLimits, isInactive, adjustBalance, csvUsers, downloadFile, type DemoUser, type RoleName, type Permission } from "@/lib/admin-demo";

type Tab = "all" | "active" | "inactive" | "premium" | "banned" | "roles" | "activity" | "export";
const searchSchema = z.object({ q: z.string().max(100).catch(""), tab: z.enum(["all", "active", "inactive", "premium", "banned", "roles", "activity", "export"]).catch("all"), plan: z.enum(["All", ...plans]).catch("All") });
const TODAY = "2026-12-01";
export const Route = createFileRoute("/users")({
  validateSearch: (input: Record<string, unknown>): { q?: string; tab?: Tab; plan?: "All" | DemoUser["plan"] } => searchSchema.parse(input),
  head: () => ({ meta: [
    { title: "User Management & Permissions — Yonic Forward Pro" },
    { name: "description", content: "Yonic Forward Pro admin user management preview, profiles, wallet adjustments and permission drafts." },
    { property: "og:title", content: "User Management & Permissions — Yonic Forward Pro" },
    { property: "og:description", content: "Admin user profiles, subscription controls, activity and role permission drafts." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: UsersPage,
});
const nav = [
  { to: "/admin", label: "Admin Dashboard", icon: Home }, { to: "/users", label: "Users Management", icon: Users },
  { to: "/plans", label: "Plans & Subscription", icon: Crown }, { to: "/wallet", label: "Payments & Wallets", icon: Wallet },
  { to: "/settings", label: "Forwarding Control", icon: Send }, { to: "/accounts", label: "Accounts Manager", icon: UserRound },
  { to: "/groups", label: "Groups Manager", icon: Users }, { to: "/schedule", label: "Scheduler & Automation", icon: Clock },
  { to: "/support", label: "Support & Tickets", icon: Headphones }, { to: "/tools", label: "App Settings", icon: Settings },
  { to: "/analytics", label: "Logs & Reports", icon: BarChart3 },
] as const;
const money = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`;
const inputClass = "w-full min-w-0 rounded-md border border-border bg-input/40 px-3 py-2 text-sm outline-hidden focus:border-primary";
const badge = (plan: DemoUser["plan"]) => plan === "Ultra" ? "stat-gold" : plan === "Pro" ? "stat-purple" : plan === "Basic" ? "stat-blue" : "bg-muted";
type Action = "edit" | "add" | "wallet" | "deduct" | "plan" | "limits" | "delete" | "sessions" | "password";
type Log = { id: string; user: string; action: string; time: string };
function Panel({ title, icon, children, extra }: { title: string; icon: ReactNode; children: ReactNode; extra?: ReactNode }) {
  return <section className="min-w-0 rounded-lg border border-primary/60 bg-card/70"><header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/60 px-3 py-2"><h2 className="flex items-center gap-2 text-sm font-bold">{icon}{title}</h2>{extra}</header><div className="p-3">{children}</div></section>;
}
function UsersPage() {
  const { q = "", tab = "all", plan = "All" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [users, setUsers] = useState(demoUsers);
  const [focusId, setFocusId] = useState(demoUsers[0]?.id ?? "");
  const [selected, setSelected] = useState<string[]>([]);
  const [dialog, setDialog] = useState<{ action: Action; ids: string[] } | null>(null);
  const [notice, setNotice] = useState("");
  const [role, setRole] = useState<RoleName>("Owner");
  const [drafts, setDrafts] = useState<Record<RoleName, Permission[]>>({ Owner: roleDraft("Owner"), "Super Admin": roleDraft("Super Admin"), Manager: roleDraft("Manager"), Support: roleDraft("Support"), Moderator: roleDraft("Moderator") });
  const [logs, setLogs] = useState<Log[]>([{ id: "sample", user: "@user1245", action: "Sample forwarding completed · 100 groups", time: "08 Nov 2026, 02:40 PM" }]);
  const [preparedExcel, setPreparedExcel] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const focus = users.find(u => u.id === focusId) ?? users[0];
  const filtered = users.filter(u => (plan === "All" || u.plan === plan) && (tab !== "active" || (!u.banned && !isInactive(u, TODAY))) && (tab !== "inactive" || isInactive(u, TODAY)) && (tab !== "premium" || u.plan !== "Free") && (tab !== "banned" || u.banned) && `${u.id} ${u.username} ${u.name}`.toLowerCase().includes(q.toLowerCase()));
  const log = (user: string, action: string) => setLogs(prev => [{ id: crypto.randomUUID(), user, action, time: new Date().toLocaleString("en-IN") }, ...prev]);
  const open = (action: Action, ids = focus ? [focus.id] : []) => { if (!ids.length && action !== "add") { setNotice("Select at least one user"); return; } setDialog({ action, ids }); };
  const update = (ids: string[], transform: (u: DemoUser) => DemoUser, action: string) => {
    try {
      const next = users.map(u => ids.includes(u.id) ? userSchema.parse(transform(u)) : u);
      setUsers(next); setPreparedExcel(null); log(ids.length === 1 ? next.find(u => u.id === ids[0])?.username ?? "User" : `${ids.length} users`, action);
      setNotice(`${action} · sample records updated`); setDialog(null);
    } catch { setNotice("Invalid values, or deduction exceeds a user's balance"); }
  };
  const toggleBan = (ids: string[], banned: boolean) => update(ids, u => ({ ...u, banned }), banned ? "User banned" : "User unbanned");
  const exportRows = selected.length ? users.filter(u => selected.includes(u.id)) : filtered;
  const prepareExcel = async () => {
    setBusy(true); setNotice("");
    try {
      const Excel = await import("exceljs"); const workbook = new Excel.Workbook();
      const sheet = workbook.addWorksheet("Users");
      const keys = Object.keys(userSchema.shape) as (keyof DemoUser)[];
      sheet.columns = keys.map(k => ({ header: k, key: k, width: k === "name" || k === "username" ? 24 : 18 }));
      exportRows.forEach(u => sheet.addRow(u));
      sheet.getRow(1).font = { bold: true, name: "Arial" };
      sheet.views = [{ state: "frozen", ySplit: 1 }];
      sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: exportRows.length + 1, column: keys.length } };
      const bytes = await workbook.xlsx.writeBuffer();
      setPreparedExcel(new Blob([new Uint8Array(bytes)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
      setNotice("Excel file ready");
    } catch { setNotice("Could not prepare Excel file. Try CSV instead."); } finally { setBusy(false); }
  };
  const importUsers = async (file: File) => {
    setBusy(true);
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error("File must be under 2 MB");
      const Excel = await import("exceljs"); const workbook = new Excel.Workbook();
      let rows: unknown[][] = [];
      if (/\.xlsx$/i.test(file.name)) {
        await workbook.xlsx.load(await file.arrayBuffer());
        workbook.worksheets[0]?.eachRow(row => { rows.push(Array.isArray(row.values) ? row.values.slice(1) : []); });
      } else if (/\.csv$/i.test(file.name)) {
        const text = await file.text();
        rows = text.trim().split(/\r?\n/).map(line => {
          const fields: string[] = []; let value = "", quoted = false;
          for (let i = 0; i < line.length; i++) { const c = line[i]; if (c === '"') { if (quoted && line[i + 1] === '"') { value += '"'; i++; } else quoted = !quoted; } else if (c === "," && !quoted) { fields.push(value); value = ""; } else value += c ?? ""; }
          if (quoted) throw new Error("Invalid CSV quoting"); fields.push(value); return fields;
        });
      } else throw new Error("Choose CSV or Excel (.xlsx)");
      if (rows.length < 2 || rows.length > 1001) throw new Error("Import 1–1,000 users at a time");
      const header = rows.shift()?.map(String) ?? [];
      const imported = rows.map(row => {
        const raw: Record<string, unknown> = {};
        header.forEach((key, i) => { const value = row[i]; raw[key] = typeof value === "string" ? value.replace(/^'(?=[=+\-@])/, "") : value; });
        ["balance", "daily", "groups", "speed", "sent", "accounts"].forEach(k => raw[k] = Number(raw[k]));
        if (!raw["lastActive"] || raw["lastActive"] === "undefined") delete raw["lastActive"]; else raw["lastActive"] = String(raw["lastActive"]);
        if (raw["banned"] !== true && raw["banned"] !== false && raw["banned"] !== "true" && raw["banned"] !== "false") throw new Error("Invalid banned status");
        raw["banned"] = raw["banned"] === true || raw["banned"] === "true";
        raw["id"] = String(raw["id"] ?? ""); return userSchema.parse(raw);
      });
      const ids = new Set(users.map(u => u.id)); const names = new Set(users.map(u => u.username.toLowerCase()));
      for (const u of imported) { if (ids.has(u.id) || names.has(u.username.toLowerCase())) throw new Error("Duplicate user ID or username; no users imported"); ids.add(u.id); names.add(u.username.toLowerCase()); }
      setUsers(prev => [...prev, ...imported]); setPreparedExcel(null); log("Import", `${imported.length} sample users imported`); setNotice(`${imported.length} users imported`);
    } catch (e) { setNotice(e instanceof z.ZodError ? "Invalid user data; use the exported file format" : e instanceof Error ? e.message : "Import failed"); } finally { setBusy(false); }
  };
  const switchTab = (value: Tab) => void navigate({ search: prev => ({ ...prev, tab: value }) });
  return <main className="min-h-screen bg-app text-foreground lg:flex">
    <aside className="hidden w-56 shrink-0 border-r border-border bg-background/80 p-3 lg:block">
      <div className="mb-4 flex items-center gap-2"><div className="grid size-11 place-items-center rounded-full bg-accent-foreground text-background"><Send /></div><div><Crown className="size-5 text-gold"/><p className="font-bold leading-tight">Yonic<br/>Forward Pro</p><p className="text-xs text-muted-foreground">Admin Panel</p></div></div>
      <p className="stat-gold mb-3 rounded-lg border px-2 py-2 text-center text-xs font-bold">SUPER ADMIN · PREVIEW</p>
      <nav className="space-y-2">{nav.map(({ to, label, icon: Icon }) => <Button key={to} asChild variant="outline" className={`w-full justify-start px-2 text-xs ${to === "/users" ? "btn-glow" : "glass"}`}><Link to={to}><Icon/>{label}</Link></Button>)}</nav>
    </aside>
    <div className="mx-auto w-full min-w-0 max-w-[1500px] space-y-4 p-3 md:p-5">
      <header className="flex flex-wrap items-center gap-3"><div className="lg:hidden"><AppMenu/></div><ShieldCheck className="hidden size-9 shrink-0 text-primary sm:block"/><div className="min-w-0 flex-1"><h1 className="text-xl font-black italic md:text-2xl">User Management & Permissions</h1><p className="mt-1 text-xs text-muted-foreground">Yonic Forward Pro · Admin Panel</p></div><span className="rounded-md border border-gold px-2 py-1 text-xs font-bold text-gold">DEMO DATA</span></header>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">{[
        { label: "Total Users", value: users.length, icon: Users, style: "stat-blue" }, { label: "Active Users", value: users.filter(u => !u.banned).length, icon: UserRound, style: "stat-green" },
        { label: "Premium Users", value: users.filter(u => u.plan !== "Free").length, icon: Crown, style: "stat-purple" }, { label: "Admin Roles", value: roleNames.length, icon: ShieldCheck, style: "stat-gold" },
        { label: "Banned Users", value: users.filter(u => u.banned).length, icon: Ban, style: "stat-red" }, { label: "Total Balance", value: money(users.reduce((n,u) => n + u.balance, 0)), icon: Wallet, style: "stat-blue" },
      ].map(({label,value,icon:Icon,style}) => <div key={label} className={`flex min-h-20 min-w-0 items-center gap-2 rounded-lg border p-3 ${style}`}><Icon className="size-7 shrink-0"/><div className="min-w-0"><p className="text-xs">{label}</p><p className="break-words text-lg font-black">{value}</p></div></div>)}</div>
      <nav className="flex flex-wrap gap-2" aria-label="User views">{([
        ["all", "All Users", Users], ["active", "Active Users", Check], ["inactive", "Inactive Users", Activity], ["premium", "Premium Users", Crown], ["banned", "Banned Users", Ban], ["roles", "Admins & Roles", ShieldCheck], ["activity", "User Activity", Activity], ["export", "Import / Export", Download],
      ] as const).map(([key,label,Icon]) => <Button key={key} size="sm" variant="outline" onClick={() => switchTab(key)} className={tab === key ? "btn-glow" : "glass"}><Icon/>{label}</Button>)}</nav>
      {notice && <p role="status" className="rounded-md border border-gold/50 bg-card p-3 text-sm text-gold">{notice}</p>}
      {!["roles", "activity", "export"].includes(tab) && <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(320px,1fr)]">
        <Panel title={`All Users (${filtered.length})`} icon={<Users className="size-5"/>} extra={<Button size="sm" className="btn-glow" onClick={() => open("add")}><Plus/>Add User</Button>}>
          <div className="mb-3 flex flex-wrap gap-2"><label className="flex min-w-0 flex-1 items-center gap-2 rounded-md border border-border bg-input/40 px-2"><Search className="size-4 shrink-0"/><input aria-label="Search User" maxLength={100} className="w-full min-w-0 bg-transparent py-2 text-xs outline-hidden" placeholder="ID, Username, Telegram ID…" value={q} onChange={e => { setPreparedExcel(null); void navigate({ search: prev => ({...prev, q:e.target.value}) }); }}/></label><select aria-label="Filter by plan" className={`${inputClass} w-auto`} value={plan} onChange={e => { setPreparedExcel(null); void navigate({ search: prev => ({ ...prev, plan: z.enum(["All", ...plans]).parse(e.target.value) }) }); }}><option value="All">All Plans</option>{plans.map(p => <option key={p}>{p}</option>)}</select></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-xs"><thead><tr className="border-b border-border text-muted-foreground"><th className="p-2"><input aria-label="Select all users" type="checkbox" checked={filtered.length > 0 && filtered.every(u => selected.includes(u.id))} onChange={e => setSelected(e.target.checked ? filtered.map(u=>u.id) : [])}/></th><th className="py-2">User Info</th><th>Plan</th><th>Balance</th><th>Forwards</th><th>Limits</th><th>Joined</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filtered.map(u => <tr key={u.id} className={`border-b border-border/60 ${focus?.id === u.id ? "bg-primary/10" : ""}`}><td className="p-2"><input type="checkbox" aria-label={`Select ${u.username}`} checked={selected.includes(u.id)} onChange={e => setSelected(prev => e.target.checked ? [...prev,u.id] : prev.filter(id => id !== u.id))}/></td><td className="py-3 pr-2"><Button variant="ghost" className="h-auto justify-start gap-2 p-0" onClick={() => setFocusId(u.id)}><span className="grid size-8 shrink-0 place-items-center rounded-full border border-accent-foreground bg-accent text-xs">{u.name.split(" ").map(n=>n[0]).join("")}</span><span className="text-left text-xs"><span className="block">{u.username}</span><span className="block text-[10px] text-muted-foreground">ID: {u.id}</span></span></Button></td><td><span className={`rounded-md border px-2 py-1 ${badge(u.plan)}`}>{u.plan}</span></td><td className="pr-2 font-semibold text-success">{money(u.balance)}</td><td>{u.sent.toLocaleString()}</td><td><span className="block">{u.daily.toLocaleString()}/d</span><span className="text-muted-foreground">{u.groups} Groups</span></td><td className="text-[10px]">{u.joined}</td><td><span className={`rounded-md px-2 py-1 ${u.banned ? "bg-destructive/20 text-destructive" : isInactive(u, TODAY) ? "bg-gold/20 text-gold" : "bg-success/20 text-success"}`}>{u.banned ? "Banned" : isInactive(u, TODAY) ? "Inactive" : "Active"}</span></td><td><div className="flex gap-1"><Button title="Edit user" aria-label={`Edit ${u.username}`} variant="outline" size="icon" className="size-7" onClick={()=>open("edit",[u.id])}><Pencil/></Button><Button title="User details" aria-label={`View ${u.username}`} variant="outline" size="icon" className="size-7" onClick={()=>setFocusId(u.id)}><Eye/></Button><Button title={u.banned ? "Unban user" : "Ban user"} aria-label={`${u.banned ? "Unban" : "Ban"} ${u.username}`} variant="outline" size="icon" className="size-7 text-destructive" onClick={()=>toggleBan([u.id],!u.banned)}><Ban/></Button></div></td></tr>)}</tbody></table></div>
          {!filtered.length && <p className="py-8 text-center text-sm text-muted-foreground">No users found</p>}<p className="mt-3 text-xs text-muted-foreground">{selected.length} selected · {filtered.length} users</p>
        </Panel>
        <Panel title="User Details" icon={<UserRound className="size-5"/>} extra={<Button size="sm" variant="outline" onClick={()=>switchTab("activity")}><Eye/>View Activity</Button>}>
          {focus ? <><div className="mb-4 flex items-center gap-3"><div className="grid size-16 shrink-0 place-items-center rounded-full border-2 border-accent-foreground bg-accent text-xl font-bold">{focus.name.split(" ").map(n=>n[0]).join("")}</div><div className="min-w-0"><h3 className="break-all font-bold">{focus.username}</h3><p className="text-xs text-muted-foreground">{focus.name}</p><p className="text-xs text-muted-foreground">ID: {focus.id}</p><div className="mt-2 flex gap-2"><span className={`rounded-md border px-2 text-xs ${badge(focus.plan)}`}>{focus.plan} Plan</span><span className={`text-xs ${focus.banned ? "text-destructive" : "text-success"}`}>{focus.banned ? "Banned" : "Active"}</span></div></div></div>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-3 border-y border-border py-3 text-xs">{[["Wallet Balance",money(focus.balance)],["Plan Expiry",focus.expiry],["Daily Limit",`${focus.daily.toLocaleString()} / day`],["Total Forwards",focus.sent.toLocaleString()],["Group Limit",`${focus.groups} Groups`],["Speed Limit",`${focus.speed} msg / sec`],["Linked Accounts",String(focus.accounts)],["Joined",focus.joined]].map(([label,value])=><div key={label}><dt className="text-muted-foreground">{label}</dt><dd className="mt-1 font-bold">{value}</dd></div>)}</dl>
          <div className="mt-3 grid grid-cols-2 gap-2">{([["edit","Edit User",Pencil],["plan","Change / Extend Plan",Crown],["wallet","Add Balance",Plus],["deduct","Deduct Balance",Wallet],["limits","Edit Limits",Settings],["sessions","Reset Sessions",KeyRound],["password","Reset Password",LockKeyhole],["delete","Delete User",Trash2]] as const).map(([action,label,Icon])=><Button key={action} variant={action==="delete"?"destructive":"outline"} size="sm" className={action==="edit"?"btn-glow":""} onClick={()=>open(action)}><Icon/><span className="whitespace-normal text-[11px]">{label}</span></Button>)}</div><p className="mt-3 text-xs text-muted-foreground">Last active: {focus.lastActive ?? "—"} · Joined: {focus.joined}</p><Button variant="outline" className="mt-2 w-full" onClick={()=>update([focus.id], resetLimits, "Limits reset to plan defaults")}><Settings/>Reset Limits</Button><Button variant="outline" className="mt-2 w-full" onClick={()=>toggleBan([focus.id],!focus.banned)}><Ban/>{focus.banned ? "Unban User" : "Ban User"}</Button>
          <div className="mt-4 border-t border-border pt-3"><h3 className="mb-2 flex items-center gap-2 text-sm font-semibold"><Users className="size-4"/>Accounts & Groups</h3><p className="text-xs text-muted-foreground">{focus.accounts} sample accounts · {focus.groups} group limit</p><div className="mt-2 flex gap-2"><Button asChild variant="outline" size="sm"><Link to="/accounts">Accounts</Link></Button><Button asChild variant="outline" size="sm"><Link to="/groups">Groups</Link></Button></div></div></> : <p className="text-sm text-muted-foreground">Select or add a user</p>}
        </Panel>
      </div>}
      {(tab === "activity") && <Panel title="User Activity & Forwarding History" icon={<Activity className="size-5"/>}><label className="mb-3 block text-xs">User<select className={`${inputClass} mt-1`} value={focus?.id??""} onChange={e=>setFocusId(e.target.value)}>{users.map(u=><option key={u.id} value={u.id}>{u.username}</option>)}</select></label><div className="space-y-2">{logs.filter(l=>l.user===focus?.username || l.user==="Import").map(l=><div key={l.id} className="border-b border-border py-2 text-sm"><p>{l.action}</p><p className="mt-1 text-xs text-muted-foreground">{l.user} · {l.time}</p></div>)}{!logs.some(l=>l.user===focus?.username)&&<p className="text-sm text-muted-foreground">No activity for this user</p>}</div></Panel>}
      <div className={`grid gap-4 ${tab === "roles" ? "lg:grid-cols-2" : "lg:grid-cols-3"}`}>
        {tab !== "export" && <><Panel title="Admin Roles & Permissions" icon={<ShieldCheck className="size-5"/>}>{roleNames.map(r=><Button key={r} variant="outline" className={`mb-2 h-auto w-full justify-start whitespace-normal py-2 text-left ${role===r ? "btn-glow":"glass"}`} onClick={()=>setRole(r)}><Crown className={r==="Owner"?"text-gold":""}/><span className="flex-1">{r}<span className="block text-[10px] text-muted-foreground">{r==="Owner" ? "Full Access (All Permissions)" : `${drafts[r].length} delegated permissions`}</span></span>{r==="Owner"?<LockKeyhole/>:<Pencil/>}</Button>)}</Panel>
        <Panel title={`Role Permissions (${role})`} icon={<KeyRound className="size-5"/>}><p className="mb-3 text-xs text-gold">Permission draft · not connected to real access</p><div className="space-y-3">{permissionNames.map(p=><label key={p} className="flex items-center gap-2 text-xs"><input type="checkbox" checked={drafts[role].includes(p)} disabled={role==="Owner"} onChange={e=>setDrafts(prev=>({...prev,[role]:e.target.checked?[...prev[role],p]:prev[role].filter(x=>x!==p)}))}/>{p}</label>)}</div><Button className="btn-glow mt-4 w-full" disabled={role==="Owner"} onClick={()=>{log(role,"Permission draft saved");setNotice(`${role} permission draft saved for this preview`);}}><Check/>Save Permission Draft</Button></Panel></>}
        <Panel title={tab==="export" ? "Import / Export Users" : "Bulk Actions"} icon={<Download className="size-5"/>}>
          <div className="grid grid-cols-2 gap-2"><Button variant="outline" size="sm" disabled={busy} onClick={()=>fileRef.current?.click()}><Upload/>Import Users</Button><Button variant="outline" size="sm" onClick={()=>downloadFile(new Blob([csvUsers(exportRows)],{type:"text/csv;charset=utf-8"}),"users.csv")}><Download/>Export CSV</Button><Button variant="outline" size="sm" disabled={busy || !exportRows.length} className="col-span-2" onClick={()=>preparedExcel?downloadFile(preparedExcel,"users.xlsx"):void prepareExcel()}><Download/>{busy?"Preparing…":preparedExcel?"Download Excel":"Prepare Excel"}</Button></div>
          <input ref={fileRef} type="file" accept=".csv,.xlsx" hidden onChange={e=>{const file=e.target.files?.[0];if(file)void importUsers(file);e.target.value="";}}/>
          <p className="my-3 text-xs text-muted-foreground">CSV / Excel · {exportRows.length} users · Import up to 1,000 rows, 2 MB</p>
          <div className="grid grid-cols-2 gap-2">{([["wallet","Bulk Add Balance",Plus],["deduct","Bulk Deduct",Wallet],["plan","Bulk Change Plan",Crown],["limits","Bulk Edit Limits",Settings]] as const).map(([action,label,Icon])=><Button key={action} variant="outline" size="sm" disabled={!selected.length} onClick={()=>open(action,selected)}><Icon/><span className="whitespace-normal text-[11px]">{label}</span></Button>)}<Button variant="destructive" size="sm" disabled={!selected.length} onClick={()=>toggleBan(selected,true)}><Ban/>Bulk Ban</Button><Button variant="outline" size="sm" disabled={!selected.length} onClick={()=>toggleBan(selected,false)}><Check/>Bulk Unban</Button></div>
        </Panel>
      </div>
      <p className="text-xs text-muted-foreground">Sample records · Changes reset when this page is reopened · Telegram login, real payments and admin access are not connected.</p>
    </div>
    {dialog && <ActionDialog key={`${dialog.action}-${dialog.ids.join()}`} action={dialog.action} user={users.find(u=>u.id===dialog.ids[0])} count={dialog.ids.length} onClose={()=>setDialog(null)} onSubmit={(values)=>{
      if (dialog.action==="add") { const result=userSchema.safeParse({...demoUsers[0],...values,balance:0,banned:false,sent:0,accounts:0,joined:new Date().toISOString().slice(0,10)});if(!result.success){setNotice(result.error.issues[0]?.message??"Invalid user");return;}if(users.some(u=>u.id===result.data.id||u.username.toLowerCase()===result.data.username.toLowerCase())){setNotice("User ID or username already exists");return;}setUsers(prev=>[result.data,...prev]);setFocusId(result.data.id);setPreparedExcel(null);log(result.data.username,"Sample user created");setDialog(null);setNotice("Sample user added");return; }
      if(dialog.action==="delete"){setUsers(prev=>prev.filter(u=>!dialog.ids.includes(u.id)));setSelected(prev=>prev.filter(id=>!dialog.ids.includes(id)));setPreparedExcel(null);log("User","Sample user deleted");setDialog(null);setNotice("Sample user deleted");return;}
      if(dialog.action==="sessions"||dialog.action==="password"){setNotice("Not connected: no real password or Telegram session was reset");setDialog(null);return;}
      if(dialog.action==="wallet"||dialog.action==="deduct"){update(dialog.ids,u=>adjustBalance(u,Number(values["amount"]),dialog.action==="deduct"),dialog.action==="deduct"?"Balance deducted":"Balance added");return;}
      if(dialog.action==="edit" && users.some(u=>!dialog.ids.includes(u.id)&&u.username.toLowerCase()===String(values["username"]).toLowerCase())){setNotice("Username already exists");return;}
      update(dialog.ids,u=>({...u,...values}),dialog.action==="plan"?"Subscription updated":dialog.action==="limits"?"Limits updated":"User updated");
    }}/>} 
  </main>;
}
function ActionDialog({ action, user, count, onClose, onSubmit }: { action: Action; user: DemoUser | undefined; count: number; onClose:()=>void; onSubmit:(values:Record<string,unknown>)=>void }) {
  const [form, setForm] = useState<Record<string,string>>({ id:user?.id??"",name:user?.name??"",username:user?.username??"",plan:user?.plan??"Free",expiry:user?.expiry??"2026-12-31",daily:String(user?.daily??50),groups:String(user?.groups??10),speed:String(user?.speed??1),amount:"" });
  const [error,setError]=useState("");
  const field=(key:string,label:string,type="text",maxLength=100)=><label className="block text-sm">{label}<input required type={type} maxLength={maxLength} min={type==="number"?key==="speed"||key==="amount"?1:0:undefined} max={type==="number"?key==="speed"?100:10000000:undefined} step={key==="amount"?"0.01":type==="number"?"1":undefined} className={`${inputClass} mt-1`} value={form[key]??""} onChange={e=>setForm(prev=>({...prev,[key]:e.target.value}))}/></label>;
  const title = ({add:"Add User",edit:"Edit User",wallet:"Add Balance",deduct:"Deduct Balance",plan:"Change / Extend Subscription",limits:"Edit User Limits",delete:"Delete User",sessions:"Reset Sessions",password:"Reset Password"} as const)[action];
  return <Dialog open onOpenChange={open=>{if(!open)onClose();}}><DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-lg"><DialogTitle>{title}</DialogTitle><DialogDescription>{count>1?`${count} selected sample users`:user?.username??"New sample user"}</DialogDescription><form className="space-y-3" onSubmit={e=>{e.preventDefault();let values:Record<string,unknown>={};if(action==="edit"||action==="add"){values={name:form["name"]?.trim(),username:form["username"]?.trim()};if(action==="add")values["id"]=form["id"];}if(action==="wallet"||action==="deduct")values["amount"]=Number(form["amount"]);if(action==="plan")values={plan:form["plan"],expiry:form["expiry"]};if(action==="limits")values={daily:Number(form["daily"]),groups:Number(form["groups"]),speed:Number(form["speed"])};const schema=action==="edit"?userSchema.pick({name:true,username:true}):action==="add"?userSchema.pick({id:true,name:true,username:true}):action==="plan"?userSchema.pick({plan:true,expiry:true}):action==="limits"?userSchema.pick({daily:true,groups:true,speed:true}):z.object({amount:z.number().finite().positive().max(10000000)});if(!["delete","sessions","password"].includes(action)){const parsed=schema.safeParse(values);if(!parsed.success){setError(parsed.error.issues[0]?.message??"Invalid value");return;}}onSubmit(values);}}>
    {(action==="add"||action==="edit")&&<>{action==="add"&&field("id","Telegram ID","text",20)}{field("name","Full Name")}{field("username","Username (@username)","text",33)}</>}
    {(action==="wallet"||action==="deduct")&&field("amount","Amount (₹)","number")}
    {action==="plan"&&<><label className="block text-sm">Plan<select className={`${inputClass} mt-1`} value={form["plan"]} onChange={e=>setForm(prev=>({...prev,plan:e.target.value}))}>{plans.map(p=><option key={p}>{p}</option>)}</select></label>{field("expiry","Expiry Date","date")}<Button type="button" variant="outline" size="sm" onClick={()=>setForm(prev=>({...prev,expiry:new Date(Date.now()-86400000).toISOString().slice(0,10)}))}><CalendarDays/>Expire Now</Button></>}
    {action==="limits"&&<>{field("daily","Daily Messages","number")}{field("groups","Group Limit","number")}{field("speed","Speed (messages / sec)","number")}</>}
    {action==="delete"&&<p className="text-sm text-destructive">Delete this sample user? This cannot be undone until the page is reopened.</p>}
    {(action==="sessions"||action==="password")&&<p className="text-sm text-gold">Telegram accounts and user login are not connected. No real credentials or sessions can be reset.</p>}
    {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}<div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" className={action==="delete"?"":"btn-glow"} variant={action==="delete"?"destructive":"default"}>{action==="delete"?"Delete":action==="sessions"||action==="password"?"Close":"Save"}</Button></div>
  </form></DialogContent></Dialog>;
}
