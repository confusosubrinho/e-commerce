import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Loader2, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { resolveImageUrl } from '@/lib/imageUrl';
import { useShopifyProducts } from '@/hooks/useShopifyProducts';
import { formatPrice } from '@/lib/formatters';

const DEBOUNCE_MS = 400;

interface SearchPreviewProps {
  onSearch: (query: string) => void;
  onFocus?: () => void;
  className?: string;
}

export function SearchPreview({ onSearch, onFocus, className }: SearchPreviewProps) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (query.trim().length < 2) {
      setDebouncedQuery('');
      return;
    }
    const t = setTimeout(() => setDebouncedQuery(query.trim()), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [query]);

  const { data: edges, isLoading, isFetched } = useShopifyProducts({ first: 6, query: debouncedQuery, sortKey: 'RELEVANCE', enabled: debouncedQuery.length >= 2 });
  const results = useMemo(() => edges?.map(({ node }) => node) ?? [], [edges]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (debouncedQuery && isFetched) setIsOpen(true);
    if (query.length < 2) setIsOpen(false);
  }, [debouncedQuery, isFetched, query.length]);

  // Reset highlight when results change
  useEffect(() => {
    setHighlightedIndex(-1);
  }, [results]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query);
      setIsOpen(false);
    }
  };

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!isOpen || results.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex(prev => (prev < results.length - 1 ? prev + 1 : 0));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex(prev => (prev > 0 ? prev - 1 : results.length - 1));
        break;
      case 'Enter':
        if (highlightedIndex >= 0 && highlightedIndex < results.length) {
          e.preventDefault();
          const product = results[highlightedIndex];
          setIsOpen(false);
          setQuery('');
          navigate(`/produto/${product.handle}`);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setHighlightedIndex(-1);
        break;
    }
  }, [isOpen, results, highlightedIndex, navigate]);


  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <form onSubmit={handleSubmit} className="w-full">
        <div className="relative w-full">
          <Input
            type="search"
            placeholder="O que deseja procurar?"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => {
              if (query.length >= 2 && results.length > 0) setIsOpen(true);
              onFocus?.();
            }}
            onKeyDown={handleKeyDown}
            className={`w-full h-12 pl-5 ${query ? 'pr-28' : 'pr-14'} text-base rounded-full border-2 border-muted bg-muted/50 focus:bg-background focus:border-primary`}
            aria-label="Buscar produtos"
            role="combobox"
            aria-expanded={isOpen}
            aria-autocomplete="list"
            aria-activedescendant={highlightedIndex >= 0 ? `search-result-${highlightedIndex}` : undefined}
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setIsOpen(false);
              }}
              className="absolute right-14 top-1/2 -translate-y-1/2 h-11 w-11 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              aria-label="Limpar busca"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <Button
            type="submit"
            variant="ghost"
            size="icon"
            className="absolute right-1 top-1/2 -translate-y-1/2 h-11 w-11 rounded-full"
            aria-label="Executar busca"
          >
            {isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Search className="h-5 w-5" />
            )}
          </Button>
        </div>
      </form>

      {/* Search Results Preview */}
      {isOpen && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-background border rounded-lg shadow-xl z-50 max-h-[min(400px,calc(100dvh-var(--store-header-height,10rem)-1rem))] overflow-y-auto overscroll-contain" role="listbox">
          <div className="p-2">
            {results.map((product, index) => {
              const primaryImage = product.images.edges[0]?.node;
              const price = Number(product.priceRange.minVariantPrice.amount);
              const compareAt = Number(product.compareAtPriceRange?.minVariantPrice.amount ?? 0);
              const hasDiscount = compareAt > price;

              return (
                <Link
                  key={product.id}
                  id={`search-result-${index}`}
                  to={`/produto/${product.handle}`}
                  onClick={() => {
                    setIsOpen(false);
                    setQuery('');
                  }}
                  className={`flex items-center gap-3 p-2 rounded-lg transition-colors ${
                    index === highlightedIndex ? 'bg-accent' : 'hover:bg-muted'
                  }`}
                  role="option"
                  aria-selected={index === highlightedIndex}
                >
                  <img
                    src={resolveImageUrl(primaryImage?.url, { width: 112 })}
                    alt={product.title}
                    className="w-14 h-14 rounded-lg object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm line-clamp-1">{product.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      {hasDiscount ? (
                        <>
                          <span className="text-xs line-through text-muted-foreground">
                            {formatPrice(compareAt || price)}
                          </span>
                          <span className="text-sm font-bold text-primary">
                            {formatPrice(price)}
                          </span>
                        </>
                      ) : (
                        <span className="text-sm font-medium">
                          {formatPrice(compareAt || price)}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
          <div className="border-t p-2">
            <Button
              variant="ghost"
              className="w-full justify-center text-primary"
              onClick={() => {
                onSearch(query);
                setIsOpen(false);
              }}
            >
              Ver todos os resultados para "{query}"
            </Button>
          </div>
        </div>
      )}

      {isOpen && query.length >= 2 && results.length === 0 && !isLoading && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-background border rounded-lg shadow-xl z-50 p-4 text-center text-muted-foreground">
          Nenhum produto encontrado para "{query}"
        </div>
      )}
    </div>
  );
}
