import type { ShopifyProductNode, ShopifyVariant } from './shopify/types';

export const SITE_URL = 'https://vanessalimashoes.com.br';
export const SITE_NAME = 'Vanessa Lima Shoes';
export const HOME_TITLE = `${SITE_NAME} | Calçados Femininos Exclusivos`;
export const HOME_DESCRIPTION = 'Calçados femininos exclusivos para valorizar seu estilo. Conheça nossas botas, tênis, mocassins, sandálias e muito mais.';
export const INDEX_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

export function normalizeSeoPath(rawPath: string): string {
  const path = rawPath.split(/[?#]/)[0].toLowerCase()
    .replace(/\/index\.html$/, '/').replace(/\.html$/, '')
    .replace(/^\/product\//, '/produto/').replace(/\/+$/, '');
  return path || '/';
}

export function plainText(html: string): string {
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function summarize(text: string | null | undefined, fallback: string): string {
  const clean = plainText(text || '') || fallback;
  return clean.length > 160 ? `${clean.slice(0, 157).trimEnd()}...` : clean;
}

/** Also safe inside an HTML script element (CMS text can contain </script>). */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem', position: index + 1, name: item.name,
      item: SITE_URL + normalizeSeoPath(item.path),
    })),
  };
}

export function productJsonLd(product: ShopifyProductNode, variant?: ShopifyVariant | null) {
  const selected = variant || product.variants.edges.find((v) => v.node.availableForSale)?.node || product.variants.edges[0]?.node;
  const brand = product.vendor && !/^vanessalima-/i.test(product.vendor) ? product.vendor : SITE_NAME;
  const url = `${SITE_URL}/produto/${product.handle}`;
  return {
    '@context': 'https://schema.org', '@type': 'Product', '@id': `${url}#product`,
    name: product.title, url,
    description: plainText(product.description || product.descriptionHtml || '') || undefined,
    image: product.images.edges.map((i) => i.node.url),
    brand: { '@type': 'Brand', name: brand },
    offers: selected ? {
      '@type': 'Offer', url, price: selected.price.amount, priceCurrency: selected.price.currencyCode,
      availability: selected.availableForSale ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition', seller: { '@id': `${SITE_URL}/#store` },
    } : undefined,
  };
}

export interface PublicIdentity {
  store_name?: string | null; logo_url?: string | null; contact_email?: string | null;
  contact_phone?: string | null; full_address?: string | null; address?: string | null; cnpj?: string | null;
}

export function siteJsonLd(settings: PublicIdentity = {}, socialUrls: string[] = []) {
  return [{
    '@context': 'https://schema.org', '@type': 'OnlineStore', '@id': `${SITE_URL}/#store`,
    name: settings.store_name || SITE_NAME, url: SITE_URL + '/',
    description: HOME_DESCRIPTION, logo: settings.logo_url || `${SITE_URL}/favicon.png`,
    email: settings.contact_email || undefined, telephone: settings.contact_phone || undefined,
    // Use the configured address verbatim. Do not invent opening hours, a CEP or a physical shop.
    address: settings.full_address || settings.address || undefined,
    taxID: settings.cnpj || undefined, areaServed: 'BR', currenciesAccepted: 'BRL',
    sameAs: socialUrls.filter((url) => /^https:\/\//.test(url)),
  }, {
    '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE_URL}/#website`,
    name: settings.store_name || SITE_NAME, url: SITE_URL + '/', inLanguage: 'pt-BR',
    publisher: { '@id': `${SITE_URL}/#store` },
  }];
}

export const SERVICE_PAGES = {
  'como-comprar': { title: 'Como Comprar', description: 'Saiba como escolher seu calçado, selecionar o tamanho, adicionar ao carrinho e concluir sua compra na Vanessa Lima Shoes.' },
  'formas-pagamento': { title: 'Formas de Pagamento', description: 'Confira as formas de pagamento da Vanessa Lima Shoes: PIX, cartão de crédito e boleto. Consulte descontos e parcelamento no checkout.' },
  atendimento: { title: 'Central de Atendimento ao Cliente', description: 'Fale com a Vanessa Lima Shoes pelo WhatsApp ou e-mail. Consulte o endereço e receba ajuda com produtos, tamanhos, compras e pedidos.' },
} as const;
