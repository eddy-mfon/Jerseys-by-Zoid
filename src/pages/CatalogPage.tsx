import { useMemo, useRef } from 'react';
import { Dropdown } from '../components/Dropdown';
import { HeroCarousel } from '../components/HeroCarousel';
import { Icon } from '../components/Icons';
import { ProductCard } from '../components/ProductCard';
import { liveLG, ok } from '../lib/format';
import { findProducts } from '../lib/search';
import type { Product, Settings } from '../types';

interface CatalogPageProps {
  products: Product[];
  settings: Settings;
  query: string;
  league: string;
  wish: Set<number>;
  onQueryChange: (q: string) => void;
  onLeagueChange: (lg: string) => void;
  onToggleWish: (id: number) => void;
}

const SEASON_GROUPS: readonly string[] = ['New season', 'Old season', ''];

export function CatalogPage({
  products,
  settings,
  query,
  league,
  wish,
  onQueryChange,
  onLeagueChange,
  onToggleWish,
}: CatalogPageProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const resRef = useRef<HTMLDivElement>(null);

  const leagues = useMemo(() => liveLG(products), [products]);

  const { stockItems, preItems } = useMemo(() => {
    const r = findProducts(products, query, league);
    const have = query.trim()
      ? r.have
      : products.filter((p) => ok(p) && (!league || p.league === league));
    return { stockItems: have, preItems: r.pre };
  }, [products, query, league]);

  const handleQuickSearch = (term: string) => {
    onQueryChange(term);
    window.requestAnimationFrame(() => {
      resRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  return (
    <>
      <div className="mb-[30px] text-center">
        <h1 className="mb-[10px] text-[clamp(34px,6vw,52px)] font-medium leading-[1.15] tracking-[-0.02em]">
          Catalog
        </h1>
        <p className="mx-auto mb-[22px] max-w-[30em] text-mut">
          Everything in stock for your city. Tap a kit to pick your size.
        </p>
      </div>

      <HeroCarousel products={products} settings={settings} onQuickSearch={handleQuickSearch} />

      <div className="mx-auto mb-7 flex max-w-[640px] items-stretch gap-3 max-[560px]:flex-col">
        <div className="flex min-h-[48px] flex-1 items-center gap-[10px] rounded-[12px] border border-line bg-white py-0 pl-4 pr-[6px] transition-[0.2s] focus-within:shadow-[0_0_0_2px_var(--a)]">
          <Icon name="s" size={18} />
          <input
            ref={inputRef}
            id="q"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search a club, e.g. Arsenal"
            aria-label="Search a club"
            autoComplete="off"
            enterKeyHint="search"
            className="m-0 border-0 bg-transparent px-0 py-3 focus-visible:outline-none"
          />
          {query && (
            <button
              type="button"
              id="qx"
              aria-label="Clear search"
              onClick={() => {
                onQueryChange('');
                inputRef.current?.focus();
              }}
              className="z-ib grid min-h-[34px] w-[34px] flex-none place-items-center rounded-full p-0 hover:bg-ink hover:text-white"
            >
              <Icon name="x" size={14} />
            </button>
          )}
        </div>
        <Dropdown
          name="lg"
          placeholder="League"
          options={leagues}
          value={league}
          allLabel="All leagues"
          onChange={onLeagueChange}
          className="flex-[0_0_200px] max-[560px]:flex-none"
        />
      </div>

      <div ref={resRef} id="res">
        {stockItems.length > 0 ? (
          <>
            <p className="mb-1 mt-[-10px] text-center text-mut">
              {stockItems.length} jersey{stockItems.length > 1 ? 's' : ''}
            </p>
            {SEASON_GROUPS.map((season) => {
              const items = stockItems.filter((p) => p.season === season);
              if (!items.length) return null;
              return (
                <div key={season || 'more'}>
                  <span className="mb-3 mt-[26px] inline-block rounded-full bg-pill px-3 py-1 text-[12px]">
                    {season || 'More'}
                  </span>
                  <div className="mt-[14px] grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-x-[18px] gap-y-7">
                    {items.map((p) => (
                      <ProductCard
                        key={p.id}
                        product={p}
                        liked={wish.has(p.id)}
                        onToggleWish={onToggleWish}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </>
        ) : !preItems.length ? (
          <p className="p-[18px] text-center text-mut">
            No jerseys match. Try another club or league.
          </p>
        ) : null}

        {preItems.length > 0 && (
          <>
            <span className="mb-3 mt-[26px] inline-block rounded-full bg-pill px-3 py-1 text-[12px]">
              {stockItems.length ? 'Also available to pre-order' : 'Out of stock right now'}
            </span>
            <p className="mb-[10px] mt-[-4px] text-mut">
              Not in stock, but you can pre-order these. Tap one to see sizes.
            </p>
            <div className="mt-[14px] grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-x-[18px] gap-y-7">
              {preItems.map((p) => (
                <ProductCard
                  key={p.href || p.id}
                  product={p}
                  liked={wish.has(p.id)}
                  onToggleWish={onToggleWish}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
