import { useEffect } from 'react';
import { useSiteTheme } from '@/hooks/useSiteTheme';
import { useStoreSettingsPublic } from '@/hooks/useStoreContact';
import { resolveFavicon } from '@/lib/favicon';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useSiteTheme();
  const { data: storePublic } = useStoreSettingsPublic();

  useEffect(() => {
    const raw = storePublic as { favicon_url?: string; updated_at?: string } | null;
    const fullUrl = resolveFavicon(raw?.favicon_url, raw?.updated_at);
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    const iconPath = fullUrl.split('?')[0].toLowerCase();
    link.type = iconPath.endsWith('.ico') ? 'image/x-icon' : iconPath.endsWith('.svg') ? 'image/svg+xml' : 'image/png';
    link.href = fullUrl;
    const touchIcon = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
    if (touchIcon) touchIcon.href = fullUrl;
  }, [storePublic]);

  return <>{children}</>;
}
