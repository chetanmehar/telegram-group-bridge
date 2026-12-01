import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Crown, Bell, User, Send, Zap, Gem, Check, X, RefreshCw, Repeat, Ticket, CreditCard, History, FileText } from "lucide-react";
import { AppMenu } from "@/components/AppMenu";
import { PayLogo } from "@/components/PayLogo";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/plans")({
  head: () => ({
    meta: [
      { title: "Plans & Subscription — Yonic Forward Pro" },
      { name: "description", content: "Free, Basic, Pro and Ultra plans with payment options." },
      { property: "og:title", content: "Plans & Subscription — Yonic Forward Pro" },
      { property: "og:description", content: "Free, Basic, Pro and Ultra plans with payment options." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PlansPage,
});

import { usePlans } from "@/lib/plan-store";
const PLANS = [
  { n: "Free", s: "For Basic Use", p: "₹0", per: "/ Forever", I: Send, c: "border-border", f: [["1 Account", 1], ["Up to 10 Groups", 1], ["Normal Speed", 1], ["Basic Forward", 1], ["Scheduler", 0], ["Auto Forward", 0]] },
  { n: "Basic", s: "For Regular Users", p: "₹199", per: "/ Month", I: Zap, c: "border-accent-foreground", f: [["Up to 5 Accounts", 1], ["Up to 1,000 Groups", 1], ["High Speed", 1], ["Scheduler", 1], ["Auto Forward", 1], ["API Access", 0]] },
  { n: "Pro", s: "For Power Users", p: "₹499", per: "/ Month", I: Crown, c: "border-primary", f: [["Up to 50 Accounts", 1], ["Unlimited Groups", 1], ["Ultra Fast Speed", 1], ["Scheduler & Auto Forward", 1], ["Parallel Sending", 1], ["API Access", 1]] },
  { n: "Ultra", s: "For Business / Agency", p: "₹999", per: "/ Month", I: Gem, c: "border-gold", f: [["Unlimited Accounts", 1], ["Unlimited Groups", 1], ["Maximum Speed", 1], ["All Premium Features", 1], ["Priority Support", 1], ["White-label (Custom)", 1]] },
] as const;
const CMP: [string, ...(string | boolean)[]][] = [
  ["Telegram Accounts", "1", "5", "50", "∞"], ["Groups Limit", "10", "1,000", "∞", "∞"], ["Forward Speed", "Normal", "High", "Ultra", "Max"],
  ["Scheduler", false, true, true, true], ["Auto Forward", false, true, true, true], ["Parallel Sending", false, false, true, true],
  ["API Access", false, false, true, true], ["Priority Support", false, false, true, true],
];
const PAY = ["Telegram Stars", "TON (Toncoin)", "USDT (TRC20)", "USDT (BEP20)", "UPI / Card", "Crypto (Other)"];

function PlansPage() {
  const live = usePlans();
  const [tab, setTab] = useState("All Plans");
  const [current, setCurrent] = useState("Free");
  const [pay, setPay] = useState(PAY[0]);
  const [promo, setPromo] = useState("");
  const [renew, setRenew] = useState(true);
  const [notice, setNotice] = useState("");
  const choose = (n: string) => setNotice(`${n} plan: payment via ${pay} is not connected yet`);
  const box = "glass rounded-2xl p-3";

  return (
    <main className="min-h-screen bg-app px-3 py-4 text-foreground">
      <div className="mx-auto max-w-6xl space-y-4">
        <header className="flex items-center gap-3">
          <AppMenu />
          <Crown className="size-9 shrink-0 text-gold" fill="currentColor" />
          <div className="min-w-0 flex-1"><h1 className="truncate text-lg font-black italic">Plans & Subscription</h1><p className="truncate text-[10px] text-muted-foreground">Choose the best plan for your forwarding needs</p></div>
          <Button asChild variant="outline" size="icon"><Link to="/profile" aria-label="My Profile"><User /></Link></Button>
        </header>

        <p className="text-xs text-muted-foreground">Demo subscription · Payments and upgrades are not connected.</p>

        <nav className="flex gap-1.5 overflow-x-auto">
          {[["All Plans", Crown], ["My Subscription", User], ["Promo Code", Ticket], ["Upgrade / Renew", RefreshCw], ["Plan Comparison", FileText]].map(([k, I]) => {
            const Ic = I as typeof Crown;
            return <Button key={k as string} variant="outline" aria-pressed={tab === k} onClick={() => { setTab(k as string); setNotice(""); }} className={`flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-xs ${tab === k ? "btn-glow" : "glass"}`}><Ic className="size-4" />{k as string}</Button>;
          })}
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-3 text-sm"><span className="flex items-center gap-2"><Crown className="size-5 text-gold" />Your Current Plan <b className="text-primary">{current} Plan</b></span><span className="text-success">Valid Till: Forever · Demo</span></div>

        {(tab === "All Plans" || tab === "Upgrade / Renew") && <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {PLANS.filter(x => live.find(l => l.id === x.n.toLowerCase())?.active !== false).map(({ n, s, p: base, per, I, c, f }) => { const lp = live.find(l => l.id === n.toLowerCase()); const p = lp ? `₹${lp.price.toLocaleString("en-IN")}` : base; return (
            <section key={n} className={`glass relative space-y-2 rounded-2xl border-2 p-2.5 ${c}`}>
              {n === "Pro" && <span className="btn-glow absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 text-[9px]">★ Most Popular ★</span>}
              <div className="flex items-center gap-1.5"><I className={`size-6 shrink-0 ${n === "Ultra" || n === "Pro" ? "text-gold" : ""}`} /><div className="min-w-0"><p className="text-sm font-bold">{n} Plan</p><p className="text-[9px] text-muted-foreground">{s}</p></div></div>
              <p className="rounded-xl border border-border py-1 text-center"><span className="text-xl font-black">{p}</span> <span className="text-[10px]">{per}</span></p>
              <ul className="space-y-1">{f.map(([t, ok]) => <li key={t} className="flex items-center gap-1 text-[10px]">{ok ? <Check className="size-3.5 shrink-0 text-success" /> : <X className="size-3.5 shrink-0 text-destructive" />}{t}</li>)}</ul>
              {current === n
                ? <p className="rounded-xl border border-border py-1.5 text-center text-[11px]">Current Plan</p>
                : <Button variant="outline" onClick={() => choose(n)} className={`w-full rounded-xl py-1.5 text-[11px] font-semibold ${n === "Ultra" ? "bg-gold text-background" : n === "Basic" ? "bg-accent text-accent-foreground" : "btn-glow"}`}>{n === "Basic" ? "Choose Plan" : `Get ${n} Now`}</Button>}
            </section>
          ); })}
        </div>}

        {(tab === "All Plans" || tab === "Plan Comparison") && <section className={box}>
          <p className="mb-2 text-sm font-semibold">Feature Comparison</p>
          <table className="w-full text-[10px]">
            <thead><tr className="border-b border-border text-left"><th className="py-1">Features</th>{["Free", "Basic", "Pro", "Ultra"].map((h) => <th key={h} className="text-center">{h}</th>)}</tr></thead>
            <tbody>{CMP.map(([f, ...v]) => <tr key={f} className="border-b border-border/50"><td className="py-1">{f}</td>{v.map((x, i) => <td key={i} className="text-center">{typeof x === "string" ? x : x ? <Check className="mx-auto size-3.5 text-success" /> : <X className="mx-auto size-3.5 text-destructive" />}</td>)}</tr>)}</tbody>
          </table>
        </section>}

        {tab === "Upgrade / Renew" && <section className={box}>
          <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><CreditCard className="size-4" /> Choose Payment Method</p>
          <div className="grid grid-cols-2 gap-1.5">{PAY.map((m) => (
            <Button variant="outline" key={m} onClick={() => setPay(m)} className={`flex items-center justify-between gap-1 rounded-xl px-2 py-2 text-[11px] ${pay === m ? "btn-glow" : "border border-border"}`}>
              <span className="flex items-center gap-1.5"><PayLogo name={m} size={22} />{m}</span>{pay === m && <Check className="size-3.5" />}
            </Button>
          ))}</div>
        </section>}

        {tab === "Promo Code" && <section className={box}>
          <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><Ticket className="size-4" /> Have a Promo Code?</p>
          <div className="flex gap-2">
            <input aria-label="Promo code" value={promo} onChange={(e) => setPromo(e.target.value)} placeholder="Enter promo code..." className="min-w-0 flex-1 rounded-xl border border-border bg-input px-3 py-2 text-xs" />
            <Button variant="outline" onClick={() => setNotice(promo.trim() ? "Invalid promo code" : "Enter a promo code first")} className="btn-glow rounded-xl px-4 text-xs">Apply</Button>
          </div>
        </section>}

        {tab === "My Subscription" && <section className={box}>
          <div className="mb-2 flex items-center justify-between"><p className="flex items-center gap-1.5 text-sm font-semibold"><User className="size-4" /> My Subscription</p><span className="rounded-full border border-success px-2 text-[10px] text-success">● Active</span></div>
          <div className="space-y-1 text-xs">
            <p className="flex justify-between"><span>Plan</span><b>{current} Plan</b></p>
            <p className="flex justify-between"><span>Status</span><b className="text-success">Active</b></p>
            <p className="flex justify-between"><span>Valid Till</span><b>{current === "Free" ? "Forever" : "—"}</b></p>
            <p className="flex items-center justify-between"><span>Auto Renew</span><Button variant="outline" aria-label="Auto Renew" onClick={() => setRenew(!renew)} className={`relative h-5 w-9 rounded-full ${renew ? "bg-success" : "bg-muted"}`}><span className={`absolute top-0.5 size-4 rounded-full bg-foreground transition-all ${renew ? "left-4.5" : "left-0.5"}`} /></Button></p>
          </div>
        </section>}

        {(tab === "My Subscription" || tab === "Upgrade / Renew") && <section className={box}>
          <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><Zap className="size-4" /> Quick Actions</p>
          <div className="grid grid-cols-2 gap-1.5 text-xs">
            <Button variant="outline" onClick={() => choose("Pro")} className="btn-glow flex items-center justify-center gap-1 rounded-xl py-2"><Crown className="size-4" />Upgrade Plan</Button>
            <Button variant="outline" onClick={() => setNotice("Nothing to renew on the Free plan")} className="flex items-center justify-center gap-1 rounded-xl border border-accent-foreground py-2"><RefreshCw className="size-4" />Renew Now</Button>
            <Button variant="outline" onClick={() => setTab("All Plans")} className="flex items-center justify-center gap-1 rounded-xl border border-border py-2"><Repeat className="size-4" />Change Plan</Button>
            <Button variant="outline" onClick={() => { setCurrent("Free"); setNotice("Switched to the Free plan"); }} className="flex items-center justify-center gap-1 rounded-xl border border-destructive py-2"><X className="size-4 text-destructive" />Cancel Plan</Button>
          </div>
        </section>}

        {notice && <p role="status" className="glass rounded-xl p-2 text-center text-xs text-gold">{notice}</p>}
      </div>
    </main>
  );
}
