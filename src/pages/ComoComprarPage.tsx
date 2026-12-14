import { StoreLayout } from '@/components/store/StoreLayout';
import { Search, ShoppingBag, CreditCard, Truck } from 'lucide-react';
import { useStoreContact, formatPhone, getWhatsAppNumber } from '@/hooks/useStoreContact';
import { PageSEO } from '@/components/seo/PageSEO';
import { SERVICE_PAGES, SITE_NAME, breadcrumbJsonLd } from '@/lib/seo';
import { BUYING_STEPS } from '@/data/storeGuides';

export default function ComoComprarPage() {
  const { data: contact } = useStoreContact();
  const whatsappNum = getWhatsAppNumber(contact?.contact_whatsapp);
  const phoneDisplay = formatPhone(contact?.contact_phone || contact?.contact_whatsapp);

  const icons = [Search, ShoppingBag, CreditCard, Truck];
  const steps = BUYING_STEPS.map((step, index) => ({ ...step, icon: icons[index] }));
  const seo = SERVICE_PAGES['como-comprar'];

  return (
    <StoreLayout>
      <PageSEO title={`${seo.title} | ${SITE_NAME}`} description={seo.description} path="/como-comprar"
        jsonLd={breadcrumbJsonLd([{ name: 'Início', path: '/' }, { name: seo.title, path: '/como-comprar' }])} />
      <div className="container-custom py-12">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-3xl font-bold mb-2">Como Comprar</h1>
          <p className="text-muted-foreground mb-10">Comprar na {contact?.store_name || 'nossa loja'} é fácil, rápido e seguro!</p>

          <div className="space-y-8">
            {steps.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-5">
                <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                  <Icon className="h-7 w-7 text-primary" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold mb-1">{title}</h3>
                  <p className="text-muted-foreground">{desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 p-6 bg-primary/5 rounded-lg border border-primary/20">
            <h3 className="font-semibold mb-2">Precisa de ajuda?</h3>
            <p className="text-muted-foreground text-sm">
              {whatsappNum && (
                <>Entre em contato pelo WhatsApp <a href={`https://wa.me/${whatsappNum}`} className="text-primary font-medium">{phoneDisplay}</a></>
              )}
              {whatsappNum && contact?.contact_email && ' ou '}
              {contact?.contact_email && (
                <>email <a href={`mailto:${contact.contact_email}`} className="text-primary font-medium">{contact.contact_email}</a></>
              )}
            </p>
          </div>
        </div>
      </div>
    </StoreLayout>
  );
}
