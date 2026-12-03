import { PageContent } from "@/components/MiniAppContent";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Bell, Megaphone, Gift, Layers, Settings, Shield, Info, User, CheckCheck, History, Download, Share2, Rocket, Check, ArrowLeft, Crown, Pin, BellOff } from "lucide-react";
import { AppMenu } from "@/components/AppMenu";
import { Button } from "@/components/ui/button";
import { countUnread, filterNotifications, notificationCategories, type NotificationCategory, type NotificationItem } from "@/lib/notifications-demo";
import { miniAppNotifications, readAllManagedNotifications, readManagedNotification, useNotificationStore } from "@/lib/notification-store";
import { NotificationMedia } from "@/components/NotificationMedia";

export const Route = createFileRoute("/notifications")({
  head: () => ({ meta: [
    { title: "Notifications & Announcements — Yonic Forward Pro" },
    { name: "description", content: "Browse Yonic Forward Pro announcements, offers, plan updates, system notices and security reminders." },
    { property: "og:title", content: "Notifications Center — Yonic Forward Pro" },
    { property: "og:description", content: "Your announcements, notification history and important account updates in one place." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: NotificationsPage,
});

const categoryIcons = { All: Bell, Announcements: Megaphone, "Offers & Promotions": Gift, "Plan Updates": Layers, "System Updates": Settings, "Security Alerts": Shield, "General Information": Info };
const categoryTones = { All: "stat-purple", Announcements: "stat-purple", "Offers & Promotions": "stat-gold", "Plan Updates": "stat-blue", "System Updates": "stat-blue", "Security Alerts": "stat-green", "General Information": "stat-blue" };

function NotificationsPage() {
  const notificationState = useNotificationStore();
  const items = miniAppNotifications(notificationState);
  const [category, setCategory] = useState<NotificationCategory>("All");
  const [view, setView] = useState<"all" | "unread" | "history">("all");
  const [selectedId, setSelectedId] = useState<number | null>(1);
  const [mobileDetail, setMobileDetail] = useState(false);
  const [notice, setNotice] = useState("");
  const unread = countUnread(items);
  const filtered = filterNotifications(items, category, view);
  const selected = items.find((item) => item.id === selectedId);
  const open = (item: NotificationItem) => { setSelectedId(item.id); readManagedNotification(item.id); setMobileDetail(true); setNotice(""); };
  const changeCategory = (value: NotificationCategory) => { setCategory(value); setSelectedId(null); setMobileDetail(false); setNotice(""); };
  const share = async () => {
    if (!selected) return;
    const text = `${selected.title}\n${selected.summary}\nYonic Forward Pro — Demo announcement`;
    try {
      if (navigator.share) { await navigator.share({ title: selected.title, text }); setNotice("Announcement shared"); }
      else { await navigator.clipboard.writeText(text); setNotice("Announcement copied — ready to share"); }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      try { await navigator.clipboard.writeText(text); setNotice("Announcement copied — ready to share"); }
      catch { setNotice("Sharing is unavailable in this browser. Please copy the announcement text."); }
    }
  };
  const detailIcon = selected ? categoryIcons[selected.category] : Bell;
  const DetailIcon = detailIcon;

  return <main className="min-h-screen bg-app px-3 py-4 text-foreground sm:px-6">
    <div className="mx-auto max-w-7xl space-y-4">
      <header className="flex items-center gap-3 border-b border-border pb-4"><AppMenu /><Bell className="hidden size-10 shrink-0 text-gold sm:block" /><div className="min-w-0 flex-1"><p className="text-xs font-semibold text-gold">Yonic Forward Pro</p><h1 className="text-xl font-black italic sm:text-3xl">Notifications Center & Announcements</h1></div><Button asChild variant="outline" size="icon"><Link to="/profile" aria-label="My Profile"><User /></Link></Button></header><PageContent slot="Notification Center" />
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-muted-foreground">Demo announcements · Read status resets on reload.</p><span aria-label={`${unread} unread notifications`} className="flex items-center gap-2 rounded-full border border-primary bg-primary/20 px-3 py-1 text-sm"><Bell className="size-4" /><b>{unread}</b> Unread</span></div>
      <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="min-w-0 lg:space-y-4">
          <div className="glass mb-4 hidden items-center gap-3 rounded-xl p-4 lg:flex"><User className="size-10 text-accent-foreground" /><div><p className="flex items-center gap-2 font-bold"><Crown className="size-4 text-gold" />Arjun · Demo User</p><p className="text-xs text-muted-foreground">Mini App · Pro preview</p></div></div>
          <nav aria-label="Notification categories" className="flex gap-2 overflow-x-auto pb-2 lg:flex-col">{notificationCategories.map((value) => { const Icon = categoryIcons[value]; const count = value === "All" ? items.length : items.filter((item) => item.category === value).length; return <Button key={value} variant="outline" aria-pressed={category === value} onClick={() => changeCategory(value)} className={`h-11 shrink-0 justify-start rounded-xl ${category === value ? "btn-glow" : "glass"}`}><Icon />{value === "All" ? "All Notifications" : value}<span className="ml-auto rounded-full bg-primary/25 px-2 py-0.5 text-xs">{count}</span></Button>; })}</nav>
        </aside>
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><nav aria-label="Notification views" className="flex gap-1 rounded-lg border border-border bg-card p-1">{([{ value: "all", label: "All", Icon: Bell }, { value: "unread", label: "Unread", Icon: Bell }, { value: "history", label: "History", Icon: History }] as const).map(({value, label, Icon}) => <Button key={value} size="sm" variant={view === value ? "default" : "ghost"} aria-pressed={view === value} onClick={() => { setView(value); setMobileDetail(false); setSelectedId(null); }}><Icon />{label}</Button>)}</nav><Button variant="outline" size="sm" disabled={!unread} onClick={() => { readAllManagedNotifications(); setNotice("All demo notifications marked as read"); }}><CheckCheck />Mark all read</Button></div>
          {notice && <p role="status" className="rounded-lg border border-border bg-card p-3 text-sm text-gold">{notice}</p>}
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <section aria-label="Notification list" className={`${mobileDetail ? "hidden xl:block" : ""} min-w-0 space-y-3`}>
              {filtered.length ? filtered.map((item) => { const Icon = categoryIcons[item.category]; return <Button variant="outline" key={item.id} aria-label={`Open ${item.title}`} aria-pressed={selectedId === item.id} onClick={() => open(item)} className={`glass h-auto w-full items-start justify-start gap-3 whitespace-normal rounded-xl p-3 text-left ${selectedId === item.id ? "border-primary bg-primary/15 ring-1 ring-primary" : ""}`}><span className={`${categoryTones[item.category]} grid size-12 shrink-0 place-items-center rounded-lg border`}><Icon className="size-6!" /></span><span className="min-w-0 flex-1"><span className="mb-1 flex flex-wrap items-center justify-between gap-1"><span className="text-sm font-bold">{item.title}</span><span className="text-[11px] font-normal text-muted-foreground">{item.time}</span></span><span className="block text-xs font-normal leading-relaxed text-muted-foreground">{item.summary}</span></span><span aria-label={item.read ? "Read" : "Unread"} className={`mt-2 size-2 shrink-0 rounded-full ${item.read ? "bg-muted" : "bg-primary"}`} /></Button>; }) : <div className="py-12 text-center"><CheckCheck className="mx-auto mb-3 size-10 text-success" /><h2 className="font-semibold">{view === "unread" ? "You're all caught up" : "No notifications here"}</h2><p className="mt-1 text-sm text-muted-foreground">{view === "history" ? "Opened notifications will appear in history." : "Try another category."}</p></div>}
            </section>
            <section aria-label="Announcement details" className={`${mobileDetail ? "" : "hidden xl:block"} glass min-w-0 rounded-xl p-4 xl:sticky xl:top-4`}>
              <Button variant="ghost" size="sm" onClick={() => setMobileDetail(false)} className="mb-3 xl:hidden"><ArrowLeft />Back to notifications</Button>
              {selected ? <><h2 className="flex items-start gap-2 border-b border-border pb-3 text-lg font-bold"><DetailIcon className="mt-1 size-6 shrink-0 text-primary" />{selected.title}</h2><div className="my-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><span>{selected.time} · Demo</span><span className="rounded-full border border-border px-2 py-1">{selected.category}</span></div>
                {selected.id === 1 && <div className="stat-purple mb-4 flex aspect-[2/1] items-center justify-center gap-4 rounded-lg border p-4"><Rocket className="size-20 shrink-0 text-accent-foreground sm:size-24" /><div><p className="text-lg font-bold">App Update</p><p className="text-3xl font-black text-gold">v2.8.0</p><p className="mt-1 text-xs text-muted-foreground">Release preview</p></div></div>}
                {selected.pinned && <p className="mb-2 flex items-center gap-1 text-xs text-gold"><Pin className="size-3" />Pinned</p>}{selected.silent && <p className="mb-2 flex items-center gap-1 text-xs text-muted-foreground"><BellOff className="size-3" />Silent</p>}
                <NotificationMedia type={selected.type ?? "Text"} attachment={selected.attachment ?? null} />
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{selected.details}</p>
                {selected.id === 1 && <ul className="my-4 space-y-2 text-sm">{["Performance improvements", "Account stability updates", "Bulk import options", "Bug fixes"].map((text) => <li key={text} className="flex items-center gap-2"><Check className="size-5 shrink-0 text-success" />{text}</li>)}</ul>}
                <div className="mt-5 flex flex-wrap gap-2">{selected.id === 1 && <Button className="btn-glow flex-1" onClick={() => setNotice("This is a release preview. No update package is connected; nothing was installed.")}><Download />Update Now</Button>}{selected.category === "Offers & Promotions" || selected.category === "Plan Updates" ? <Button asChild><Link to="/plans">View Plans</Link></Button> : null}{selected.category === "Security Alerts" && <Button asChild><Link to="/profile">Account Settings</Link></Button>}<Button variant="outline" onClick={share}><Share2 />Share</Button></div>
              </> : <div className="py-16 text-center text-muted-foreground"><Bell className="mx-auto mb-3 size-10" /><p>Select a notification</p></div>}
            </section>
          </div>
        </div>
      </div>
    </div>
  </main>;
}