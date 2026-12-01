export const notificationCategories = ["All", "Announcements", "Offers & Promotions", "Plan Updates", "System Updates", "Security Alerts", "General Information"] as const;
export type NotificationCategory = typeof notificationCategories[number];
export type NotificationItem = { id: number; category: Exclude<NotificationCategory, "All">; title: string; summary: string; details: string; time: string; read: boolean };
export const demoNotifications: NotificationItem[] = [
  { id: 1, category: "Announcements", title: "New Update Released 🚀", summary: "Explore the v2.8.0 release preview.", details: "This sample release announcement introduces improved performance, account stability, bulk import options and bug fixes. No downloadable release is connected.", time: "10 min ago", read: false },
  { id: 2, category: "Offers & Promotions", title: "Special Offer — 40% OFF", summary: "A preview of upcoming promotional offers.", details: "Sample promotional announcement only. This offer cannot be redeemed and does not change current plan prices.", time: "1 hour ago", read: false },
  { id: 3, category: "Plan Updates", title: "Discover Your Plan Benefits", summary: "Compare Free, Basic, Pro and Ultra plans.", details: "Visit Plans & Subscription for the current account and group limits. This notification does not change your subscription.", time: "3 hours ago", read: false },
  { id: 4, category: "System Updates", title: "Scheduled Maintenance", summary: "Example system maintenance notice.", details: "Maintenance windows and service updates will appear here once a live announcement service is connected. No downtime is scheduled by this demo.", time: "5 hours ago", read: false },
  { id: 5, category: "Security Alerts", title: "Security Reminder", summary: "Keep your Telegram account secure.", details: "Enable two-step verification directly in Telegram and review your active sessions. Security controls in this Mini App are not connected yet.", time: "8 hours ago", read: false },
  { id: 6, category: "General Information", title: "New Feature Added", summary: "Explore account and group import screens.", details: "The account and group management screens are available in the menu. They currently contain sample records, not connected Telegram accounts.", time: "12 hours ago", read: false },
  { id: 7, category: "Announcements", title: "Welcome to Yonic Forward Pro", summary: "Your Mini App notification center is ready.", details: "Find announcements, plan information, offers and security reminders together in this sample notification center.", time: "Yesterday", read: true },
  { id: 8, category: "Offers & Promotions", title: "Upcoming Promotions", summary: "Watch this space for new offers.", details: "No live promotions are available in this preview. Official offers will require a connected subscription service.", time: "Yesterday", read: true },
  { id: 9, category: "System Updates", title: "System Information", summary: "Service status notices will appear here.", details: "This is a sample status message and does not represent live service availability.", time: "2 days ago", read: true },
  { id: 10, category: "General Information", title: "Need Help?", summary: "Find FAQs and support options.", details: "Open the Support Center to browse frequently asked questions and sample support tickets.", time: "2 days ago", read: true },
  { id: 11, category: "Announcements", title: "My Profile Is Available", summary: "Explore profile and account preferences.", details: "My Profile includes sample account information, subscription links, wallet links and preview preferences.", time: "3 days ago", read: true },
  { id: 12, category: "General Information", title: "Notification History", summary: "Older notices stay in your history.", details: "Read notifications remain available in the History view. Read status resets when this page is reloaded.", time: "3 days ago", read: true },
];
export function filterNotifications(items: NotificationItem[], category: NotificationCategory, view: "all" | "unread" | "history") {
  return items.filter((item) => (category === "All" || item.category === category) && (view === "all" || (view === "unread" ? !item.read : item.read)));
}
export function markNotificationRead(items: NotificationItem[], id: number) {
  return items.map((item) => item.id === id ? { ...item, read: true } : item);
}
export function countUnread(items: NotificationItem[]) { return items.filter((item) => !item.read).length; }