import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Gift, Bell, Headphones, Wallet, Menu, X, Crown, Send, Home, Users, CalendarDays, Rocket, BarChart3, Settings, Layers, User, Infinity as Inf, CheckCircle2 } from "lucide-react";

const ITEMS = [
  { to: "/profile", l: "My Profile", I: User },
  { to: "/", l: "Dashboard", I: Home }, { to: "/groups", l: "Groups Manager", I: Users }, { to: "/accounts", l: "Multi Accounts", I: Send },
  { to: "/schedule", l: "Scheduler", I: CalendarDays }, { to: "/settings", l: "Forward Settings", I: Rocket },
  { to: "/analytics", l: "Analytics & Reports", I: BarChart3 }, { to: "/tools", l: "Settings & Tools", I: Settings }, { to: "/plans", l: "Plans & Subscription", I: Crown }, { to: "/wallet", l: "Wallet & Payments", I: Wallet },
  { to: "/referrals", l: "Referral & Rewards", I: Gift },
  { to: "/notifications", l: "Notifications Center", I: Bell },
  { to: "/support", l: "Support / Help", I: Headphones },
  { to: "/admin", l: "Owner Admin Panel", I: Crown },
] as const;

export function AppMenu() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button aria-label="Menu" onClick={() => setOpen(true)} className="glass grid size-11 shrink-0 place-items-center rounded-full"><Menu className="size-5" /></button>
      {open && (
        <div className="fixed inset-0 z-50 flex" role="dialog" aria-label="Main menu">
          <aside className="h-full w-72 space-y-3 overflow-y-auto border-r border-border bg-background p-3">
            <div className="flex items-center gap-2">
              <div className="grid size-11 place-items-center rounded-full bg-accent-foreground"><Send className="size-5 text-white" /></div>
              <div className="flex-1"><p className="flex items-center gap-1 font-bold">Yonic Forward Pro <Crown className="size-4 text-gold" /></p><p className="text-xs text-muted-foreground">Mini App</p></div>
              <button aria-label="Close menu" onClick={() => setOpen(false)}><X className="size-5" /></button>
            </div>
            <nav className="space-y-2">
              {ITEMS.map(({ to, l, I }) => (
                <Link key={to} to={to} onClick={() => setOpen(false)} activeOptions={{ exact: true }}
                  className="glass flex items-center gap-3 rounded-xl px-3 py-3 text-sm" activeProps={{ className: "btn-glow" }}>
                  <I className="size-5" />{l}
                </Link>
              ))}
            </nav>
            <div className="glass flex items-center gap-2 rounded-xl border-gold p-3"><Crown className="size-7 text-gold" fill="currentColor" /><div><p className="font-bold">PRO</p><p className="text-xs text-muted-foreground">Unlimited Plan</p></div></div>
            <div className="glass space-y-2 rounded-xl p-3 text-sm">
              <p className="flex justify-between font-semibold">Usage This Month <Inf className="size-5 text-success" /></p>
              <p className="flex justify-between"><span className="flex items-center gap-2"><Layers className="size-4" />Messages</span>9,87,430</p>
              <p className="flex justify-between"><span className="flex items-center gap-2"><User className="size-4" />Accounts</span>50 / ∞</p>
              <p className="flex justify-between"><span className="flex items-center gap-2"><Users className="size-4" />Groups</span>12,840</p>
              <p className="flex items-center gap-2 rounded-lg border border-success p-2 text-xs"><CheckCircle2 className="size-4 text-success" />All Limits Unlimited</p>
            </div>
          </aside>
          <button aria-label="Close" className="flex-1 bg-black/60" onClick={() => setOpen(false)} />
        </div>
      )}
    </>
  );
}
