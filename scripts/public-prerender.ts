/** Public HTML documents, served to visitors and crawlers alike.
 * React replaces their readable initial content on mount. No browser is needed at build time.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import createDOMPurify from 'dompurify';
import type { Plugin } from 'vite';
import { fetchAll } from './shopify-storefront';
import type { ShopifyProductNode, ShopifyCollectionNode } from '../src/lib/shopify/types';
import { SITE_URL, SITE_NAME, HOME_TITLE, HOME_DESCRIPTION, INDEX_ROBOTS, summarize, serializeJsonLd, breadcrumbJsonLd, productJsonLd, siteJsonLd, SERVICE_PAGES } from '../src/lib/seo';
import { BUYING_STEPS, PRODUCT_GUIDANCE } from '../src/data/storeGuides';
import { mergeContentSnapshots, type ContentTables } from '../src/lib/contentSnapshotMerge';
import bundled from '../src/data/contentSnapshot.json';
import supabase from '../src/config/supabase.public.json';

const SAFE_HANDLE = /^[a-z0-9][a-z0-9-]*$/;
const PRODUCT_FIELDS = `id handle title description descriptionHtml vendor availableForSale updatedAt createdAt tags
  priceRange { minVariantPrice { amount currencyCode } maxVariantPrice { amount currencyCode } }
  compareAtPriceRange { minVariantPrice { amount currencyCode } maxVariantPrice { amount currencyCode } }
  images(first: 10) { edges { node { url altText } } }
  variants(first: 100) { edges { node { id title availableForSale price { amount currencyCode } selectedOptions { name value } } } }
  options { name values }`;
const PRODUCTS_QUERY = `query PrerenderProducts($cursor: String) {
  products(first: 100, after: $cursor, sortKey: BEST_SELLING) {
    pageInfo { hasNextPage endCursor } edges { node { ${PRODUCT_FIELDS} } }
  }
}`;
const COLLECTIONS_QUERY = `query PrerenderCollections($cursor: String) {
  collections(first: 50, after: $cursor) {
    pageInfo { hasNextPage endCursor }
    edges { node { id handle title description updatedAt image { url altText }
      products(first: 48) { edges { node { ${PRODUCT_FIELDS} } } }
    } }
  }
}`;
type Product = ShopifyProductNode & { updatedAt?: string; createdAt?: string };
type Collection = ShopifyCollectionNode & { updatedAt?: string };
export interface PublicPage {
  path: string; title: string; description: string; body: string;
  image?: { url: string; alt: string }; type?: 'product' | 'website' | 'article';
  jsonLd?: Record<string, unknown>[]; noindex?: boolean; lastmod?: string;
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;')
    .replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&#39;');
}
export function safeUrl(value: unknown): string | undefined {
  const url = String(value || '');
  return /^https:\/\//i.test(url) ? url : undefined;
}
function price(product: Product): string {
  const variant = product.variants.edges.find((v) => v.node.availableForSale)?.node || product.variants.edges[0]?.node;
  const money = variant?.price || product.priceRange.minVariantPrice;
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: money.currencyCode }).format(Number(money.amount));
}
function cards(products: Product[]): string {
  return `<ul class="seo-products">${products.map((p) => {
    const image = p.images.edges[0]?.node;
    return `<li><a href="/produto/${escapeHtml(p.handle)}">${image && safeUrl(image.url) ?
      `<img src="${escapeHtml(image.url)}" alt="${escapeHtml(image.altText || p.title)}" width="320" height="400" loading="lazy">` : ''}
      <h2>${escapeHtml(p.title)}</h2></a><p>${escapeHtml(price(p))}</p>${!p.availableForSale ? '<p>Sem estoque</p>' : ''}</li>`;
  }).join('')}</ul>`;
}
function breadcrumbs(name: string, pagePath: string) {
  return breadcrumbJsonLd([{ name: 'Início', path: '/' }, { name, path: pagePath }]);
}
async function loadContent(): Promise<ContentTables> {
  const local = bundled as unknown as ContentTables;
  try {
    const response = await fetch(`${supabase.url}/storage/v1/object/public/site-content/content-snapshot.json`, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json() as { tables?: ContentTables };
    if (!Object.keys(local).every((key) => Array.isArray(data.tables?.[key]))) throw new Error('Snapshot incompleto');
    return mergeContentSnapshots(data.tables!, local);
  } catch {
    console.warn('[seo] Storage indisponível; usando o conteúdo público incluído no projeto.');
    return local;
  }
}

/** Pure route selection and content generation, separated from networking. */
export function buildPublicPages(products: Product[], collections: Collection[], tables: ContentTables): PublicPage[] {
  const dom = new JSDOM('');
  const purify = createDOMPurify(dom.window);
  const sanitize = (html: unknown) => purify.sanitize(String(html || ''), { USE_PROFILES: { html: true }, FORBID_TAGS: ['style', 'iframe', 'form'] });
  const settings = tables.store_settings_public[0] || {};
  const catalog = products.filter((p) => SAFE_HANDLE.test(p.handle));
  const categories = collections.filter((c) => SAFE_HANDLE.test(c.handle));
  const categoryLinks = `<ul>${categories.map((c) => `<li><a href="/categoria/${escapeHtml(c.handle)}">${escapeHtml(c.title)}</a></li>`).join('')}</ul>`;
  const pages: PublicPage[] = [{
    path: '/', title: HOME_TITLE, description: HOME_DESCRIPTION,
    body: `<h1>${SITE_NAME} — Calçados Femininos</h1><p>${HOME_DESCRIPTION}</p><h2>Navegue por Categorias</h2>${categoryLinks}<h2>Mais vendidos</h2>${cards(catalog.slice(0, 12))}`,
    image: { url: `${SITE_URL}/og-home-primavera-verao.webp`, alt: SITE_NAME },
  }];
  for (const p of catalog) {
    const url = `/produto/${p.handle}`;
    const image = p.images.edges[0]?.node;
    pages.push({
      path: url, title: `${p.title} | ${SITE_NAME}`,
      description: summarize(p.description, `${p.title} disponível na ${SITE_NAME}.`), lastmod: p.updatedAt,
      image: image ? { url: image.url, alt: image.altText || p.title } : undefined, type: 'product',
      jsonLd: [productJsonLd(p), breadcrumbs(p.title, url)],
      body: `<h1>${escapeHtml(p.title)}</h1>${image && safeUrl(image.url) ? `<img class="seo-product-image" src="${escapeHtml(image.url)}" alt="${escapeHtml(image.altText || p.title)}" width="480" height="600">` : ''}
        <p>${escapeHtml(price(p))}</p><p>${p.availableForSale ? 'Disponível' : 'Sem estoque'}</p>
        ${p.options.map((o) => `<p><strong>${escapeHtml(o.name)}:</strong> ${escapeHtml(o.values.join(', '))}</p>`).join('')}
        <h2>Descrição</h2>${sanitize(p.descriptionHtml || `<p>${escapeHtml(p.description)}</p>`)}
        <h2>Antes de comprar</h2>${PRODUCT_GUIDANCE.map((item) => `<h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.text)}</p>`).join('')}
        <p><a href="/atendimento">Tirar dúvidas com o atendimento</a> · <a href="/trocas">Trocas e Devoluções</a></p>`,
    });
  }
  for (const c of categories) {
    const url = `/categoria/${c.handle}`;
    pages.push({ path: url, title: `${c.title} | ${SITE_NAME}`, lastmod: c.updatedAt,
      description: summarize(c.description, `Confira ${c.title.toLowerCase()} na ${SITE_NAME}.`),
      image: c.image ? { url: c.image.url, alt: c.image.altText || c.title } : undefined,
      jsonLd: [breadcrumbs(c.title, url)],
      body: `<h1>${escapeHtml(c.title)}</h1><p>${escapeHtml(c.description || '')}</p>${cards((c.products?.edges || []).map((p) => p.node))}`,
    });
  }
  const listings = [
    { path: '/mais-vendidos', title: 'Mais vendidos', description: 'Os queridinhos da loja', products: catalog.slice(0, 48) },
    { path: '/novidades', title: 'Novidades', description: 'Acabou de chegar', products: [...catalog].sort((a, b) => Date.parse(b.createdAt || '') - Date.parse(a.createdAt || '')).slice(0, 48) },
    { path: '/promocoes', title: 'Promoções', description: 'Todos os produtos com desconto, do maior para o menor', products: catalog.slice(0, 100).filter((p) => Number(p.compareAtPriceRange?.minVariantPrice.amount) > Number(p.priceRange.minVariantPrice.amount)) },
  ];
  for (const listing of listings) pages.push({ path: listing.path, title: `${listing.title} | ${SITE_NAME}`, description: listing.description,
    body: `<h1>${listing.title}</h1><p>${listing.description}</p>${cards(listing.products)}`, jsonLd: [breadcrumbs(listing.title, listing.path)],
  });
  for (const row of tables.page_contents) {
    const slug = String(row.page_slug);
    if (!['faq', 'sobre', 'trocas', 'politica-privacidade', 'termos'].includes(slug) || !row.content) continue;
    const title = String(row.page_title);
    pages.push({ path: `/${slug}`, title: `${title} | ${SITE_NAME}`, lastmod: String(row.updated_at || ''),
      description: summarize(String(row.meta_description || row.content), title),
      body: `<h1>${escapeHtml(title)}</h1>${sanitize(row.content)}`, jsonLd: [breadcrumbs(title, `/${slug}`)],
    });
  }
  for (const [slug, meta] of Object.entries(SERVICE_PAGES)) {
    let content = '';
    if (slug === 'como-comprar') content = BUYING_STEPS.map((step) => `<h2>${escapeHtml(step.title)}</h2><p>${escapeHtml(step.desc)}</p>`).join('');
    if (slug === 'formas-pagamento') content = `<p>As condições exatas (descontos, parcelamento e juros) são exibidas no checkout no momento da compra.</p><h2>PIX</h2><p>Pagamento instantâneo. O QR Code é gerado no checkout.</p><h2>Cartão de Crédito</h2><p>Aceitamos as principais bandeiras. As opções de parcelamento aparecem no checkout.</p><h2>Boleto Bancário</h2><p>Disponível no checkout. A compensação ocorre em até 3 dias úteis após o pagamento.</p>`;
    if (slug === 'atendimento') content = `<h2>Telefone / WhatsApp</h2><p>${escapeHtml(settings.contact_phone || settings.contact_whatsapp)}</p><h2>E-mail</h2><p>${escapeHtml(settings.contact_email)}</p><h2>Endereço</h2><p>${escapeHtml(settings.full_address || settings.address)}</p><h2>Horário</h2><p>Seg a Sex: 9h às 18h · Sáb: 9h às 13h</p>`;
    pages.push({ path: `/${slug}`, title: `${slug === 'atendimento' ? 'Atendimento' : meta.title} | ${SITE_NAME}`, description: meta.description,
      body: `<h1>${meta.title}</h1>${content}`, jsonLd: [breadcrumbs(meta.title, `/${slug}`)],
    });
  }
  if (tables.blog_settings.some((row) => row.is_active === true)) {
    const posts = tables.blog_posts.filter((row) => row.status === 'published' && SAFE_HANDLE.test(String(row.slug)));
    pages.push({ path: '/blog', title: `Blog | ${SITE_NAME}`, description: 'Novidades, dicas de estilo e cuidados com calçados femininos.',
      body: `<h1>Blog</h1><ul>${posts.map((p) => `<li><a href="/blog/${escapeHtml(p.slug)}">${escapeHtml(p.title)}</a></li>`).join('')}</ul>` });
    for (const p of posts) pages.push({ path: `/blog/${p.slug}`, title: `${p.seo_title || p.title} | Blog ${SITE_NAME}`,
      description: summarize(String(p.seo_description || p.excerpt || ''), String(p.title)), lastmod: String(p.updated_at || ''), type: 'article',
      body: `<h1>${escapeHtml(p.title)}</h1>${sanitize(p.content)}`,
    });
  }
  dom.window.close();
  return pages;
}

export function renderPage(template: string, page: PublicPage, identity: Record<string, unknown>[] = []): string {
  const e = escapeHtml;
  const url = SITE_URL + page.path;
  const image = safeUrl(page.image?.url) || `${SITE_URL}/og-home-primavera-verao.webp`;
  const cleanHead = template.replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, '')
    .replace(/<meta\b[^>]*(?:name="(?:description|robots|twitter:[^"]+)"|property="og:[^"]+")[^>]*>/gi, '')
    .replace(/<link\b[^>]*rel="canonical"[^>]*>/gi, '')
    .replace(/<script\b[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/gi, '');
  const meta = (attr: string, name: string, content: string) => `<meta data-rh="true" ${attr}="${name}" content="${e(content)}">`;
  const head = [
    `<title data-rh="true">${e(page.title)}</title>`, meta('name', 'description', page.description),
    `<link data-rh="true" rel="canonical" href="${e(url)}">`, meta('name', 'robots', page.noindex ? 'noindex, nofollow' : INDEX_ROBOTS),
    meta('property', 'og:title', page.title), meta('property', 'og:description', page.description), meta('property', 'og:url', url),
    meta('property', 'og:type', page.type || 'website'), meta('property', 'og:locale', 'pt_BR'),
    meta('property', 'og:site_name', SITE_NAME),
    meta('property', 'og:image', image), meta('property', 'og:image:alt', page.image?.alt || page.title),
    meta('name', 'twitter:card', 'summary_large_image'), meta('name', 'twitter:title', page.title),
    meta('name', 'twitter:description', page.description), meta('name', 'twitter:image', image),
    ...[...identity, ...(page.jsonLd || [])].map((block) => `<script data-rh="true" type="application/ld+json">${serializeJsonLd(block)}</script>`),
    '<style>.seo-document{max-width:1200px;margin:auto;padding:24px;color:#242424;background:#fff;font:16px/1.6 system-ui}.seo-document h1{font-size:2rem}.seo-document h2{font-size:1.25rem;margin-top:1rem}.seo-document a{text-decoration:underline}.seo-document nav,.seo-document footer{padding:20px 0}.seo-products{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(180px,100%),1fr));gap:24px;list-style:none;padding:0}.seo-products img{width:100%;height:auto;aspect-ratio:4/5;object-fit:cover}.seo-product-image{max-width:100%;height:auto}</style>',
  ].join('\n');
  return cleanHead.replace('</head>', () => `${head}\n</head>`).replace('<div id="root"></div>', () =>
    `<div id="root"><div class="seo-document"><header><a href="/">${SITE_NAME}</a><nav aria-label="Navegação principal"><a href="/mais-vendidos">Mais vendidos</a> · <a href="/novidades">Novidades</a> · <a href="/promocoes">Promoções</a></nav></header><main id="main-content">${page.body}</main><footer><a href="/sobre">Sobre</a> · <a href="/faq">Perguntas frequentes</a> · <a href="/atendimento">Atendimento</a> · <a href="/trocas">Trocas e Devoluções</a></footer></div></div>`);
}
export function renderSitemap(pages: PublicPage[]): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter((p) => !p.noindex).map((p) =>
    `  <url><loc>${escapeHtml(SITE_URL + p.path)}</loc>${p.lastmod && Number.isFinite(Date.parse(p.lastmod)) ? `<lastmod>${new Date(p.lastmod).toISOString()}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>`;
}
export function publicPrerender(): Plugin {
  let outDir = 'dist';
  return { name: 'public-seo-prerender', apply: 'build',
    configResolved(config) { outDir = path.resolve(config.root, config.build.outDir); },
    async closeBundle() {
      const [products, collections, tables] = await Promise.all([
        fetchAll<Product>(PRODUCTS_QUERY, 'products'), fetchAll<Collection>(COLLECTIONS_QUERY, 'collections'), loadContent(),
      ]);
      if (!products.length) throw new Error('Nenhum produto público retornado pela Shopify. Confira a conexão antes de publicar.');
      const pages = buildPublicPages(products, collections, tables);
      const template = readFileSync(path.join(outDir, 'index.html'), 'utf8');
      const identity = siteJsonLd(tables.store_settings_public[0]);
      for (const page of pages) {
        const html = renderPage(template, page, identity);
        const folder = page.path === '/' ? outDir : path.join(outDir, page.path.slice(1));
        mkdirSync(folder, { recursive: true });
        writeFileSync(path.join(folder, 'index.html'), html);
        // Preserve old .html links; canonical tags and client boot normalize them.
        if (page.path !== '/') writeFileSync(path.join(outDir, page.path.slice(1) + '.html'), html);
      }
      writeFileSync(path.join(outDir, 'sitemap.xml'), renderSitemap(pages));
      writeFileSync(path.join(outDir, '404.html'), renderPage(template, {
        path: '/404', title: `Página não encontrada | ${SITE_NAME}`, description: 'Esta página não foi encontrada.',
        body: '<h1>Página não encontrada</h1><p>Acesse a loja ou fale com nosso atendimento.</p>', noindex: true,
      }, identity));
      // Hosts supporting _redirects can return 404 while keeping private SPA routes.
      const spaPaths = ['/admin', '/admin/*', '/auth', '/conta', '/carrinho', '/checkout', '/checkout/*', '/tamanho/*', '/rastreio', '/favoritos', '/busca', '/pedido-confirmado', '/pedido-confirmado/*', '/product/*'];
      writeFileSync(path.join(outDir, '_redirects'), [
        ...pages.filter((p) => p.path !== '/').map((p) => `${p.path} ${p.path}/index.html 200`),
        ...spaPaths.map((p) => `${p} /index.html 200`), '/* /404.html 404', '',
      ].join('\n'));
      writeFileSync(path.join(outDir, 'seo-manifest.json'), JSON.stringify({ generated_at: new Date().toISOString(), paths: pages.map((p) => p.path) }, null, 2));
      console.log(`[seo] ${pages.length} documentos públicos completos + sitemap e 404 gerados.`);
    },
  };
}
