import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useHorizontalScrollAxisLock } from '@/hooks/useHorizontalScrollAxisLock';
import { useShopifyCollections } from '@/hooks/useShopifyCollections';
import { resolveImageUrl } from '@/lib/imageUrl';

export function CategoryGrid() {
  const { data: collections, isLoading } = useShopifyCollections({ first: 20, productsPerCollection: 1 });
  const scrollRef = useHorizontalScrollAxisLock(!isLoading);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: direction === 'left' ? -200 : 200, behavior: 'smooth' });
    }
  };

  if (isLoading) {
    return (
      <section className="py-12">
        <div className="container-custom">
          <h2 className="text-2xl font-bold text-center mb-8">Navegue por Categorias</h2>
          <div className="flex gap-6 overflow-hidden">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="animate-pulse flex-shrink-0">
                <div className="w-[150px] h-[150px] bg-muted rounded-full mb-3" />
                <div className="h-4 bg-muted rounded w-2/3 mx-auto" />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-12">
      <div className="container-custom">
        <h2 className="text-xl sm:text-2xl font-bold text-center mb-2">Navegue por Categorias</h2>
        <div className="w-16 h-1 bg-secondary mx-auto mb-8" />

        <div className="relative">
          <Button
            variant="outline"
            size="icon"
            onClick={() => scroll('left')}
            aria-label="Ver categorias anteriores"
            title="Ver categorias anteriores"
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 h-11 w-11 bg-background shadow-lg rounded-full hidden md:flex"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => scroll('right')}
            aria-label="Ver mais categorias"
            title="Ver mais categorias"
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 h-11 w-11 bg-background shadow-lg rounded-full hidden md:flex"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </Button>

          {/* Mobile fade gradients to indicate scrollable content */}
          <div
            className="absolute left-0 top-0 bottom-4 w-6 z-[1] pointer-events-none md:hidden"
            style={{ background: 'linear-gradient(to right, hsl(var(--background)), transparent)' }}
          />
          <div
            className="absolute right-0 top-0 bottom-4 w-6 z-[1] pointer-events-none md:hidden"
            style={{ background: 'linear-gradient(to left, hsl(var(--background)), transparent)' }}
          />

          <div
            ref={scrollRef}
            className="flex gap-6 overflow-x-auto scrollbar-hide pb-4 snap-x snap-mandatory cursor-grab active:cursor-grabbing"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', WebkitOverflowScrolling: 'touch' }}
          >
            {collections?.map(({ node: collection }) => {
              const previewImage = collection.image ?? collection.products?.edges[0]?.node.images.edges[0]?.node;

              return (
              <Link
                key={collection.id}
                to={`/categoria/${collection.handle}`}
                className="group text-center flex-shrink-0 snap-start"
              >
                <div className="w-[90px] h-[90px] sm:w-[120px] sm:h-[120px] md:w-[150px] md:h-[150px] rounded-full overflow-hidden bg-muted mb-2 sm:mb-3 mx-auto ring-2 ring-transparent group-hover:ring-primary transition-all">
                  {previewImage ? (
                    <img
                      src={resolveImageUrl(previewImage.url, { width: 300 })}
                      alt={previewImage.altText || collection.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      loading="lazy"
                      decoding="async"
                      width={150}
                      height={150}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center px-3 text-center text-xs text-muted-foreground">
                      {collection.title}
                    </div>
                  )}
                </div>
                <h3 className="font-medium text-foreground group-hover:text-primary transition-colors text-xs sm:text-sm md:text-base">
                  {collection.title}
                </h3>
              </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
