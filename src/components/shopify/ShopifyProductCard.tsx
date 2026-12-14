import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Bell } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useShopifyFavoritesStore } from '@/stores/shopifyFavoritesStore';
import { useShopifyCartStore } from '@/stores/shopifyCartStore';
import {
  formatCurrency,
  getPixPriceForDisplay,
  getPixDiscountAmount,
  shouldApplyPixDiscount,
  getInstallmentDisplay,
} from '@/lib/pricingEngine';
import { usePricingConfig } from '@/hooks/usePricingConfig';
import type { ShopifyProduct } from '@/lib/shopify/types';
import { resolveImageUrl, shopifySrcSet } from '@/lib/imageUrl';

interface Props {
  product: ShopifyProduct;
}

const LOW_STOCK_THRESHOLD = 3;

export function ShopifyProductCard({ product }: Props) {
  const node = product.node;
  const favorite = useShopifyFavoritesStore((s) => s.handles.includes(node.handle));
  const toggleFavorite = useShopifyFavoritesStore((s) => s.toggle);
  const addItem = useShopifyCartStore((s) => s.addItem);
  const isLoading = useShopifyCartStore((s) => s.isLoading);
  const { data: pricingConfig } = usePricingConfig();

  const primaryImage = node.images.edges[0]?.node;
  const secondaryImage = node.images.edges[1]?.node;

  const minPrice = parseFloat(node.priceRange.minVariantPrice.amount);
  const compareAtMin = node.compareAtPriceRange?.minVariantPrice?.amount
    ? parseFloat(node.compareAtPriceRange.minVariantPrice.amount)
    : 0;
  const hasDiscount = compareAtMin > minPrice;
  const discountPct = hasDiscount ? Math.round((1 - minPrice / compareAtMin) * 100) : 0;

  const isOutOfStock = !node.availableForSale;

  // Soma de estoque informado pelas variantes (quando Shopify retorna quantityAvailable)
  const totalStock = useMemo(() => {
    const variants = node.variants?.edges ?? [];
    let sum = 0;
    let anyKnown = false;
    for (const v of variants) {
      const q = (v.node as any).quantityAvailable;
      if (typeof q === 'number') {
        anyKnown = true;
        sum += q;
      }
    }
    return anyKnown ? sum : null;
  }, [node.variants]);

  const isLowStock =
    !isOutOfStock && totalStock !== null && totalStock > 0 && totalStock <= LOW_STOCK_THRESHOLD;

  // PIX + parcelamento (regras vindas do Supabase)
  const applyPix = useMemo(
    () => (pricingConfig ? shouldApplyPixDiscount(pricingConfig, hasDiscount) : true),
    [pricingConfig, hasDiscount],
  );
  const pixPrice = useMemo(
    () => (pricingConfig ? getPixPriceForDisplay(minPrice, pricingConfig, hasDiscount) : minPrice),
    [pricingConfig, minPrice, hasDiscount],
  );
  const pixDiscountAmount = useMemo(
    () => (pricingConfig ? getPixDiscountAmount(minPrice, pricingConfig, hasDiscount) : 0),
    [pricingConfig, minPrice, hasDiscount],
  );
  const installmentDisplay = useMemo(
    () => (pricingConfig ? getInstallmentDisplay(minPrice, pricingConfig, hasDiscount) : null),
    [pricingConfig, minPrice, hasDiscount],
  );

  const productUrl = `/produto/${node.handle}`;
  const firstAvailableVariant =
    node.variants.edges.find((v) => v.node.availableForSale)?.node || node.variants.edges[0]?.node;

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!firstAvailableVariant || isOutOfStock) return;
    await addItem({
      product: {
        id: node.id,
        title: node.title,
        handle: node.handle,
        image: primaryImage ?? null,
      },
      variantId: firstAvailableVariant.id,
      variantTitle: firstAvailableVariant.title,
      price: firstAvailableVariant.price,
      quantity: 1,
      selectedOptions: firstAvailableVariant.selectedOptions || [],
    });
  };

  return (
    <Link
      to={productUrl}
      className={`group/product card-product card-lift block rounded-lg overflow-hidden shadow-sm hover:shadow-md bg-background border border-border/40 ${
        isOutOfStock ? 'opacity-65' : ''
      }`}
    >
      <div className="relative aspect-square overflow-hidden bg-muted">
        {primaryImage ? (
          <img
            src={resolveImageUrl(primaryImage.url, { width: 540 })}
            srcSet={shopifySrcSet(primaryImage.url, [360, 540, 720])}
            sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 48vw"
            alt={primaryImage.altText || node.title}
            className={`w-full h-full object-cover transition-all duration-500 ${
              secondaryImage ? 'md:[@media(hover:hover)_and_(pointer:fine)]:group-hover/product:opacity-0' : '[@media(hover:hover)_and_(pointer:fine)]:group-hover/product:scale-110'
            }`}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
            Sem imagem
          </div>
        )}
        {secondaryImage && (
          <img
            src={resolveImageUrl(secondaryImage.url, { width: 540 })}
            srcSet={shopifySrcSet(secondaryImage.url, [360, 540, 720])}
            sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 48vw"
            alt={`${node.title} - foto alternativa`}
            className="absolute inset-0 hidden md:block w-full h-full object-cover opacity-0 transition-opacity duration-300 [@media(hover:hover)_and_(pointer:fine)]:group-hover/product:opacity-100"
            loading="lazy"
            decoding="async"
          />
        )}

        <div className="absolute top-2 left-2 flex flex-col gap-1 max-w-[calc(100%-3rem)]">
          {isOutOfStock && (
            <Badge variant="secondary" className="text-[10px] truncate bg-muted-foreground text-background">
              Sem estoque
            </Badge>
          )}
          {isLowStock && (
            <Badge className="text-[10px] truncate bg-primary text-primary-foreground">
              Últimas unidades
            </Badge>
          )}
          {hasDiscount && !isOutOfStock && (
            <Badge className="badge-sale text-[10px] truncate">-{discountPct}%</Badge>
          )}
        </div>

        <button
          type="button"
          aria-label={favorite ? 'Remover dos favoritos' : 'Favoritar'}
          aria-pressed={favorite}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleFavorite(node.handle);
          }}
          className="absolute top-1 right-1 flex h-11 w-11 items-center justify-center bg-background/80 rounded-full hover:bg-background transition-all shadow-sm"
        >
          <Heart className={`h-4 w-4 ${favorite ? 'fill-primary text-primary' : 'text-muted-foreground'}`} />
        </button>

        {firstAvailableVariant && (
          <button
            type="button"
            onClick={(event) => { if (!isOutOfStock) handleQuickAdd(event); }}
            disabled={isLoading}
            className="absolute bottom-1 right-1 flex h-11 w-11 items-center justify-center bg-primary text-primary-foreground rounded-full opacity-100 [@media(hover:hover)_and_(pointer:fine)]:md:opacity-0 md:group-hover/product:opacity-100 transition-all duration-200 hover:bg-primary/90 shadow-lg btn-press disabled:opacity-50"
            aria-label={isOutOfStock ? `Pedir aviso de reposição de ${node.title}` : `Adicionar ${node.title} ao carrinho`}
            title={isOutOfStock ? 'Avise-me quando chegar' : 'Comprar'}
          >
            {isOutOfStock ? <Bell className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
          </button>
        )}
      </div>

      <div className="p-3">
        <h3 className="font-medium text-foreground group-hover/product:text-primary transition-colors line-clamp-2 text-sm leading-snug min-h-[2.5rem]">
          {node.title}
        </h3>
        {isOutOfStock && <p className="mt-1 text-xs font-medium text-primary">Avise-me quando chegar</p>}
        <div className="mt-2 space-y-0.5">
          {hasDiscount ? (
            <>
              <p className="price-original text-xs line-through text-muted-foreground">
                {formatCurrency(compareAtMin)}
              </p>
              <p className="text-base font-bold text-primary">{formatCurrency(minPrice)}</p>
            </>
          ) : (
            <p className="price-current text-base font-bold">{formatCurrency(minPrice)}</p>
          )}
          {applyPix && pixDiscountAmount > 0 && (
            <p className="text-xs leading-relaxed font-semibold text-primary">
              {formatCurrency(pixPrice)} no PIX
            </p>
          )}
          {installmentDisplay && (
            <p className="text-xs leading-relaxed font-medium text-foreground/80 pt-0.5">
              {installmentDisplay.primaryText}
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}
