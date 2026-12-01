import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Wallet, Crown, Bell, User, Plus, Clock, CreditCard, ArrowDown, ArrowUp, Check, Send, Info, Headphones, IndianRupee, ArrowRight } from "lucide-react";
import { AppMenu } from "@/components/AppMenu";
import { PayLogo } from "@/components/PayLogo";

export const Route = createFileRoute("/wallet")({
  head: () => ({
    meta: [
      { title: "Wallet & Payments — Yonic Forward Pro" },
      { name: "description", content: "Add balance and view transaction history." },
      { property: "og:title", content: "Wallet & Payments — Yonic Forward Pro" },
      { property: "og:description", content: "Add balance and view transaction history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: WalletPage,
});

const AMOUNTS = [99, 199, 499, 999, 2499, 4999];
import { useWallet, requestDeposit, ME } from "@/lib/wallet-store";
import { useMe } from "@/lib/api-client";
const GW: Record<string, string> = { "UPI / Bank Transfer": "UPI (Auto)", "USDT (TRC20)": "USDT (TRC20)", "USDT (BEP20)": "USDT (BEP20)" };
const METHODS = [
  { n: "Telegram Stars", d: "Pay via Telegram Stars (Instant)" }, { n: "TON (Toncoin)", d: "Crypto Payment (Fast & Low Fee)" },
  { n: "USDT (TRC20)", d: "Stablecoin (TRON Network)" }, { n: "USDT (BEP20)", d: "Stablecoin (BNB Smart Chain)" },
  { n: "UPI / Bank Transfer", d: "Pay via UPI, PhonePe, GPay, Bank" },
];
const inr = (n: number) => `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;

function WalletPage() {
  const [tab, setTab] = useState("My Wallet");
  const [amt, setAmt] = useState(999);
  const [custom, setCustom] = useState("");
  const [method, setMethod] = useState("Telegram Stars");
  const [notice, setNotice] = useState("");
  const w = useWallet();
  const me = useMe();
  const balance = me.data ? me.data.wallet.balance : (w.balances[ME] ?? 0);
  const myTx = w.txs.filter(t => t.user === ME);
  const box = "glass rounded-2xl p-3";
  const addNow = () => {
    const v = custom ? Number(custom) : amt;
    if (!v || v < 1) return setNotice("Enter a valid amount");
    try { requestDeposit(ME, v, GW[method] ?? "UPI (Auto)"); setNotice(`${inr(v)} request sent — balance updates after owner approval (sample, no real payment)`); }
    catch (e) { setNotice(e instanceof Error ? e.message : "Request failed"); }
  };

  return (
    <main className="min-h-screen bg-app px-3 py-4 text-foreground">
      <div className="mx-auto max-w-md space-y-4">
        <header className="flex items-center gap-3">
          <AppMenu />
          <Wallet className="size-9 shrink-0" />
          <div className="min-w-0 flex-1"><h1 className="truncate text-lg font-black italic">Wallet & Payments</h1><p className="truncate text-[10px] text-muted-foreground">Add Balance, Manage Funds & View History</p></div>
          <span className="flex items-center gap-1 rounded-full border border-gold px-2 py-1 text-xs font-bold"><Crown className="size-4 text-gold" /> PRO</span>
          <Bell className="size-5 shrink-0" /><User className="size-5 shrink-0" />
        </header>

        <nav className="flex gap-1.5 overflow-x-auto">
          {([["My Wallet", Wallet], ["Add Balance", Plus], ["Transactions", Clock], ["Payment Methods", CreditCard]] as const).map(([k, I]) => (
            <button key={k} onClick={() => setTab(k)} className={`flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-[11px] ${tab === k ? "btn-glow" : "glass"}`}><I className="size-4" />{k}</button>
          ))}
        </nav>

        <div className="grid grid-cols-3 gap-2">
          {[{ l: "Wallet Balance", v: balance, I: Wallet, c: "border-sky-400" }, { l: "Total Added", v: 12000, I: ArrowDown, c: "border-success" }, { l: "Total Spent", v: 7150, I: ArrowUp, c: "border-destructive" }].map(({ l, v, I, c }) => (
            <div key={l} className={`glass flex items-center gap-2 rounded-2xl border p-2.5 ${c}`}><I className="size-7 shrink-0" /><div className="min-w-0"><p className="text-[10px] text-muted-foreground">{l}</p><p className="truncate text-base font-black">{inr(v)}</p></div></div>
          ))}
        </div>

        <section className={box}>
          <p className="mb-2 flex items-center gap-1.5 font-semibold"><Plus className="size-4" /> Add Balance</p>
          <p className="mb-1 text-xs">Select Amount (₹)</p>
          <div className="grid grid-cols-3 gap-1.5">{AMOUNTS.map((a) => (
            <button key={a} onClick={() => { setAmt(a); setCustom(""); }} className={`flex items-center justify-center gap-1 rounded-xl py-2 text-sm font-bold ${amt === a && !custom ? "btn-glow" : "border border-border"}`}>₹{a.toLocaleString("en-IN")}{amt === a && !custom && <Check className="size-3.5" />}</button>
          ))}</div>
          <p className="mb-1 mt-2 text-xs">Custom Amount</p>
          <label className="flex items-center gap-1 rounded-xl border border-border bg-input px-2"><IndianRupee className="size-4" /><input aria-label="Custom Amount" inputMode="numeric" value={custom} onChange={(e) => setCustom(e.target.value.replace(/\D/g, ""))} placeholder="Enter amount..." className="w-full bg-transparent py-2 text-xs outline-hidden" /></label>
          <button onClick={addNow} className="btn-glow mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold"><Wallet className="size-4" />Add Balance Now <ArrowRight className="size-4" /></button>
        </section>

        <section className={box}>
          <p className="mb-2 flex items-center gap-1.5 font-semibold"><CreditCard className="size-4" /> Choose Payment Method</p>
          <div className="space-y-1.5">{METHODS.map(({ n, d }) => (
            <button key={n} onClick={() => setMethod(n)} className={`flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left ${method === n ? "btn-glow" : "border border-border"}`}>
              <PayLogo name={n} />
              <span className="min-w-0 flex-1"><span className="block text-xs font-semibold">{n}</span><span className="block text-[10px] text-muted-foreground">{d}</span></span>
              <span className={`grid size-5 place-items-center rounded-full border ${method === n ? "bg-white text-primary" : ""}`}>{method === n && <Check className="size-3.5" />}</span>
            </button>
          ))}</div>
        </section>


        {notice && <p role="status" className="glass rounded-xl p-2 text-center text-xs text-gold">{notice}</p>}

        <section className={box}>
          <p className="mb-2 flex items-center gap-1.5 font-semibold"><Clock className="size-4" /> Recent Transactions</p>
          <table className="w-full text-[10px]">
            <thead><tr className="border-b border-border text-left"><th className="py-1">Type</th><th>Amount</th><th>Method</th><th>Status</th><th>Date & Time</th></tr></thead>
            <tbody>{myTx.map((x) => (
              <tr key={x.id} className="border-b border-border/50">
                <td className="py-1.5">{x.type}</td>
                <td className={x.amount > 0 ? "text-success" : "text-destructive"}>{x.amount > 0 ? "+" : "−"}{inr(Math.abs(x.amount))}</td>
                <td>{x.gateway}</td>
                <td><span className={`rounded-full px-1.5 ${x.status === "Success" ? "bg-success/20 text-success" : x.status === "Pending" ? "bg-gold/20 text-gold" : "bg-destructive/20 text-destructive"}`}>{x.status}</span></td>
                <td>{x.date}</td>
              </tr>
            ))}</tbody>
          </table>
        </section>

        <div>
          <section className={box}>
            <p className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold"><Info className="size-4" /> Payment Info</p>
            {["Instant Balance Update", "Multiple Payment Methods", "Secure & Encrypted Payments", "24×7 Payment Support"].map((t) => <p key={t} className="flex items-center gap-1 text-[10px]"><Check className="size-3.5 shrink-0 text-success" />{t}</p>)}
          </section>
        </div>

        <section className={`${box} text-center`}>
          <p className="flex items-center justify-center gap-1.5 font-semibold"><Headphones className="size-4" /> Need Help?</p>
          <p className="my-1 text-xs text-muted-foreground">Payment Issue?</p>
          <button onClick={() => setNotice("Support contact is not set up yet")} className="btn-glow inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold"><Send className="size-4" />Contact Support</button>
        </section>
      </div>
    </main>
  );
}
