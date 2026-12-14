export const DEFAULT_FAVICON = '/favicon.png?v=vanessa-lima-20261214';

export function resolveFavicon(configured: string | null | undefined, updatedAt?: string | null): string {
  if (!configured || configured.split('?')[0].endsWith('/placeholder.svg')) return DEFAULT_FAVICON;
  try {
    const url = new URL(configured, window.location.origin);
    if (!['http:', 'https:'].includes(url.protocol)) return DEFAULT_FAVICON;
    if (updatedAt) url.searchParams.set('v', updatedAt);
    return url.href;
  } catch {
    return DEFAULT_FAVICON;
  }
}
