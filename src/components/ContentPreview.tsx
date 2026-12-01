import { Send, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { renderVariables, type ContentItem } from "@/lib/content-store";
import { useAppSettings } from "@/lib/app-settings-store";

export function ContentPreview({ item, links = false }: { item: ContentItem; links?: boolean }) {
  const settings = useAppSettings();
  return <div className="min-w-0 space-y-3 rounded-lg border border-border bg-card p-3">
    <p className="flex items-center gap-2 text-xs text-accent-foreground"><Send className="size-4" />{settings.botUsername}</p>
    {item.media && <img src={item.media.url} alt={item.media.alt} className="max-h-64 w-full rounded-md object-contain" />}
    <p className="whitespace-pre-wrap break-words text-sm">{renderVariables(item.text, { app_name: settings.name, support_link: settings.supportLink })}</p>
    <div className="grid gap-2">{item.buttons.map((button, i) => links
      ? <Button key={i} asChild variant="outline" className="h-auto min-h-9 whitespace-normal"><a href={button.url} target="_blank" rel="noopener noreferrer"><ExternalLink className="shrink-0" />{button.text}</a></Button>
      : <span key={i} className="flex min-h-9 items-center justify-center gap-2 rounded-md border border-border p-2 text-center text-sm"><ExternalLink className="size-4 shrink-0" /><span className="break-words">{button.text}</span></span>)}</div>
  </div>;
}