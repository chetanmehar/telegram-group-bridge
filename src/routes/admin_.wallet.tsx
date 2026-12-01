import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Wallet, ArrowDown, RefreshCw, CheckCircle2, XCircle, Search, Download, Plus, Trash2, Pencil, Check, X, SlidersHorizontal, CreditCard, BarChart3, List } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useWallet, adjustUserBalance, decideDeposit, saveGateway, toggleGateway, deleteGateway, txCsv, type TxStatus } from "@/lib/wallet-store";
import { downloadFile } from "@/lib/admin-demo";

export const Route = createFileRoute("/admin_/wallet")({
  head: () => ({ meta: [
    { title: "Wallet & Payments Manager — Yonic Forward Pro Admin" },
    { name: "description", content: "Manage user wallets, deposits, gateways and payment reports." },
    { property: "og:title", content: "Wallet & Payments Manager — Yonic Forward Pro Admin" },
    { property: "og:description", content: "Manage user wallets, deposits, gateways and payment reports." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: WalletManager,
});

type View = "Transactions" | "Deposits" | "Requests" | "Manual Adjust" | "Gateways" | "Reports";
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const badge: Record<TxStatus, string> = { Success: "bg-success/30 text-success", Pending: "bg-gold/30 text-gold", Failed: "bg-destructive/30 text-destructive", Rejected: "bg-destructive/30 text-destructive" };
const inputC = "glass w-full rounded-lg px-2 py-1.5 text-sm";

function WalletManager() {
  const w = useWallet();
  const [view, setView] = useState<View>("Transactions"); const [q, setQ] = useState(""); const [st, setSt] = useState("All");
  const [user, setUser] = useState(Object.keys(w.balances)[0] ?? ""); const [amt, setAmt] = useState(""); const [deduct, setDeduct] = useState(false);
  const [gw, setGw] = useState<{ id?: string; name: string; detail: string }>({ name: "", detail: "" }); const [msg, setMsg] = useState("");
  const err = (e: unknown) => setMsg(e instanceof z.ZodError ? e.issues[0]?.message ?? "Invalid" : e instanceof Error ? e.message : "Failed");
  const pending = w.txs.filter(t => t.status === "Pending");
  const deposits = w.txs.filter(t => t.type === "Deposit" && t.status === "Success").reduce((s, t) => s + t.amount, 0);
  const list = w.txs.filter(t => (view !== "Deposits" || t.type === "Deposit") && (view !== "Requests" || t.status === "Pending") && (st === "All" || t.status === st) && `${t.id} ${t.user} ${t.gateway}`.toLowerCase().includes(q.toLowerCase()));
  const update = () => { try { adjustUserBalance(user, Number(amt), deduct); setMsg(`${user} balance ${deduct ? "deducted" : "added"} — their Mini App wallet shows it now`); setAmt(""); } catch (e) { err(e); } };
  const decide = (id: string, ok: boolean) => { try { decideDeposit(id, ok); setMsg(`${id} ${ok ? "approved — wallet credited" : "rejected"}`); } catch (e) { err(e); } };
  const stats = [
    { l: "Total Wallet Balance", v: inr(Object.values(w.balances).reduce((a, b) => a + b, 0)), I: Wallet, k: "stat-blue" }, { l: "Total Deposits", v: inr(deposits), I: ArrowDown, k: "stat-green" },
    { l: "Pending Requests", v: `${inr(pending.reduce((s, t) => s + t.amount, 0))} (${pending.length})`, I: RefreshCw, k: "stat-gold" },
    { l: "Successful Txn", v: w.txs.filter(t => t.status === "Success").length, I: CheckCircle2, k: "stat-purple" }, { l: "Failed Txn", v: w.txs.filter(t => t.status === "Failed" || t.status === "Rejected").length, I: XCircle, k: "stat-red" },
  ];
  const tabs: [View, typeof List][] = [["Transactions", List], ["Deposits", ArrowDown], ["Requests", RefreshCw], ["Manual Adjust", SlidersHorizontal], ["Gateways", CreditCard], ["Reports", BarChart3]];
  const byGw = Object.entries(w.txs.filter(t => t.status === "Success" && t.amount > 0).reduce<Record<string, number>>((m, t) => ({ ...m, [t.gateway]: (m[t.gateway] ?? 0) + t.amount }), {}));
  return (
    <AdminShell>
      <section className="glass rounded-xl border-primary p-4"><h1 className="flex items-center gap-2 text-2xl font-extrabold italic"><Wallet className="size-8 text-gold" />Wallet & Payments Manager</h1><p className="text-sm text-muted-foreground">Manage user wallets, deposits, gateways and payment settings. Sample data · changes show in the Mini App wallet right away but reset on reload. No real money moves.</p></section>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">{stats.map(s => <div key={s.l} className="glass flex items-center gap-3 rounded-xl p-3"><div className={`${s.k} grid size-11 shrink-0 place-items-center rounded-xl border`}><s.I className="size-5" /></div><div className="min-w-0"><p className="truncate text-xs">{s.l}</p><p className="truncate text-lg font-bold">{s.v}</p></div></div>)}</div>
      <nav className="flex flex-wrap gap-2">{tabs.map(([k, I]) => <button key={k} onClick={() => setView(k)} className={`flex items-center gap-1 rounded-lg px-3 py-2 text-sm ${view === k ? "btn-glow" : "glass"}`}><I className="size-4" />{k}{k === "Requests" ? ` (${pending.length})` : ""}</button>)}</nav>
      {msg && <p role="status" className="rounded-lg border border-success p-2 text-sm">{msg}</p>}
      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="glass min-w-0 rounded-xl p-3">
          {(view === "Transactions" || view === "Deposits" || view === "Requests") && <>
            <div className="mb-3 flex flex-wrap gap-2">
              <label className="glass flex min-w-0 flex-1 items-center gap-2 rounded-lg px-3"><Search className="size-4" /><input aria-label="Search transactions" value={q} onChange={e => setQ(e.target.value)} placeholder="Search by Txn ID, user, gateway…" className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-hidden" /></label>
              <select aria-label="Status filter" value={st} onChange={e => setSt(e.target.value)} className="glass rounded-lg px-2 text-sm">{["All", "Pending", "Success", "Failed", "Rejected"].map(s => <option key={s}>{s}</option>)}</select>
              <button className="glass flex items-center gap-1 rounded-lg px-3 text-sm" onClick={() => downloadFile(new Blob([txCsv(list)], { type: "text/csv;charset=utf-8" }), "transactions.csv")}><Download className="size-4" />CSV</button>
            </div>
            <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
              <thead><tr className="border-b border-border text-xs text-muted-foreground"><th className="p-2">Txn ID</th><th>User</th><th>Type</th><th>Amount</th><th>Gateway</th><th>Status</th><th>Date & Time</th><th>Actions</th></tr></thead>
              <tbody>{list.map(t => <tr key={t.id} className="border-b border-border/60">
                <td className="p-2 text-xs">{t.id}</td><td>{t.user}</td><td className="text-xs">{t.type}</td><td className={`font-bold ${t.amount < 0 ? "text-destructive" : ""}`}>{t.amount < 0 ? "−" : ""}{inr(Math.abs(t.amount))}</td><td className="text-xs">{t.gateway}</td>
                <td><span className={`rounded-full px-2 py-0.5 text-xs ${badge[t.status]}`}>{t.status}</span></td><td className="text-xs">{t.date}</td>
                <td>{t.status === "Pending" && t.type === "Deposit" ? <div className="flex gap-1"><button aria-label={`Approve ${t.id}`} className="rounded bg-success/40 p-1.5" onClick={() => decide(t.id, true)}><Check className="size-4" /></button><button aria-label={`Reject ${t.id}`} className="rounded bg-destructive/40 p-1.5" onClick={() => decide(t.id, false)}><X className="size-4" /></button></div> : "—"}</td>
              </tr>)}</tbody></table>{!list.length && <p className="p-3 text-sm text-muted-foreground">No transactions found</p>}</div>
          </>}
          {view === "Manual Adjust" && <div className="space-y-2 text-sm"><h2 className="font-bold">All User Balances</h2>{Object.entries(w.balances).map(([u, b]) => <button key={u} onClick={() => setUser(u)} className={`flex w-full justify-between rounded-lg px-3 py-2 ${user === u ? "btn-glow" : "glass"}`}><span>{u}</span><b>{inr(b)}</b></button>)}</div>}
          {view === "Gateways" && <div className="space-y-2 text-sm"><h2 className="font-bold">Payment Gateways</h2>
            {w.gateways.map(g => <div key={g.id} className="glass grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg px-3 py-2"><div className="min-w-0"><p className="truncate font-semibold">{g.name}</p><p className="truncate text-xs text-muted-foreground">{g.detail}</p></div>
              <div className="flex items-center gap-1"><button onClick={() => toggleGateway(g.id)} className={`rounded-full px-2 py-0.5 text-xs ${g.active ? "bg-success/30 text-success" : "bg-muted text-muted-foreground"}`}>{g.active ? "ON" : "OFF"}</button><button aria-label={`Edit ${g.name}`} className="glass rounded p-1.5" onClick={() => setGw(g)}><Pencil className="size-4" /></button><button aria-label={`Delete ${g.name}`} className="rounded bg-destructive/40 p-1.5" onClick={() => deleteGateway(g.id)}><Trash2 className="size-4" /></button></div></div>)}
            <div className="glass space-y-2 rounded-lg p-3"><p className="font-semibold">{gw.id ? "Edit Gateway" : "Add New Gateway"}</p><label className="block text-xs">Name<input className={inputC} value={gw.name} onChange={e => setGw(g => ({ ...g, name: e.target.value }))} /></label><label className="block text-xs">Details (UPI ID / wallet / account)<input className={inputC} value={gw.detail} onChange={e => setGw(g => ({ ...g, detail: e.target.value }))} /></label>
              <button className="btn-glow flex items-center gap-1 rounded-lg px-3 py-2" onClick={() => { try { saveGateway(gw); setGw({ name: "", detail: "" }); setMsg("Gateway saved"); } catch (e) { err(e); } }}><Plus className="size-4" />Save Gateway</button></div></div>}
          {view === "Reports" && <div className="space-y-2 text-sm"><h2 className="font-bold">Successful payments by gateway</h2>{byGw.map(([g, v]) => <div key={g} className="flex justify-between border-b border-border py-1"><span>{g}</span><b>{inr(v)}</b></div>)}
            <button className="btn-glow mt-2 flex items-center gap-1 rounded-lg px-3 py-2" onClick={() => downloadFile(new Blob([txCsv(w.txs)], { type: "text/csv;charset=utf-8" }), "payment-report.csv")}><Download className="size-4" />Export Full Report (CSV)</button></div>}
        </section>
        <section className="glass h-fit space-y-2 rounded-xl p-3">
          <h2 className="text-lg font-bold">User Balance Control</h2>
          <label className="block text-xs">User<select className={inputC} value={user} onChange={e => setUser(e.target.value)}>{Object.keys(w.balances).map(u => <option key={u} value={u}>{u}</option>)}</select></label>
          <p className="text-sm">Current balance: <b>{inr(w.balances[user] ?? 0)}</b></p>
          <label className="block text-xs">Amount (₹) *<input type="number" className={inputC} value={amt} onChange={e => setAmt(e.target.value)} placeholder="0" /></label>
          <div className="flex gap-4 text-sm"><label className="flex items-center gap-1"><input type="radio" checked={!deduct} onChange={() => setDeduct(false)} />Add Balance</label><label className="flex items-center gap-1"><input type="radio" checked={deduct} onChange={() => setDeduct(true)} />Deduct Balance</label></div>
          <button className="btn-glow w-full rounded-lg py-2 font-bold" onClick={update}>Update Balance</button>
        </section>
      </div>
    </AdminShell>
  );
}
