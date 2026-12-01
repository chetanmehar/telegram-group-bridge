import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bell, User, Crown, Wallet, Pencil, Copy, Check, ChevronRight, Zap, Settings, Shield, History, Headphones, LogOut, Lock, Monitor, Ticket, Users, Send, Camera, X, Save } from "lucide-react";
import { AppMenu } from "@/components/AppMenu";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [
    { title: "My Profile & Account Settings — Yonic Forward Pro" },
    { name: "description", content: "Your Yonic Forward Pro profile, subscription, wallet, usage and account preferences." },
    { property: "og:title", content: "My Profile — Yonic Forward Pro" },
    { property: "og:description", content: "Manage your profile and explore subscription, wallet and account settings." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ProfilePage,
});

const initialProfile = { name: "Chetan Mehar", username: "chetanmehar", telegramId: "7345892010", email: "chetan@example.com", phone: "+91 9876543210" };
type Profile = typeof initialProfile;

function Panel({ title, icon: Icon, children }: { title: string; icon: typeof User; children: ReactNode }) {
  return <section className="profile-panel min-w-0 p-4"><h2 className="mb-3 flex items-center gap-2 border-b border-border pb-3 text-lg font-bold"><Icon className="size-6 shrink-0 text-primary" />{title}</h2>{children}</section>;
}

function ProfilePage() {
  const [profile, setProfile] = useState(initialProfile);
  const [draft, setDraft] = useState(initialProfile);
  const [dialog, setDialog] = useState("");
  const [notice, setNotice] = useState("");
  const [theme, setTheme] = useState("neon");
  const [language, setLanguage] = useState("English");
  const [notifications, setNotifications] = useState(true);
  const [autoDelete, setAutoDelete] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [photo, setPhoto] = useState("");
  const [activity, setActivity] = useState(["Demo profile opened"]);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo); }, [photo]);
  const record = (text: string) => { setActivity((items) => [text, ...items]); setNotice(text); };
  const edit = () => { setDraft(profile); setDialog("Edit Profile"); };
  const unavailable = (action: string) => setNotice(`${action} is unavailable: Telegram login and account security are not connected.`);
  const linkRow = (label: string, to: "/plans" | "/wallet" | "/support", Icon: typeof User) => <Button asChild variant="ghost" className="h-11 w-full justify-start border-b border-border rounded-none"><Link to={to}><Icon />{label}<ChevronRight className="ml-auto" /></Link></Button>;
  const actionRow = (label: string, Icon: typeof User, action: () => void) => <Button variant="ghost" onClick={action} className="h-11 w-full justify-start border-b border-border rounded-none"><Icon />{label}<ChevronRight className="ml-auto" /></Button>;
  const toggleRow = (label: string, checked: boolean, change: (value: boolean) => void) => <div className="flex min-h-12 items-center justify-between gap-3 border-b border-border"><span className="text-sm">{label}</span><Switch aria-label={label} checked={checked} onCheckedChange={change} /></div>;

  return <main data-theme={theme} className="profile-page min-h-screen bg-app px-3 py-4 text-foreground sm:px-6">
    <div className="mx-auto max-w-7xl space-y-4">
      <header className="flex items-center gap-3 border-b border-border pb-4">
        <AppMenu /><div className="hidden size-14 shrink-0 items-center justify-center rounded-full bg-primary sm:flex"><User className="size-8 text-primary-foreground" /></div>
        <div className="min-w-0 flex-1"><p className="text-xs font-semibold text-gold">Yonic Forward Pro</p><h1 className="text-xl font-black italic sm:text-3xl">My Profile & Account Settings</h1></div>
        <Button size="icon" variant="outline" aria-label="Notifications" onClick={() => setDialog("Notifications")}><Bell /></Button>
      </header>
      <p className="text-xs text-muted-foreground">Demo profile · Changes last until this page is reloaded. No Telegram account is connected.</p>
      {notice && <div role="status" className="flex items-center gap-2 rounded-lg border border-border bg-card p-3 text-sm"><span className="flex-1">{notice}</span><Button variant="ghost" size="icon" aria-label="Dismiss notice" onClick={() => setNotice("")}><X /></Button></div>}
      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr_1fr]">
        <section className="profile-panel relative flex min-w-0 items-center gap-4 p-5">
          <input ref={fileRef} type="file" accept="image/*" aria-label="Profile photo" className="hidden" onChange={(event) => {
            const file = event.target.files?.[0]; if (!file) return;
            if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) { setNotice("Choose an image smaller than 5 MB."); return; }
            setPhoto(URL.createObjectURL(file)); record("Demo profile photo updated");
          }} />
          <Button variant="ghost" aria-label="Change profile photo" className="profile-avatar relative h-24 w-24 shrink-0 overflow-hidden rounded-full p-0 sm:h-28 sm:w-28" onClick={() => fileRef.current?.click()}>
            {photo ? <img src={photo} alt="Your profile" className="h-full w-full object-cover" /> : <User className="size-12! text-accent-foreground" />}<Camera className="absolute bottom-2 right-2" />
          </Button>
          <div className="min-w-0 space-y-2"><h2 className="break-all text-lg font-bold">@{profile.username}</h2><p className="flex items-center gap-1 text-xs">ID: {profile.telegramId}<Button variant="ghost" size="icon" className="size-7" aria-label="Copy Telegram ID" onClick={async () => { try { await navigator.clipboard.writeText(profile.telegramId); setNotice("Telegram ID copied"); } catch { setNotice("Copy unavailable in this browser"); } }}><Copy /></Button></p><p className="text-xs text-muted-foreground">Joined: 08 Nov 2026</p><span className="inline-flex items-center gap-1 rounded-full border border-gold px-2 py-1 text-xs text-gold"><Crown className="size-3" />Free User · Demo</span></div>
          <Button variant="outline" size="icon" aria-label="Edit profile" className="absolute right-2 top-2" onClick={edit}><Pencil /></Button>
        </section>
        <Panel title="My Subscription" icon={Crown}><div className="mb-4 flex items-center justify-between gap-2"><span className="text-xl font-bold text-primary">Free Plan</span><span className="rounded-full border border-success px-2 py-1 text-xs text-success">Active · Demo</span></div><p className="mb-5 text-sm text-muted-foreground">Valid Till: Forever</p><Button asChild className="w-full"><Link to="/plans"><Zap />Upgrade Plan</Link></Button></Panel>
        <Panel title="My Wallet" icon={Wallet}><p className="text-sm text-muted-foreground">Balance · Demo</p><div className="my-2 flex flex-wrap items-center justify-between gap-3"><p className="text-3xl font-black text-gold">₹2,450.00</p><Button asChild size="sm"><Link to="/wallet">+ Add Balance</Link></Button></div><p className="mt-3 text-sm">Total Spent: ₹8,960</p><p className="mt-2 text-sm">Total Added: ₹11,410</p></Panel>
        <Panel title="Account Information" icon={User}><dl>{([ ["Name", "name"], ["Username", "username"], ["Telegram ID", "telegramId"], ["Email", "email"], ["Phone", "phone"] ] as const).map(([label, key]) => <div key={key} className="flex items-center gap-2 border-b border-border py-2 text-sm"><dt className="w-24 shrink-0 text-muted-foreground">{label}</dt><dd className="min-w-0 flex-1 break-all">{privacy && (key === "email" || key === "phone") ? "Hidden" : profile[key]}</dd>{key !== "telegramId" && <Button variant="ghost" size="icon" className="size-7 shrink-0" aria-label={`Edit ${label}`} onClick={edit}><Pencil /></Button>}</div>)}</dl></Panel>
        <Panel title="Usage & Limits (Free Plan)" icon={Zap}>{[{ label: "Groups", value: "0 / 10", Icon: Users }, { label: "Accounts", value: "0 / 1", Icon: User }, { label: "Messages Sent", value: "0", Icon: Send }].map(({ label, value, Icon }) => <div key={label} className="mb-5"><div className="mb-2 flex items-center justify-between text-sm"><span className="flex items-center gap-2"><Icon className="size-4" />{label}</span><b>{value}</b></div><div className="h-2 rounded-full bg-muted"><div className="h-2 w-0 rounded-full bg-success" /></div></div>)}<p className="text-xs text-muted-foreground">No forwarding activity connected.</p></Panel>
        <Panel title="Quick Actions" icon={Zap}>{linkRow("Change Plan", "/plans", Crown)}{linkRow("Renew Subscription", "/plans", History)}{linkRow("Enter Promo Code", "/plans", Ticket)}{linkRow("View Transactions", "/wallet", Wallet)}</Panel>
        <Panel title="App Settings" icon={Settings}><div className="flex items-center justify-between gap-3 py-2"><span className="text-sm">Theme</span><div className="flex gap-2">{["neon", "cyan", "midnight"].map((value) => <Button key={value} size="icon" variant="outline" title={`${value} theme`} aria-label={`${value} theme`} aria-pressed={theme === value} onClick={() => { setTheme(value); record("Demo theme changed"); }} className={`profile-theme-${value} size-8 rounded-full`}>{theme === value && <Check />}</Button>)}</div></div><label className="flex items-center justify-between gap-3 border-b border-border py-3 text-sm">Language<select aria-label="Language" className="rounded-md border border-border bg-input px-2 py-1" value={language} onChange={(e) => { setLanguage(e.target.value); record("Demo language preference updated"); }}><option>English</option><option>हिन्दी</option></select></label>{toggleRow("Notifications", notifications, (value) => { setNotifications(value); record("Demo notification preference updated"); })}{toggleRow("Auto Delete Logs", autoDelete, (value) => { setAutoDelete(value); if (value) setActivity([]); setNotice("Demo activity cleared; no server logs are changed."); })}</Panel>
        <Panel title="Security & Privacy" icon={Shield}>{actionRow("Two-Step Verification", Shield, () => unavailable("Two-step verification"))}{actionRow("Login Sessions", Monitor, () => setDialog("Login Sessions"))}{actionRow("Change Password", Lock, () => unavailable("Password changes"))}{actionRow("Privacy Settings", Shield, () => setDialog("Privacy Settings"))}</Panel>
        <Panel title="Other" icon={History}>{actionRow("My Activity Logs", History, () => setDialog("My Activity Logs"))}{linkRow("Help & FAQs", "/support", Headphones)}{linkRow("Contact Support", "/support", Headphones)}<Button variant="destructive" className="mt-3 w-full justify-start" onClick={() => setDialog("Logout")}><LogOut />Logout<ChevronRight className="ml-auto" /></Button></Panel>
      </div>
    </div>
    <Dialog open={!!dialog} onOpenChange={(open) => { if (!open) setDialog(""); }}><DialogContent className="max-h-[85vh] overflow-y-auto"><DialogHeader><DialogTitle>{dialog}</DialogTitle><DialogDescription>{dialog === "Edit Profile" ? "Edit this sample profile. Your real Telegram details will not change." : "Demo account settings — no real account is connected."}</DialogDescription></DialogHeader>
      {dialog === "Edit Profile" && <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const clean: Profile = { ...draft, name: draft.name.trim(), username: draft.username.trim().replace(/^@/, "") }; if (!clean.name || !/^[a-zA-Z0-9_]{5,32}$/.test(clean.username)) { setNotice("Enter a name and a username with 5–32 letters, numbers or underscores."); return; } setProfile(clean); record("Demo profile updated"); setDialog(""); }}>{(["name", "username", "email", "phone"] as const).map((key) => <label key={key} className="block text-sm capitalize">{key}<input required={key === "name" || key === "username"} type={key === "email" ? "email" : "text"} aria-label={key} value={draft[key]} maxLength={80} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} className="mt-1 block w-full rounded-md border border-border bg-input p-2" /></label>)}<Button type="submit" className="w-full"><Save />Save Profile</Button></form>}
      {dialog === "Login Sessions" && <div className="space-y-3"><p className="text-sm">No Telegram login sessions connected.</p><Button variant="outline" onClick={() => unavailable("Session reset")}>Reset Sessions</Button></div>}
      {dialog === "My Activity Logs" && <ul className="space-y-2 text-sm">{activity.length ? activity.map((item, i) => <li key={i} className="border-b border-border py-2">{item}</li>) : <li>No activity logs.</li>}</ul>}
      {dialog === "Privacy Settings" && toggleRow("Hide demo contact details", privacy, (value) => { setPrivacy(value); record("Demo privacy preference updated"); })}
      {dialog === "Notifications" && <p className="text-sm">{notifications ? "No new notifications." : "Notifications are disabled for this demo."}</p>}
      {dialog === "Logout" && <><p className="text-sm">There is no signed-in account to log out of. Return to the dashboard?</p><Button asChild><Link to="/">Return to Dashboard</Link></Button></>}
    </DialogContent></Dialog>
  </main>;
}