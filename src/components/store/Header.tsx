import { useState, useEffect, useRef, useCallback } from 'react';
import { formatPrice } from '@/lib/formatters';
import { getWhatsAppNumber } from '@/hooks/useStoreContact';
import { Link, useNavigate } from 'react-router-dom';
import { User, ShoppingBag, Menu, MessageCircle, ChevronDown, Trash2, Plus, Minus, HelpCircle, Percent, Truck, Heart, Star, Sparkles, Gift, Tag, Flame, Zap, Crown, Settings2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';

import { useShopifyCollections } from '@/hooks/useShopifyCollections';
import { ShopifyCartDrawer } from '@/components/shopify/ShopifyCartDrawer';
import { SHOPIFY_ACCOUNT_URL } from '@/lib/shopify/client';
import { useIsMobile } from '@/hooks/use-mobile';
import { useStoreSettingsPublic } from '@/hooks/useStoreContact';
import defaultLogo from '@/assets/logo.png';
import { SearchPreview } from './SearchPreview';
import { prefetchCategoryPage, prefetchSearchPage, prefetchCartPage, prefetchCheckoutStartPage } from '@/lib/prefetch';
import { FeedbackPreferencesDialog } from './FeedbackPreferencesDialog';
import { resolveImageUrl } from '@/lib/imageUrl';
import { useElementCssHeight } from '@/hooks/useElementCssHeight';

const ICON_MAP: Record<string, React.ComponentType<any>> = {
  Percent, Star, Sparkles, Heart, Gift, Tag, Flame, Zap, Crown, ShoppingBag,
};

const DROPDOWN_CLOSE_DELAY = 200; // ms

const CHECKOUT_START_HREF = '/checkout/start';

function useDropdown() {
  const [open, setOpen] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleEnter = useCallback(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setOpen(true);
  }, []);

  const handleLeave = useCallback(() => {
    timeoutRef.current = setTimeout(() => setOpen(false), DROPDOWN_CLOSE_DELAY);
  }, []);

  const close = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setOpen(false);
  }, []);

  useEffect(() => {
    return () => { if (timeoutRef.current) clearTimeout(timeoutRef.current); };
  }, []);

  const activate = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (event.detail === 0 || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      setOpen((value) => !value);
    } else {
      setOpen(true);
    }
  };

  return { open, handleEnter, handleLeave, close, activate };
}

export function Header() {
  const headerRef = useRef<HTMLElement>(null);
  useElementCssHeight(headerRef, '--store-header-height');
  const navigate = useNavigate();
  const { data: collectionEdges } = useShopifyCollections({ first: 30, productsPerCollection: 4 });
  const collections = collectionEdges?.map((edge) => edge.node) ?? [];
  const isMobile = useIsMobile();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const megaMenuRef = useRef<HTMLDivElement>(null);

  // Dropdown controllers with delay
  const atendimentoDD = useDropdown();
  const allCategoriesDD = useDropdown();
  const [activeCatSlug, setActiveCatSlug] = useState<string | null>(null);
  const catTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleCatEnter = useCallback((slug: string) => {
    if (catTimeoutRef.current) clearTimeout(catTimeoutRef.current);
    setActiveCatSlug(slug);
  }, []);

  const handleCatLeave = useCallback(() => {
    catTimeoutRef.current = setTimeout(() => setActiveCatSlug(null), DROPDOWN_CLOSE_DELAY);
  }, []);

  useEffect(() => {
    return () => { if (catTimeoutRef.current) clearTimeout(catTimeoutRef.current); };
  }, []);

  // Fetch header settings from public view (cache compartilhado com footer etc.)
  const { data: headerSettings } = useStoreSettingsPublic();

  // Logo do painel (header_logo_url ou logo_url); fallback para asset local. Cache-bust com updated_at para não mostrar logo antigo no navegador.
  const logoFromSettings = headerSettings?.header_logo_url || headerSettings?.logo_url;
  const logo =
    logoFromSettings && logoFromSettings.trim() !== ''
      ? `${logoFromSettings}${headerSettings?.updated_at ? `?v=${encodeURIComponent(headerSettings.updated_at)}` : ''}`
      : defaultLogo;
  const subheadText = headerSettings?.header_subhead_text || 'Frete grátis para compras acima de R$ 399*';
  const highlightText = headerSettings?.header_highlight_text || 'Promoções';
  const highlightUrl = headerSettings?.header_highlight_url || '/promocoes';
  const highlightIconName = headerSettings?.header_highlight_icon || 'Percent';
  const HighlightIcon = ICON_MAP[highlightIconName] || Percent;
  const menuOrder: string[] = (headerSettings?.header_menu_order as string[]) || [];

  const handleSearch = (query: string) => {
    navigate(`/busca?q=${encodeURIComponent(query)}`);
  };

  // Close mega menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (megaMenuRef.current && !megaMenuRef.current.contains(event.target as Node)) {
        setActiveCatSlug(null);
        allCategoriesDD.close();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [allCategoriesDD]);

  // Order collections by header_menu_order (matches by handle); rest preserve Shopify order.
  const orderedCollections = (() => {
    if (!menuOrder || menuOrder.length === 0) return collections;
    const ordered = menuOrder
      .map((handle) => collections.find((c) => c.handle === handle))
      .filter(Boolean) as typeof collections;
    const remaining = collections.filter((c) => !menuOrder.includes(c.handle));
    return [...ordered, ...remaining];
  })();
  const mainCategories = orderedCollections.slice(0, 7);





  return (
    <header ref={headerRef} className="sticky top-0 z-50 bg-background shadow-sm">
      {/* Top bar - Promo */}
      <div className="bg-primary text-primary-foreground text-xs sm:text-sm py-1.5 sm:py-2">
        <div className="container-custom flex items-center justify-center">
          <span className="font-medium text-center">{subheadText}</span>
        </div>
      </div>

      {/* Main header - 3-zone layout */}
      <div className="container-custom py-2 sm:py-3">
        <div className="flex items-center gap-3">
          {/* LEFT ZONE: Hamburger (mobile) + Logo */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Mobile hamburger */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="xl:hidden h-11 w-11 flex-shrink-0"
                  aria-label="Abrir menu de navegação"
                >
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[300px] p-0 flex flex-col">
                <SheetHeader className="p-4 pr-16 shrink-0 border-b">
                  <SheetTitle className="flex items-center gap-2">
                    <img key={logo} src={logo} alt="Vanessa Lima Shoes" className="h-8 w-auto object-contain" decoding="async" />
                  </SheetTitle>
                </SheetHeader>
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-2">
                  <div className="space-y-0.5 px-2">
                    {orderedCollections.map((category) => (
                      <Link
                        key={category.id}
                        to={`/categoria/${category.handle}`}
                        className="flex items-center gap-3 py-3 px-3 hover:bg-muted rounded-lg transition-colors"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        {category.image?.url && (
                          <img src={resolveImageUrl(category.image.url, { width: 96 })} alt={category.title} className="w-8 h-8 rounded-full object-cover" />
                        )}
                        <span className="font-medium text-sm">{category.title}</span>
                      </Link>
                    ))}
                  </div>
                  <div className="px-2 mt-2">
                    <Link
                      to={highlightUrl}
                      className="flex items-center gap-3 py-3 px-4 bg-secondary text-secondary-foreground rounded-lg font-medium text-sm"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <HighlightIcon className="h-4 w-4" />
                      {highlightText}
                    </Link>
                  </div>
                  <div className="border-t mt-4 pt-3 px-2 space-y-0.5">
                    <Link to="/favoritos" className="flex items-center gap-3 py-3 px-3 hover:bg-muted rounded-lg transition-colors" onClick={() => setMobileMenuOpen(false)}>
                      <Heart className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">Favoritos</span>
                    </Link>
                    <a href={SHOPIFY_ACCOUNT_URL} className="flex items-center gap-3 py-3 px-3 hover:bg-muted rounded-lg transition-colors">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">Minha Conta</span>
                    </a>
                    <Link to="/atendimento" className="flex items-center gap-3 py-3 px-3 hover:bg-muted rounded-lg transition-colors" onClick={() => setMobileMenuOpen(false)}>
                      <HelpCircle className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">Atendimento</span>
                    </Link>
                    <Link to="/rastreio" className="flex items-center gap-3 py-3 px-3 hover:bg-muted rounded-lg transition-colors" onClick={() => setMobileMenuOpen(false)}>
                      <Truck className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">Rastrear Pedido</span>
                    </Link>
                    <Link to="/faq" className="flex items-center gap-3 py-3 px-3 hover:bg-muted rounded-lg transition-colors" onClick={() => setMobileMenuOpen(false)}>
                      <HelpCircle className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">Perguntas Frequentes</span>
                    </Link>
                    <FeedbackPreferencesDialog
                      trigger={
                        <button
                          type="button"
                          className="flex items-center gap-3 py-3 px-3 hover:bg-muted rounded-lg transition-colors w-full text-left text-sm"
                        >
                          <Settings2 className="h-4 w-4 text-muted-foreground" />
                          Preferências
                        </button>
                      }
                    />
                  </div>
                </div>
                <div className="shrink-0 border-t p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                  {headerSettings?.contact_whatsapp && (
                    <a
                      href={`https://wa.me/${getWhatsAppNumber(headerSettings.contact_whatsapp as string)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 py-2.5 bg-[#25D366] text-white rounded-full font-medium text-sm"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Fale pelo WhatsApp
                    </a>
                  )}
                </div>
              </SheetContent>
            </Sheet>

            {/* Logo */}
            <Link to="/" className="flex-shrink-0">
              <img key={logo} src={logo} alt="Vanessa Lima Shoes" className="h-10 xl:h-12 w-auto object-contain" decoding="async" />
            </Link>
          </div>

          {/* CENTER ZONE: Search (desktop) */}
          <div className="hidden xl:flex flex-1 justify-center max-w-xl mx-auto">
            <SearchPreview onSearch={handleSearch} onFocus={prefetchSearchPage} className="w-full" />
          </div>

          {/* RIGHT ZONE: Icons */}
          <div className="flex items-center gap-1 sm:gap-2 xl:gap-3 flex-shrink-0 ml-auto">
            <Link to="/favoritos" className="hidden xl:flex items-center justify-center w-11 h-11 hover:text-primary transition-colors rounded-full hover:bg-muted" title="Favoritos">
              <Heart className="h-5 w-5" />
            </Link>

            {/* Atendimento dropdown with delay */}
            <div
              className="hidden xl:flex relative"
              onMouseEnter={atendimentoDD.handleEnter}
              onMouseLeave={atendimentoDD.handleLeave}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) atendimentoDD.close();
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  atendimentoDD.close();
                  event.currentTarget.querySelector('button')?.focus();
                }
              }}
            >
              <button
                type="button"
                aria-expanded={atendimentoDD.open}
                aria-controls={atendimentoDD.open ? 'header-help-links' : undefined}
                onClick={atendimentoDD.activate}
                className="flex min-h-11 items-center gap-1.5 text-sm hover:text-primary transition-colors px-2 rounded-md hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
              >
                <HelpCircle className="h-5 w-5" />
                <span className="font-medium hidden lg:inline">Ajuda</span>
                <ChevronDown className="h-3 w-3" />
              </button>
              {atendimentoDD.open && (
                <div
                  className="absolute top-full right-0 pt-1 z-50"
                  onMouseEnter={atendimentoDD.handleEnter}
                  onMouseLeave={atendimentoDD.handleLeave}
                >
                  <div id="header-help-links" className="bg-background border rounded-lg shadow-xl py-2 w-52 animate-fade-in">
                    <Link to="/rastreio" className="block px-4 py-2.5 text-sm hover:bg-muted transition-colors" onClick={atendimentoDD.close}>
                      📦 Rastrear Pedido
                    </Link>
                    <Link to="/atendimento" className="block px-4 py-2.5 text-sm hover:bg-muted transition-colors" onClick={atendimentoDD.close}>
                      💬 Fale Conosco
                    </Link>
                    <Link to="/faq" className="block px-4 py-2.5 text-sm hover:bg-muted transition-colors" onClick={atendimentoDD.close}>
                      ❓ Perguntas Frequentes
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <a href={SHOPIFY_ACCOUNT_URL} className="hidden xl:flex min-h-11 items-center gap-1.5 text-sm hover:text-primary transition-colors px-2 rounded-md hover:bg-muted" title="Minha Conta">
              <User className="h-5 w-5" />
              <span className="font-medium hidden lg:inline">Conta</span>
            </a>

            {/* Mobile icons */}
            <a href={SHOPIFY_ACCOUNT_URL} className="xl:hidden flex items-center justify-center w-10 h-10 min-w-[44px] min-h-[44px]" aria-label="Minha Conta">
              <User className="h-5 w-5" />
            </a>

            {/* Cart - Shopify */}
            <ShopifyCartDrawer />
          </div>
        </div>

        {/* Mobile search */}
        <div className="xl:hidden mt-2">
          <SearchPreview onSearch={handleSearch} />
        </div>
      </div>

      {/* Navigation with Mega Menu */}
      <nav className="border-t bg-background relative" ref={megaMenuRef}>
        <div className="container-custom">
          <div className="hidden xl:flex items-center w-full">
            {/* All Categories - with delay */}
            <div
              className="relative flex-shrink-0"
              onMouseEnter={() => { allCategoriesDD.handleEnter(); prefetchCategoryPage(); }}
              onMouseLeave={allCategoriesDD.handleLeave}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) allCategoriesDD.close();
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  allCategoriesDD.close();
                  event.currentTarget.querySelector('button')?.focus();
                }
              }}
            >
              <button type="button" aria-expanded={allCategoriesDD.open} aria-controls={allCategoriesDD.open ? 'header-category-links' : undefined} onClick={allCategoriesDD.activate} className="nav-link flex items-center gap-2 py-4 px-4 hover:bg-muted transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
                <Menu className="h-4 w-4" />
                Todas Categorias
                <ChevronDown className="h-3 w-3" />
              </button>
              
              {allCategoriesDD.open && (
                <div
                  className="absolute top-full left-0 pt-1 z-50"
                  onMouseEnter={allCategoriesDD.handleEnter}
                  onMouseLeave={allCategoriesDD.handleLeave}
                >
                  <div
                    id="header-category-links"
                    className="bg-background border rounded-lg shadow-xl p-6 grid grid-cols-3 sm:grid-cols-4 gap-4 animate-fade-in"
                    style={{ width: 'min(900px, 90vw)', maxHeight: '70vh', overflowY: 'auto' }}
                    ref={(el) => {
                      if (el) {
                        const rect = el.getBoundingClientRect();
                        if (rect.right > window.innerWidth - 16) {
                          el.style.left = 'auto';
                          el.style.right = '0';
                        }
                      }
                    }}
                  >
                    {collections.map((category) => (
                      <Link
                        key={category.id}
                        to={`/categoria/${category.handle}`}
                        className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors group"
                        onClick={allCategoriesDD.close}
                      >
                        {category.image?.url && (
                          <img src={resolveImageUrl(category.image.url, { width: 96 })} alt={category.title} className="w-10 h-10 rounded-md object-cover" />
                        )}
                        <span className="font-medium group-hover:text-primary transition-colors">{category.title}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Individual category links - centered */}
            <div className="flex-1 flex items-center justify-center">
              {mainCategories.map((category) => {
                const categoryProducts = (category.products?.edges ?? []).slice(0, 4);

                return (
                  <div
                    key={category.id}
                    className="relative flex-shrink-0"
                    onMouseEnter={() => handleCatEnter(category.handle)}
                    onMouseLeave={handleCatLeave}
                  >
                    <Link
                      to={`/categoria/${category.handle}`}
                      className="nav-link flex items-center gap-1 py-4 px-3 hover:bg-muted transition-colors whitespace-nowrap"
                      onMouseEnter={prefetchCategoryPage}
                    >
                      {category.title}
                    </Link>

                    {activeCatSlug === category.handle && (
                      <div
                        className="absolute top-full pt-1 z-50"
                        style={{
                          left: '50%',
                          transform: 'translateX(-50%)',
                        }}
                        onMouseEnter={() => handleCatEnter(category.handle)}
                        onMouseLeave={handleCatLeave}
                      >
                        <div
                          className="bg-background border rounded-lg shadow-xl p-6 animate-fade-in w-[min(800px,80vw)]"
                          style={{ maxWidth: 'calc(100vw - 2rem)' }}
                          ref={(el) => {
                            if (el) {
                              const rect = el.getBoundingClientRect();
                              if (rect.right > window.innerWidth - 16) {
                                el.style.left = 'auto';
                                el.style.right = '0';
                                el.style.transform = 'none';
                              }
                              if (rect.left < 16) {
                                el.style.left = '0';
                                el.style.transform = 'none';
                              }
                            }
                          }}
                        >
                          <div className="flex gap-6">
                            <div className="w-1/3">
                              <h3 className="font-bold text-lg mb-3">{category.title}</h3>
                              {category.description && (
                                <p className="text-sm text-muted-foreground mb-4 line-clamp-3">{category.description}</p>
                              )}
                              <Link
                                to={`/categoria/${category.handle}`}
                                className="inline-flex items-center text-primary font-medium hover:underline"
                                onClick={() => { setActiveCatSlug(null); }}
                              >
                                Ver todos os produtos →
                              </Link>
                            </div>

                            {/* Products grid in mega menu (direto da Shopify) */}
                            <div className="flex-1 grid grid-cols-2 gap-3">
                              {categoryProducts.length > 0 ? (
                                categoryProducts.map(({ node: product }) => {
                                  const primaryImage = product.images?.edges?.[0]?.node;
                                  const price = product.priceRange?.minVariantPrice;
                                  return (
                                    <Link
                                      key={product.id}
                                      to={`/produto/${product.handle}`}
                                      className="flex items-center gap-2 p-2 rounded-lg hover:bg-muted transition-colors"
                                      onClick={() => setActiveCatSlug(null)}
                                    >
                                      <img
                                        src={resolveImageUrl(primaryImage?.url, { width: 96 }) || '/placeholder.svg'}
                                        alt={product.title}
                                        className="w-12 h-12 rounded-lg object-cover"
                                      />
                                      <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium line-clamp-1">{product.title}</p>
                                        <p className="text-sm text-primary font-bold">
                                          {price ? formatPrice(Number(price.amount)) : ''}
                                        </p>
                                      </div>
                                    </Link>
                                  );
                                })
                              ) : (
                                <div className="col-span-2 text-center text-muted-foreground py-4">
                                  <img
                                    src={resolveImageUrl(category.image?.url, { width: 96 }) || '/placeholder.svg'}
                                    alt={category.title}
                                    className="w-24 h-24 rounded-lg object-cover mx-auto"
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Highlight button - right side */}
            <Link to={highlightUrl} className="flex-shrink-0 flex items-center gap-1.5 py-2 px-5 bg-secondary text-secondary-foreground rounded-full hover:bg-secondary/80 transition-colors font-medium text-sm ml-2">
              <HighlightIcon className="h-3.5 w-3.5" />
              {highlightText}
            </Link>
          </div>
        </div>
      </nav>

    </header>
  );
}
