import { Helmet } from 'react-helmet-async';
import { SITE_URL, normalizeSeoPath, INDEX_ROBOTS, serializeJsonLd } from '@/lib/seo';

type JsonLd = Record<string, unknown>;

interface PageSEOProps {
  title?: string;
  description?: string;
  image?: string | null;
  type?: 'website' | 'article' | 'product';
  /** Path relativo (ex.: "/produto/abc"). Se ausente, usa o pathname atual. */
  path?: string;
  /** Um ou vários blocos JSON-LD (ex.: Product + BreadcrumbList). */
  jsonLd?: JsonLd | JsonLd[] | null;
  noindex?: boolean;
}

/**
 * SEO por rota: title/description/canonical/OG + JSON-LD opcional.
 * O conteúdo institucional (textos, FAQ, redes) é gerenciado no admin via
 * page_contents/social_links; aqui só montamos as tags a partir desses dados.
 */
export function PageSEO({
  title,
  description,
  image,
  type = 'website',
  path,
  jsonLd,
  noindex,
}: PageSEOProps) {
  const pathname = normalizeSeoPath(
    path ?? (typeof window !== 'undefined' ? window.location.pathname : '/')
  );
  const url = `${SITE_URL}${pathname === '/' ? '/' : pathname}`;
  const socialImage = image || `${SITE_URL}/og-home-primavera-verao.webp`;
  const blocks: JsonLd[] = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];

  return (
    <Helmet>
      {title && <title>{title}</title>}
      {description && <meta name="description" content={description} />}
      <link rel="canonical" href={url} />

      {title && <meta property="og:title" content={title} />}
      {description && <meta property="og:description" content={description} />}
      <meta property="og:url" content={url} />
      <meta property="og:type" content={type === 'product' ? 'product' : type} />
      <meta property="og:locale" content="pt_BR" />
      <meta property="og:site_name" content="Vanessa Lima Shoes" />
      <meta property="og:image" content={socialImage} />
      <meta property="og:image:alt" content={title || 'Vanessa Lima Shoes'} />

      {title && <meta name="twitter:title" content={title} />}
      {description && <meta name="twitter:description" content={description} />}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:image" content={socialImage} />

      <meta
        name="robots"
        content={
          noindex
            ? 'noindex, nofollow'
            : INDEX_ROBOTS
        }
      />

      {blocks.map((block, index) => (
        <script key={index} type="application/ld+json">
          {serializeJsonLd(block)}
        </script>
      ))}
    </Helmet>
  );
}
