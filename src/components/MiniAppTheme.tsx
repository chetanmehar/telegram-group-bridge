import { useEffect, useState, type ReactNode } from "react";
import { useLocation } from "@tanstack/react-router";
import { isAdminPath } from "@/lib/app-settings-store";
import { AppearanceContext, readPreview, themeVariables, useSavedAppearance, type Appearance } from "@/lib/appearance-store";

export function MiniAppTheme({ children }: { children: ReactNode }) {
  const saved = useSavedAppearance(); const path = useLocation({ select: l => l.pathname });
  const [preview, setPreview] = useState<Appearance | null>(null); const admin = isAdminPath(path); const theme = preview ?? saved;
  useEffect(() => { setPreview(admin ? null : readPreview(window.location.search)); }, [path, admin]);
  useEffect(() => {
    if (admin) return;
    const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]'); const old = favicon?.href; const oldType = favicon?.type;
    if (favicon && (theme.favicon || theme.icon)) { favicon.href = theme.favicon || theme.icon; favicon.type = "image/png"; }
    return () => { if (favicon && old) { favicon.href = old; favicon.type = oldType ?? "image/x-icon"; } };
  }, [admin, theme.favicon, theme.icon]);
  if (admin) return <>{children}</>;
  return <AppearanceContext.Provider value={{ theme, preview: preview !== null }}><div className="mini-theme min-h-screen" style={themeVariables(theme)} data-dark={theme.dark} data-glass={theme.glass && theme.cards === "Glass"} data-card={theme.cards} data-button={theme.button} data-animated={theme.animated} data-sidebar={theme.sidebar} data-avatar={theme.showAvatar}>{children}</div></AppearanceContext.Provider>;
}
