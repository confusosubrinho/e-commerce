import { Helmet } from 'react-helmet-async';
import { useStoreContact } from '@/hooks/useStoreContact';
import { siteJsonLd, serializeJsonLd } from '@/lib/seo';

export function SiteIdentitySEO() {
  const { data } = useStoreContact();
  return <Helmet>{siteJsonLd(data || {}).map((block, index) => (
    <script key={index} type="application/ld+json">{serializeJsonLd(block)}</script>
  ))}</Helmet>;
}
