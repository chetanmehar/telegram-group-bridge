import { useState } from "react";
import { createPortal } from "react-dom";
import { FileText, X, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ContentPreview } from "@/components/ContentPreview";
import { useContent, contentAt, publishedContent, type ContentItem } from "@/lib/content-store";
import { useAppSettings } from "@/lib/app-settings-store";

export function MiniAppContent() {
  const settings = useAppSettings();
  const records = useContent(); const welcome = contentAt(records, "Welcome");
  const items = publishedContent(records).filter(item => ["Banners & Media", "Button Templates", "Static Pages"].includes(item.kind));
  const [page, setPage] = useState<ContentItem>();
  return <>
    {welcome && <ContentPreview item={welcome} links />}
    {items.filter(item => item.kind !== "Static Pages" && (settings.features.media || item.kind !== "Banners & Media")).map(item => <ContentPreview key={item.id} item={item} links />)}
    {items.some(item => item.kind === "Static Pages") && <nav className="flex flex-wrap gap-2" aria-label="App information">{items.filter(item => item.kind === "Static Pages").map(item => <Button key={item.id} size="sm" variant="ghost" onClick={() => setPage(item)}><FileText />{item.name}</Button>)}</nav>}
    {page && createPortal(<div role="dialog" aria-modal="true" aria-label={page.name} className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-background/95 p-3"><section className="w-full max-w-md space-y-3 rounded-lg border border-border bg-card p-4"><header className="flex items-center justify-between gap-2"><h2 className="font-bold">{page.name}</h2><Button variant="ghost" size="icon" aria-label="Close information" onClick={() => setPage(undefined)}><X /></Button></header><ContentPreview item={page} links /></section></div>, document.body)}
  </>;
}
export function MiniTemplatePicker({ onChoose }: { onChoose: (message: string) => void }) {
  const records = useContent(); const [open, setOpen] = useState(false);
  const items = publishedContent(records).filter(item => item.kind === "Message Templates");
  return <><Button size="sm" className="btn-glow" onClick={() => setOpen(true)}><Layers />Template</Button>{open && createPortal(<div role="dialog" aria-modal="true" aria-label="Message templates" className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-background/95 p-3"><section className="max-h-[85vh] w-full max-w-md space-y-3 overflow-y-auto rounded-lg border border-border bg-card p-4"><header className="flex justify-between gap-2"><h2 className="font-bold">Message Templates</h2><Button size="icon" variant="ghost" aria-label="Close templates" onClick={() => setOpen(false)}><X /></Button></header>{items.map(item => <article key={item.id} className="space-y-2 border-b border-border pb-3"><h3 className="text-sm font-semibold">{item.name}</h3><ContentPreview item={item} /><Button size="sm" onClick={() => { onChoose(item.text); setOpen(false); }}>Use Template</Button></article>)}{!items.length && <p>No active templates</p>}</section></div>, document.body)}</>;
}