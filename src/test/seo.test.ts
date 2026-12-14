import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { buildPublicPages, renderPage, renderSitemap } from '../../scripts/public-prerender';
import { normalizeSeoPath, productJsonLd, serializeJsonLd, siteJsonLd } from '@/lib/seo';
import { mergeContentSnapshots } from '@/lib/contentSnapshotMerge';
import type { ShopifyProductNode } from '@/lib/shopify/types';

const product: ShopifyProductNode = {
  id: 'gid://shopify/Product/1', handle: 'bota-teste', title: 'Bota "Teste" <modelo> $&',
  description: 'Bota em material sintético.', descriptionHtml: '<p>Material sintético.</p><script>alert(1)</script>',
  availableForSale: true, priceRange: { minVariantPrice: { amount: '100', currencyCode: 'BRL' }, maxVariantPrice: { amount: '120', currencyCode: 'BRL' } },
  images: { edges: [{ node: { url: 'https://example.test/image.jpg', altText: 'Bota teste' } }] },
  variants: { edges: [
    { node: { id: 'v1', title: '34', availableForSale: false, price: { amount: '100', currencyCode: 'BRL' }, selectedOptions: [] } },
    { node: { id: 'v2', title: '35', availableForSale: true, price: { amount: '120', currencyCode: 'BRL' }, selectedOptions: [] } },
  ] }, options: [{ name: 'Tamanho', values: ['34', '35'] }],
};
const tables = {
  store_settings_public: [{ id: 'store', store_name: 'Vanessa Lima Shoes', full_address: 'Av. Manoel Ribas, 509 - Centro - União da Vitória' }],
  page_contents: [{ page_slug: 'faq', page_title: 'Perguntas Frequentes', content: '<details><summary>Qual o material?</summary><p>Confira o produto.</p></details>' }],
  blog_settings: [{ is_active: false }], blog_posts: [{ slug: 'rascunho', status: 'draft', title: 'Privado' }],
};

describe('SEO public documents', () => {
  it('normalizes delivery aliases to the same canonical product URL', () => {
    for (const value of ['/produto/BOTA.html?utm_source=x', '/produto/bota/index.html', '/product/bota/']) {
      expect(normalizeSeoPath(value)).toBe('/produto/bota');
    }
    expect(normalizeSeoPath('/')).toBe('/');
  });
  it('uses the first available variant without inventing a price or review', () => {
    const schema = productJsonLd(product);
    expect(schema.offers).toMatchObject({ price: '120', priceCurrency: 'BRL', availability: 'https://schema.org/InStock' });
    expect(schema).not.toHaveProperty('aggregateRating');
  });
  it('escapes JSON-LD script termination while preserving its data', () => {
    const data = { name: '</script><script>alert(1)</script>' };
    const json = serializeJsonLd(data);
    expect(json).not.toContain('</script>');
    expect(JSON.parse(json)).toEqual(data);
  });
  it('renders unique metadata, actual content and schema before JavaScript runs', () => {
    const pages = buildPublicPages([product], [], tables);
    const page = pages.find((p) => p.path === '/produto/bota-teste')!;
    const template = readFileSync('index.html', 'utf8');
    const html = renderPage(template, page, siteJsonLd(tables.store_settings_public[0]));
    const doc = new JSDOM(html).window.document;
    expect(doc.querySelectorAll('title')).toHaveLength(1);
    expect(doc.title).toBe(`${product.title} | Vanessa Lima Shoes`);
    expect(doc.querySelector('link[rel=canonical]')?.getAttribute('href')).toBe('https://vanessalimashoes.com.br/produto/bota-teste');
    expect(doc.querySelectorAll('h1')).toHaveLength(1);
    expect(doc.querySelector('main')?.textContent).toContain('Material sintético');
    expect(doc.querySelector('main script')).toBeNull();
    expect(doc.querySelectorAll('meta[property="og:title"]')).toHaveLength(1);
    const schema = [...doc.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent || '{}'));
    expect(schema.map((s) => s['@type'])).toEqual(['OnlineStore', 'WebSite', 'Product', 'BreadcrumbList']);
  });
  it('includes out-of-stock products, omits disabled blog and excludes noindex pages from sitemap', () => {
    const pages = buildPublicPages([{ ...product, availableForSale: false }], [], tables);
    expect(pages.some((p) => p.path === '/produto/bota-teste')).toBe(true);
    expect(pages.some((p) => p.path.startsWith('/blog'))).toBe(false);
    const sitemap = renderSitemap([...pages, { path: '/404', title: '404', description: '', body: '', noindex: true }]);
    expect(sitemap).not.toContain('/404');
    expect(sitemap).not.toContain('/admin');
    expect(sitemap).toContain('/produto/bota-teste');
  });
  it('publishes only published posts when the blog is enabled', () => {
    const pages = buildPublicPages([], [], { ...tables, blog_settings: [{ is_active: true }], blog_posts: [
      ...tables.blog_posts, { slug: 'publico', status: 'published', title: 'Público', content: '<p>Artigo</p>' },
    ] });
    expect(pages.some((p) => p.path === '/blog/publico')).toBe(true);
    expect(pages.some((p) => p.path === '/blog/rascunho')).toBe(false);
  });
});

describe('content publication freshness', () => {
  const row = (updated_at: string, address: string) => ({ id: 'store', updated_at, address });
  it('does not let an old Storage file roll back a newer bundled address', () => {
    expect(mergeContentSnapshots({ settings: [row('2026-10-20', '')] }, { settings: [row('2026-12-14', 'Av. Manoel Ribas, 509')] }).settings[0].address).toBe('Av. Manoel Ribas, 509');
  });
  it('allows later admin edits and preserves remote deletions', () => {
    const local = { settings: [row('2026-12-14', 'Anterior')] };
    expect(mergeContentSnapshots({ settings: [row('2026-12-15', 'Novo')] }, local).settings[0].address).toBe('Novo');
    expect(mergeContentSnapshots({ settings: [] }, local).settings).toEqual([]);
    expect(mergeContentSnapshots({ settings: [], restock_requests: [{ email: 'private@example.test' }] }, local)).not.toHaveProperty('restock_requests');
  });
});
