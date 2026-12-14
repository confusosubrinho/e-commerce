import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { ExternalLink, Loader2, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useShopifyCartStore } from '@/stores/shopifyCartStore';
import { useCartDrawerStore } from '@/stores/cartDrawerStore';
import { formatCurrency } from '@/lib/pricingEngine';
import { useYampiCheckout } from '@/hooks/useYampiCheckout';
import { resolveImageUrl } from '@/lib/imageUrl';
import { CartRecommendations } from './CartRecommendations';

interface Props {
  /** Renderiza o trigger interno (default true). Se false, controle via `open`/`onOpenChange`. */
  withTrigger?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function ShopifyCartDrawer({ withTrigger = true, open, onOpenChange }: Props) {
  const navigate = useNavigate();
  const globalOpen = useCartDrawerStore((s) => s.isOpen);
  const globalSetOpen = useCartDrawerStore((s) => s.setOpen);
  const isOpen = open ?? globalOpen;
  const setIsOpen = onOpenChange ?? globalSetOpen;


  const { items, isLoading, isSyncing, updateQuantity, removeItem, syncCart } = useShopifyCartStore();

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = items.reduce((sum, i) => sum + parseFloat(i.price.amount) * i.quantity, 0);

  useEffect(() => {
    if (isOpen) syncCart();
  }, [isOpen, syncCart]);

  const { handleCheckout, isRedirecting, checkoutError } = useYampiCheckout(() => setIsOpen(false));
  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      {withTrigger && (
        <SheetTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className="relative rounded-full border-2 border-primary bg-primary text-primary-foreground hover:bg-primary/90 min-w-[44px] min-h-[44px]"
            aria-label={
              totalItems > 0
                ? `Carrinho de compras, ${totalItems} ${totalItems === 1 ? 'item' : 'itens'}`
                : 'Abrir carrinho de compras'
            }
          >
            <ShoppingBag className="h-5 w-5" />
            {totalItems > 0 && (
              <span className="absolute -top-2 -right-2 bg-secondary text-secondary-foreground text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold">
                {totalItems}
              </span>
            )}
          </Button>
        </SheetTrigger>
      )}
      <SheetContent className="w-full max-w-full sm:max-w-lg flex flex-col p-0">
        <SheetHeader className="shrink-0 p-4 pr-16 pb-0">
          <SheetTitle>Carrinho de Compras</SheetTitle>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="text-center py-12 px-4">
            <ShoppingBag className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Seu carrinho está vazio</p>
            <Button className="mt-4" onClick={() => setIsOpen(false)}>
              Continuar comprando
            </Button>
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3">
              <div className="space-y-3">
                {items.map((item) => (
                  <div key={item.variantId} className="flex gap-3 border-b pb-3">
                    {item.product.image ? (
                      <img
                        src={resolveImageUrl(item.product.image.url, { width: 128 })}
                        alt={item.product.title}
                        className="w-16 h-16 object-cover rounded-lg flex-shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-lg bg-muted flex-shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between gap-1">
                        <div className="min-w-0">
                          <p className="font-medium text-sm line-clamp-1">{item.product.title}</p>
                          {item.selectedOptions.length > 0 && (
                            <p className="text-xs text-muted-foreground">
                              {item.selectedOptions.map((o) => o.value).join(' · ')}
                            </p>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-11 w-11 flex-shrink-0 text-muted-foreground hover:text-destructive"
                          onClick={() => removeItem(item.variantId)}
                          aria-label={`Remover ${item.product.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5">
                        <div className="flex shrink-0 items-center border rounded-lg">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-11 w-11"
                            aria-label={`Diminuir quantidade de ${item.product.title}`}
                            onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-5 text-center text-xs">{item.quantity}</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-11 w-11"
                            aria-label={`Aumentar quantidade de ${item.product.title}`}
                            onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                        <p className="font-bold text-sm">
                          {formatCurrency(parseFloat(item.price.amount) * item.quantity)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4"><CartRecommendations subtotal={totalPrice} active={isOpen} onNavigate={() => setIsOpen(false)} /></div>
            </div>

            <div className="shrink-0 border-t px-4 py-3 space-y-2 bg-background pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <div className="flex justify-between text-base font-bold">
                <span>Total:</span>
                <span>{formatCurrency(totalPrice)}</span>
              </div>
              <Button
                onClick={handleCheckout}
                className="w-full min-h-11"
                size="sm"
                disabled={isLoading || isSyncing || isRedirecting || items.length === 0}
              >
                {isLoading || isSyncing || isRedirecting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <ExternalLink className="w-4 h-4 mr-2" />
                    {checkoutError ? 'Tentar novamente' : 'Finalizar Compra'}
                  </>
                )}
              </Button>
              {checkoutError && <p role="alert" className="text-sm text-destructive">{checkoutError}</p>}
              <Button
                variant="outline"
                className="w-full min-h-11"
                size="sm"
                onClick={() => {
                  setIsOpen(false);
                  navigate('/carrinho');
                }}
              >
                Ver carrinho
              </Button>
              <p className="text-xs text-muted-foreground text-center">
                Pagamento processado em ambiente seguro
              </p>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
