import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Crown, Layers, Ban, CheckCircle2, IndianRupee, Plus, Pencil, Copy, Trash2, Search, History, RefreshCw, CalendarX, Send, Users, User } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { usePlans, usePlanHistory, savePlan, deletePlans, setPlansActive, duplicatePlan, planRevenue, fmtLimit, featureNames, type Plan } from "@/lib/plan-store";

export const Route = createFileRoute("/admin_/plans")({
  head: () => ({ meta: [
    { title: "Plans & Subscription Manager — Yonic Forward Pro Admin" },
    { name: "description", content: "Create, edit and control subscription plans, prices, limits and features." },
    { property: "og:title", content: "Plans & Subscription Manager — Yonic Forward Pro Admin" },
    { property: "og:description", content: "Create, edit and control subscription plans, prices, limits and features." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: PlansManager,
});

type View = "all" | "active" | "inactive" | "expired" | "history" | "renewals";
const blank = (): Plan => ({ id: crypto.randomUUID(), name: "", price: 0, validity: 30, daily: 1000, groups: 100, accounts: 5, features: [], active: true, subscribers: 0 });
const expired = [["@PriyaS", "Free → Basic", "2026-11-28"], ["@NeelG", "Pro", "2026-11-25"], ["@AmanR", "Basic", "2026-11-20"]];
const renewals = [["@Arjun", "Pro", "2026-12-22"], ["@RohanV", "Basic", "2026-12-08"], ["@KabirP", "Ultra", "2027-01-07"]];
const inputC = "glass w-full rounded-lg px-2 py-1.5 text-sm";

function PlansManager() {
  const plans = usePlans(); const hist = usePlanHistory();
  const [view, setView] = useState<View>("all"); const [q, setQ] = useState("");
  const [sel, setSel] = useState<string[]>([]); const [form, setForm] = useState<Plan>(() => blank());
  const [editing, setEditing] = useState(false); const [msg, setMsg] = useState("");
  const list = plans.filter(p => (view !== "active" || p.active) && (view !== "inactive" || !p.active) && p.name.toLowerCase().includes(q.toLowerCase()));
  const num = (k: "price" | "validity" | "daily" | "groups" | "accounts") => ({ value: String(form[k]), onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, [k]: Number(e.target.value) })) });
  const save = () => {
    try { savePlan(form); setMsg(`${form.name} saved — the Mini App Plans page shows it now`); setForm(blank()); setEditing(false); }
    catch (e) { setMsg(e instanceof z.ZodError ? e.issues[0]?.message ?? "Invalid plan" : e instanceof Error ? e.message : "Could not save"); }
  };
  const bulk = (a: string) => { if (!sel.length) { setMsg("Select at least one plan"); return; } if (a === "on") setPlansActive(sel, true); if (a === "off") setPlansActive(sel, false); if (a === "del") deletePlans(sel); setSel([]); };
  const stats = [
    { l: "Total Plans", v: plans.length, I: Layers, k: "stat-blue" }, { l: "Active Plans", v: plans.filter(p => p.active).length, I: CheckCircle2, k: "stat-green" },
    { l: "Inactive Plans", v: plans.filter(p => !p.active).length, I: Ban, k: "stat-red" }, { l: "Total Subscribers", v: plans.reduce((s, p) => s + p.subscribers, 0).toLocaleString("en-IN"), I: Crown, k: "stat-gold" },
    { l: "Total Plan Revenue", v: `₹${planRevenue(plans).toLocaleString("en-IN")}`, I: IndianRupee, k: "stat-pink" },
  ];
  const tabs: [View, string][] = [["all", `All Plans (${plans.length})`], ["active", "Active Plans"], ["inactive", "Inactive Plans"], ["expired", "Expired Users"], ["history", "Plan History"], ["renewals", "Renewals"]];
  return (
    <AdminShell>
      <section className="glass rounded-xl border-primary p-4"><h1 className="flex items-center gap-2 text-2xl font-extrabold italic"><Crown className="size-8 text-gold" fill="currentColor" />Plans & Subscription Manager</h1><p className="text-sm text-muted-foreground">Create, edit, delete and control all subscription plans, prices, limits and features. Sample data · changes show in the Mini App right away but reset on reload.</p></section>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">{stats.map(s => <div key={s.l} className="glass flex items-center gap-3 rounded-xl p-3"><div className={`${s.k} grid size-11 shrink-0 place-items-center rounded-xl border`}><s.I className="size-5" /></div><div className="min-w-0"><p className="truncate text-xs">{s.l}</p><p className="truncate text-lg font-bold">{s.v}</p></div></div>)}</div>
      <nav className="flex flex-wrap gap-2">{tabs.map(([k, l]) => <button key={k} onClick={() => setView(k)} className={`rounded-lg px-3 py-2 text-sm ${view === k ? "btn-glow" : "glass"}`}>{l}</button>)}</nav>
      {msg && <p role="status" className="rounded-lg border border-success p-2 text-sm">{msg}</p>}
      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="glass min-w-0 rounded-xl p-3">
          {(view === "all" || view === "active" || view === "inactive") && <>
            <div className="mb-3 flex flex-wrap gap-2">
              <button className="btn-glow flex items-center gap-1 rounded-lg px-3 py-2 text-sm" onClick={() => { setForm(blank()); setEditing(false); }}><Plus className="size-4" />Create New Plan</button>
              <select aria-label="Bulk actions" className="glass rounded-lg px-2 text-sm" value="" onChange={e => bulk(e.target.value)}><option value="">Bulk Actions</option><option value="on">Activate selected</option><option value="off">Deactivate selected</option><option value="del">Delete selected</option></select>
              <label className="glass flex min-w-0 flex-1 items-center gap-2 rounded-lg px-3"><Search className="size-4" /><input aria-label="Search plan" value={q} onChange={e => setQ(e.target.value)} placeholder="Search plan by name…" className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-hidden" /></label>
            </div>
            <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
              <thead><tr className="border-b border-border text-xs text-muted-foreground"><th className="p-2"><input type="checkbox" aria-label="Select all plans" checked={list.length > 0 && list.every(p => sel.includes(p.id))} onChange={e => setSel(e.target.checked ? list.map(p => p.id) : [])} /></th><th>Plan Name</th><th>Price</th><th>Validity</th><th>Limits (Per Day)</th><th>Users</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>{list.map(p => <tr key={p.id} className="border-b border-border/60">
                <td className="p-2"><input type="checkbox" aria-label={`Select ${p.name}`} checked={sel.includes(p.id)} onChange={e => setSel(s => e.target.checked ? [...s, p.id] : s.filter(x => x !== p.id))} /></td>
                <td className="font-bold"><Crown className="mr-1 inline size-4 text-gold" />{p.name}</td><td className="font-bold">₹{p.price.toLocaleString("en-IN")}</td><td>{p.validity} Days</td>
                <td className="text-xs"><p><Send className="mr-1 inline size-3" />{fmtLimit(p.daily)} Forwards</p><p><Users className="mr-1 inline size-3" />{fmtLimit(p.groups)} Groups</p><p><User className="mr-1 inline size-3" />{fmtLimit(p.accounts)} Accounts</p></td>
                <td>{p.subscribers.toLocaleString("en-IN")}</td>
                <td><button onClick={() => setPlansActive([p.id], !p.active)} className={`rounded-full px-2 py-0.5 text-xs ${p.active ? "bg-success/30 text-success" : "bg-destructive/30 text-destructive"}`}>{p.active ? "Active" : "Inactive"}</button></td>
                <td><div className="flex gap-1"><button aria-label={`Edit ${p.name}`} className="glass rounded p-1.5" onClick={() => { setForm(p); setEditing(true); }}><Pencil className="size-4" /></button><button aria-label={`Duplicate ${p.name}`} className="glass rounded p-1.5" onClick={() => duplicatePlan(p.id)}><Copy className="size-4" /></button><button aria-label={`Delete ${p.name}`} className="rounded bg-destructive/40 p-1.5" onClick={() => deletePlans([p.id])}><Trash2 className="size-4" /></button></div></td>
              </tr>)}</tbody></table>{!list.length && <p className="p-3 text-sm text-muted-foreground">No plans found</p>}</div>
          </>}
          {view === "history" && <ul className="space-y-2 text-sm"><h2 className="flex items-center gap-2 font-bold"><History className="size-4" />Plan History</h2>{hist.map(h => <li key={h.id} className="flex justify-between gap-2 border-b border-border py-1"><span>{h.text}</span><span className="text-xs text-muted-foreground">{h.time}</span></li>)}</ul>}
          {(view === "expired" || view === "renewals") && <div className="text-sm"><h2 className="mb-2 flex items-center gap-2 font-bold">{view === "expired" ? <><CalendarX className="size-4" />Expired Users</> : <><RefreshCw className="size-4" />Upcoming Renewals</>}</h2>
            {(view === "expired" ? expired : renewals).map(([u, p, d]) => <div key={u} className="grid grid-cols-3 border-b border-border py-2"><span>{u}</span><span>{p}</span><span>{d}</span></div>)}
            <p className="mt-2 text-xs text-muted-foreground">Sample subscribers. Manage individual users in <Link to="/users" className="underline">Users Management</Link>.</p></div>}
        </section>
        <section className="glass space-y-2 rounded-xl p-3">
          <h2 className="flex items-center gap-2 text-lg font-bold"><Crown className="size-5 text-gold" />{editing ? "Edit Plan" : "Create Plan"}</h2>
          <label className="block text-xs">Plan Name *<input className={inputC} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></label>
          <div className="grid grid-cols-2 gap-2"><label className="text-xs">Price (₹) *<input type="number" className={inputC} {...num("price")} /></label><label className="text-xs">Validity (Days) *<input type="number" className={inputC} {...num("validity")} /></label></div>
          <div className="grid grid-cols-3 gap-2"><label className="text-xs">Forward Limit / day<input type="number" className={inputC} {...num("daily")} /></label><label className="text-xs">Group Limit<input type="number" className={inputC} {...num("groups")} /></label><label className="text-xs">Account Limit<input type="number" className={inputC} {...num("accounts")} /></label></div>
          <p className="pt-1 text-sm font-bold">Plan Features</p>
          {featureNames.map(f => <label key={f} className="glass flex items-center justify-between rounded-lg px-3 py-2 text-sm">{f}<input type="checkbox" checked={form.features.includes(f)} onChange={e => setForm(p => ({ ...p, features: e.target.checked ? [...p.features, f] : p.features.filter(x => x !== f) }))} /></label>)}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.active} onChange={e => setForm(f => ({ ...f, active: e.target.checked }))} />Plan active</label>
          <div className="grid grid-cols-2 gap-2 pt-1"><button className="btn-glow rounded-lg py-2 font-bold" onClick={save}>Save Plan</button><button className="glass rounded-lg py-2" onClick={() => { setForm(blank()); setEditing(false); }}>Cancel</button></div>
        </section>
      </div>
    </AdminShell>
  );
}
