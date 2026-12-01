import { Paperclip } from "lucide-react";
import type { NotificationDraft } from "@/lib/notification-store";

export function NotificationMedia({ type, attachment }: { type: NotificationDraft["type"]; attachment: NotificationDraft["attachment"] }) {
  if (!attachment) return null;
  if (type === "Photo") return <img src={attachment.previewUrl} alt={attachment.name} className="max-h-64 w-full rounded-lg object-contain" />;
  if (type === "Video") return <video src={attachment.previewUrl} controls className="max-h-64 w-full rounded-lg" />;
  return <p className="flex items-start gap-2 text-sm"><Paperclip className="size-5 shrink-0" /><a href={attachment.previewUrl} download={attachment.name} className="break-all text-accent-foreground underline">{attachment.name}</a></p>;
}