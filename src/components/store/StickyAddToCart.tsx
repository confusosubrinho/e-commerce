import { ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/pricingEngine';
import { useRef } from 'react';
import { useElementCssHeight } from '@/hooks/useElementCssHeight';

interface StickyAddToCartProps {
  productName: string;
  currentPrice: number;
  isInStock: boolean;
  hasSelectedVariant: boolean;
  needsColor: boolean;
  needsSize: boolean;
  onAddToCart: () => void;
  onRestock?: () => void;
  onScrollToVariant: () => void;
  visible: boolean;
}

export function StickyAddToCart({
  productName,
  currentPrice,
  isInStock,
  hasSelectedVariant,
  needsColor,
  needsSize,
  onAddToCart,
  onRestock,
  onScrollToVariant,
  visible,
}: StickyAddToCartProps) {
  const barRef = useRef<HTMLDivElement>(null);
  useElementCssHeight(barRef, '--mobile-buy-bar-height', visible);
  if (!visible) return null;

  const handleClick = () => {
    if (!isInStock && onRestock) { onRestock(); return; }
    if (!hasSelectedVariant) {
      onScrollToVariant();
      return;
    }
    // Variant already selected → add to cart directly
    onAddToCart();
  };

  const missingLabel = needsSize && needsColor
    ? 'Selecione cor e tamanho'
    : needsSize
    ? 'Selecione o tamanho'
    : needsColor
    ? 'Selecione a cor'
    : '';

  return (
    <div ref={barRef} data-mobile-buy-bar className="fixed bottom-0 left-0 right-0 z-40 bg-background border-t border-border shadow-[0_-2px_10px_rgba(0,0,0,0.08)] safe-area-pb animate-slide-up md:hidden">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 py-3">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{productName}</p>
          <p className="text-base font-bold text-foreground">{formatCurrency(currentPrice)}</p>
        </div>
        <Button
          onClick={handleClick}
          disabled={!isInStock && !onRestock}
          className="max-w-[55vw] rounded-full min-h-12 h-auto py-3 px-4 whitespace-normal text-sm font-semibold"
        >
          {!isInStock
            ? onRestock ? 'Avise-me' : 'Indisponível'
            : !hasSelectedVariant
            ? missingLabel || 'Selecionar'
            : <><ShoppingBag className="h-4 w-4 mr-1.5" />Comprar</>}
        </Button>
      </div>
    </div>
  );
}
