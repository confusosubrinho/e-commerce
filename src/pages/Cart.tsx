import { Link } from 'react-router-dom';
import { StoreLayout } from '@/components/store/StoreLayout';
import { Button } from '@/components/ui/button';
import { ExternalLink, Loader2, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useShopifyCartStore } from '@/stores/shopifyCartStore';
import { formatCurrency } from '@/lib/pricingEngine';
import { useYampiCheckout } from '@/hooks/useYampiCheckout';
import { PageSEO } from '@/components/seo/PageSEO';
import { resolveImageUrl } from '@/lib/imageUrl';
import { CartRecommendations } from '@/components/shopify/CartRecommendations';

const Cart = () => {
  const { items, isLoading, isSyncing, updateQuantity, removeItem } = useShopifyCartStore();
  const totalPrice = items.reduce((sum, i) => sum + parseFloat(i.price.amount) * i.quantity, 0);

  const { handleCheckout, isRedirecting, checkoutError } = useYampiCheckout();
  return (
    <StoreLayout>
      <PageSEO title="Meu carrinho | Vanessa Lima Shoes" path="/carrinho" noindex />
      <div className="container-custom py-8 max-w-4xl">
        <h1 className="text-2xl md:text-3xl font-bold mb-6">Meu carrinho</h1>

        {items.length === 0 ? (
          <div className="text-center py-16 border rounded-lg bg-muted/30">
            <ShoppingBag className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-lg">Seu carrinho está vazio</p>
            <Button asChild className="mt-4">
              <Link to="/">Continuar comprando</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="min-w-0 lg:col-span-2 space-y-3">
              {items.map((item) => (
                <div
                  key={item.variantId}
                  className="grid grid-cols-[4rem_minmax(0,1fr)_2.75rem] sm:grid-cols-[6rem_minmax(0,1fr)_2.75rem] gap-2 sm:gap-4 p-3 border rounded-lg bg-background"
                >
                  {item.product.image ? (
                    <img
                      src={resolveImageUrl(item.product.image.url, { width: 192 })}
                      alt={item.product.title}
                      className="w-16 h-16 sm:w-24 sm:h-24 object-cover rounded-lg"
                    />
                  ) : (
                    <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-lg bg-muted" />
                  )}
                  <div className="flex-1 min-w-0">
                    <Link
                      to={`/produto/${item.product.handle}`}
                      className="font-medium hover:text-primary line-clamp-2"
                    >
                      {item.product.title}
                    </Link>
                    {item.selectedOptions.length > 0 && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {item.selectedOptions.map((o) => o.value).join(' · ')}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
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
                        <span className="min-w-6 text-center text-sm">{item.quantity}</span>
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
                      <p className="font-bold break-words">
                        {formatCurrency(parseFloat(item.price.amount) * item.quantity)}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-11 w-11 text-muted-foreground hover:text-destructive self-start"
                    onClick={() => removeItem(item.variantId)}
                    aria-label={`Remover ${item.product.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <div className="pt-4">
                <CartRecommendations subtotal={totalPrice} active onNavigate={() => undefined} />
              </div>
            </div>

            <aside className="min-w-0 space-y-3 p-4 border rounded-lg bg-background h-fit lg:sticky lg:top-[calc(var(--store-header-height,10rem)+1rem)]">
              <h2 className="font-semibold">Resumo</h2>
              <div className="flex justify-between text-base font-bold pt-2 border-t">
                <span>Total</span>
                <span>{formatCurrency(totalPrice)}</span>
              </div>
              <Button
                onClick={handleCheckout}
                className="w-full min-h-11 h-auto py-3 whitespace-normal"
                disabled={isLoading || isSyncing || isRedirecting || items.length === 0}
              >
                {isLoading || isSyncing || isRedirecting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <ExternalLink className="w-4 h-4 mr-2" /> {checkoutError ? 'Tentar novamente' : 'Finalizar Compra'}
                  </>
                )}
              </Button>
              {checkoutError && <p role="alert" className="text-sm text-destructive">{checkoutError}</p>}
              <p className="text-xs text-muted-foreground text-center">
                Frete e cupons são calculados no checkout seguro.
              </p>
            </aside>
          </div>
        )}
      </div>
    </StoreLayout>
  );
};

export default Cart;
