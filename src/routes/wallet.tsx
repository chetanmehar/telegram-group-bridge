import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Wallet, Crown, Bell, User, Plus, Upload, Clock, CreditCard, ArrowDown, ArrowUp, Landmark, Check, Send, Info, ShieldCheck, Headphones, IndianRupee, ArrowRight } from "lucide-react";
import { AppMenu } from "@/components/AppMenu";
import { PayLogo } from "@/components/PayLogo";

export const Route = createFileRoute("/wallet")({
  head: () => ({
    meta: [
      { title: "Wallet & Payments — Yonic Forward Pro" },
      { name: "description", content: "Add balance, withdraw funds and view transaction history." },
      { property: "og:title", content: "Wallet & Payments — Yonic Forward Pro" },
      { property: "og:description", content: "Add balance, withdraw funds and view transaction history." },
    ],
  }),
  component: WalletPage,
});

const AMOUNTS = [99, 199, 499, 999, 2499, 4999];
const METHODS = [
  { n: "Telegram Stars", d: "Pay via Telegram Stars (Instant)" }, { n: "TON (Toncoin)", d: "Crypto Payment (Fast & Low Fee)" },
  { n: "USDT (TRC20)", d: "Stablecoin (TRON Network)" }, { n: "USDT (BEP20)", d: "Stablecoin (BNB Smart Chain)" },
  { n: "UPI / Bank Transfer", d: "Pay via UPI, PhonePe, GPay, Bank" },
];
const TX = [
  { t: "Add Balance", a: 999, m: "UPI", d: "08 Nov 2026, 02:14 PM" }, { t: "Plan Purchase", a: -499, m: "Wallet", d: "06 Nov 2026, 11:20 AM" },
  { t: "Add Balance", a: 2499, m: "Stars", d: "05 Nov 2026, 09:35 PM" }, { t: "Forwarding", a: -150, m: "Wallet", d: "05 Nov 2026, 07:10 PM" },
  { t: "Plan Purchase", a: -199, m: "Wallet", d: "04 Nov 2026, 04:22 PM" },
];
const inr = (n: number) => `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;

function WalletPage() {
  const [tab, setTab] = useState("My Wallet");
  const [amt, setAmt] = useState(999);
  const [custom, setCustom] = useState("");
  const [method, setMethod] = useState("Telegram Stars");
  const [wAmt, setWAmt] = useState("");
  const [wMethod, setWMethod] = useState("USDT (TRC20)");
  const [notice, setNotice] = useState("");
  const balance = 4850;
  const box = "glass rounded-2xl p-3";
  const addNow = () => {
    const v = custom ? Number(custom) : amt;
    if (!v || v < 1) return setNotice("Enter a valid amount");
    setNotice(`${inr(v)} via ${method}: payment is not connected yet`);
  };
  const withdraw = () => {
    const v = Number(wAmt);
    if (!v || v < 200) return setNotice("Minimum withdraw is ₹200");
    if (v > balance) return setNotice("Amount is more than your wallet balance");
    setNotice("Withdrawals are not connected yet");
  };

  return (
    <main className="min-h-screen bg-app px-3 py-4 text-foreground">
      <div className="mx-auto max-w-md space-y-4">
        <header className="flex items-center gap-3">
          <AppMenu />
          <Wallet className="size-9 shrink-0" />
          <div className="min-w-0 flex-1"><h1 className="truncate text-lg font-black italic">Wallet & Payments</h1><p className="truncate text-[10px] text-muted-foreground">Add Balance, Manage Funds, View History & Withdraw</p></div>
          <span className="flex items-center gap-1 rounded-full border border-gold px-2 py-1 text-xs font-bold"><Crown className="size-4 text-gold" /> PRO</span>
          <Bell className="size-5 shrink-0" /><User className="size-5 shrink-0" />
        </header>

        <nav className="flex gap-1.5 overflow-x-auto">
          {([["My Wallet", Wallet], ["Add Balance", Plus], ["Withdraw", Upload], ["Transactions", Clock], ["Payment Methods", CreditCard]] as const).map(([k, I]) => (
            <button key={k} onClick={() => setTab(k)} className={`flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-[11px] ${tab === k ? "btn-glow" : "glass"}`}><I className="size-4" />{k}</button>
          ))}
        </nav>

        <div className="grid grid-cols-2 gap-2">
          {[{ l: "Wallet Balance", v: balance, I: Wallet, c: "border-sky-400" }, { l: "Total Added", v: 12000, I: ArrowDown, c: "border-success" }, { l: "Total Spent", v: 7150, I: ArrowUp, c: "border-destructive" }, { l: "Total Withdrawn", v: 0, I: Landmark, c: "border-primary" }].map(({ l, v, I, c }) => (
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

        <section className={box}>
          <p className="mb-2 flex items-center gap-1.5 font-semibold"><Upload className="size-4" /> Withdraw Funds</p>
          <p className="mb-1 text-xs">Withdraw Amount (₹)</p>
          <label className="flex items-center gap-1 rounded-xl border border-border bg-input px-2"><IndianRupee className="size-4" /><input aria-label="Withdraw Amount" inputMode="numeric" value={wAmt} onChange={(e) => setWAmt(e.target.value.replace(/\D/g, ""))} placeholder="Enter amount (Min ₹200)" className="w-full bg-transparent py-2 text-xs outline-hidden" /><button onClick={() => setWAmt(String(balance))} className="btn-glow rounded-md px-2 text-[10px]">Max</button></label>
          <p className="mb-1 mt-2 text-xs">Withdraw Method</p>
          <div className="flex items-center gap-2"><PayLogo name={wMethod} size={30} /><select aria-label="Withdraw Method" value={wMethod} onChange={(e) => setWMethod(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-border bg-input px-2 py-2 text-xs">{["USDT (TRC20)", "USDT (BEP20)"].map((m) => <option key={m}>{m}</option>)}</select></div>
          <button onClick={withdraw} className="btn-glow mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold"><Send className="size-4" />Request Withdraw</button>
        </section>

        {notice && <p role="status" className="glass rounded-xl p-2 text-center text-xs text-gold">{notice}</p>}

        <section className={box}>
          <p className="mb-2 flex items-center gap-1.5 font-semibold"><Clock className="size-4" /> Recent Transactions</p>
          <table className="w-full text-[10px]">
            <thead><tr className="border-b border-border text-left"><th className="py-1">Type</th><th>Amount</th><th>Method</th><th>Status</th><th>Date & Time</th></tr></thead>
            <tbody>{TX.map((x, i) => (
              <tr key={i} className="border-b border-border/50">
                <td className="py-1.5">{x.a > 0 ? "+ " : "− "}{x.t}</td>
                <td className={x.a > 0 ? "text-success" : "text-destructive"}>{x.a > 0 ? "+" : "−"}{inr(Math.abs(x.a))}</td>
                <td>{x.m}</td>
                <td><span className="rounded-full bg-success/20 px-1.5 text-success">✓ Success</span></td>
                <td>{x.d}</td>
              </tr>
            ))}</tbody>
          </table>
        </section>

        <div className="grid grid-cols-2 gap-2">
          <section className={box}>
            <p className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold"><Info className="size-4" /> Payment Info</p>
            {["Instant Balance Update", "Multiple Payment Methods", "Secure & Encrypted Payments", "24×7 Payment Support"].map((t) => <p key={t} className="flex items-center gap-1 text-[10px]"><Check className="size-3.5 shrink-0 text-success" />{t}</p>)}
          </section>
          <section className={box}>
            <p className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold"><ShieldCheck className="size-4" /> Withdraw Rules</p>
            {["Minimum Withdraw: ₹200", "Processing Time: 5 – 30 Minutes", "Methods: USDT (TRC20/BEP20)", "Only Verified Users Can Withdraw"].map((t) => <p key={t} className="flex items-center gap-1 text-[10px]"><Check className="size-3.5 shrink-0 text-success" />{t}</p>)}
          </section>
        </div>

        <section className={`${box} text-center`}>
          <p className="flex items-center justify-center gap-1.5 font-semibold"><Headphones className="size-4" /> Need Help?</p>
          <p className="my-1 text-xs text-muted-foreground">Payment or Withdraw Issue?</p>
          <button onClick={() => setNotice("Support contact is not set up yet")} className="btn-glow inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold"><Send className="size-4" />Contact Support</button>
        </section>
      </div>
    </main>
  );
}
