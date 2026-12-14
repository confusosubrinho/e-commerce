import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const snapshot = JSON.parse(readFileSync(new URL('../../src/data/contentSnapshot.json', import.meta.url), 'utf8'));
const publicConfig = JSON.parse(readFileSync(new URL('../../src/config/supabase.public.json', import.meta.url), 'utf8'));
const id = '11111111-1111-4111-8111-111111111111';
const user = { id, aud: 'authenticated', role: 'authenticated', email: 'admin@example.test', app_metadata: { provider: 'email', providers: ['email'] }, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' };
const token = `${Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')}.${Buffer.from(JSON.stringify({ sub: id, role: 'authenticated', exp: 2100000000 })).toString('base64url')}.test-signature`;

/** Browser-local session and API fixtures; never authenticates or writes to production. */
export async function mockAdmin(page: Page, authenticated = true) {
  const writes: string[] = [];
  await page.addInitScript(({ user, token, ref, authenticated }) => {
    localStorage.setItem('cookie-consent-v2', 'declined');
    if (authenticated) localStorage.setItem(`sb-${ref}-auth-token`, JSON.stringify({ access_token: token, refresh_token: 'test-only', expires_at: 2100000000, expires_in: 3600, token_type: 'bearer', user }));
  }, { user, token, ref: new URL(publicConfig.url).hostname.split('.')[0], authenticated });
  await page.route(`${publicConfig.url}/**`, async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname.includes('/content-snapshot.json')) {
      await route.fulfill({ json: { published_at: '2026-12-14T12:00:00Z', tables: snapshot } });
      return;
    }
    if (request.method() === 'OPTIONS') {
      await route.fulfill({ status: 204 });
      return;
    }
    if (url.pathname.startsWith('/auth/')) {
      if (request.method() !== 'GET') { writes.push(url.pathname); await route.abort(); return; }
      await route.fulfill({ json: user });
      return;
    }
    if (url.pathname.includes('/storage/v1/object/list/')) {
      await route.fulfill({ json: [{ id: 'media-test', name: 'imagem-de-campanha-com-nome-longo.webp', metadata: { mimetype: 'image/webp', size: 1024 }, created_at: '2026-12-14T12:00:00Z' }] });
      return;
    }
    if (request.method() !== 'GET' && request.method() !== 'HEAD') {
      writes.push(url.pathname);
      await route.abort();
      return;
    }
    if (url.pathname.startsWith('/storage/')) { await route.abort(); return; }
    const table = url.pathname.split('/').at(-1)!;
    const fixtures: Record<string, unknown[]> = {
      ...snapshot,
      store_settings: snapshot.store_settings_public,
      store_setup: [{ id, setup_completed: true }],
      admin_members: [{ id, user_id: id, email: user.email, full_name: 'Administrador de teste', role: 'owner', is_active: true, created_at: '2026-01-01T00:00:00Z' }],
      user_roles: [{ id, user_id: id, role: 'admin' }],
      restock_requests: [{ id, product_id: 'gid://shopify/Product/1', product_handle: 'sandalia-teste', product_title: 'Sandália Soft Tiras Entrelaçadas de Couro', variant_id: 'gid://shopify/ProductVariant/1', variant_title: 'Marrom / 38', name: 'Cliente fictício para teste', email: 'cliente@example.test', whatsapp: '5542999990000', status: 'waiting', created_at: '2026-12-14T12:00:00Z', consent: true }],
    };
    const rows = fixtures[table] ?? [];
    const object = request.headers().accept?.includes('vnd.pgrst.object');
    await route.fulfill({ json: object ? rows[0] ?? null : rows, headers: { 'content-range': rows.length ? `0-${rows.length - 1}/${rows.length}` : '*/0' } });
  });
  await page.route('**/*.myshopify.com/**', route => route.fulfill({ json: { data: { products: { edges: [] }, collections: { edges: [] }, nodes: [] } } }));
  return writes;
}
