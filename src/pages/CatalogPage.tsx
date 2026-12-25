import { useMemo, useRef, useState } from 'react';
import { ComingSoon } from '../components/ComingSoon';
import { Dropdown } from '../components/Dropdown';
import { HeroCarousel } from '../components/HeroCarousel';
import { ProductCard } from '../components/ProductCard';
import { ProductRail } from '../components/ProductRail';
import { SearchBar } from '../components/SearchBar';
import { liveLG, ok } from '../lib/format';
import { findProducts } from '../lib/search';
import {
  isRetroProduct,
  isSectionActive,
  resolveSectionProducts,
} from '../lib/storefront';
import type { KnownClub, Product, Settings, StorefrontConfig } from '../types';

interface CatalogPageProps {
  products: Product[];
  settings: Settings;
  storefront: StorefrontConfig;
  clubs?: KnownClub[];
  query: string;
  league: string;
  wish: Set<number>;
  isPreview?: boolean;
  onPublishPreview?: () => void;
  onExitPreview?: () => void;
  onQueryChange: (q: string) => void;
  onLeagueChange: (lg: string) => void;
  onToggleWish: (id: number) => void;
}

type TypeFilter = '' | 'Jerseys' | 'Football kits' | 'Birthday packages' | 'Retro';

const TYPE_FILTERS: ReadonlyArray<{ value: TypeFilter; label: string }> = [
  { value: '', label: 'All' },
  { value: 'Jerseys', label: 'Jerseys' },
  { value: 'Football kits', label: 'Football kits' },
  { value: 'Birthday packages', label: 'Birthday packages' },
  { value: 'Retro', label: 'Retro' },
];

export function CatalogPage({
  products,
  settings,
  storefront,
  clubs,
  query,
  league,
  wish,
  isPreview = false,
  onPublishPreview,
  onExitPreview,
  onQueryChange,
  onLeagueChange,
  onToggleWish,
}: CatalogPageProps) {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('');
  const resRef = useRef<HTMLDivElement>(null);

  const leagues = useMemo(() => liveLG(products), [products]);

  const activeSections = useMemo(
    () => storefront.sections.filter((s) => isSectionActive(s)),
    [storefront.sections]
  );

  const isFiltered = Boolean(query.trim() || league || typeFilter);

  const { stockItems, preItems } = useMemo(() => {
    const trimmed = query.trim();
    if (trimmed) {
      const r = findProducts(products, query, league, clubs);
      const applyType = (arr: Product[]) => {
        if (!typeFilter) return arr;
        if (typeFilter === 'Retro') return arr.filter((p) => isRetroProduct(p, storefront.sections));
        return arr.filter((p) => p.cat === typeFilter);
      };
      return { stockItems: applyType(r.have), preItems: applyType(r.pre) };
    }

    let base = products.filter((p) => p.pub);
    if (league) base = base.filter((p) => p.league === league);
    if (typeFilter === 'Retro') {
      base = base.filter((p) => isRetroProduct(p, storefront.sections));
    } else if (typeFilter) {
      base = base.filter((p) => p.cat === typeFilter);
    } else {
      base = base.filter((p) => ok(p));
    }
    return { stockItems: base, preItems: [] as Product[] };
  }, [products, query, league, typeFilter, clubs, storefront.sections]);

  const handleQuickSearch = (term: string) => {
    onQueryChange(term);
    window.requestAnimationFrame(() => {
      resRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleJumpSection = (sectionId: string) => {
    setTypeFilter('');
    onQueryChange('');
    onLeagueChange('');
    window.requestAnimationFrame(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const gridClass =
    'grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5';

  return (
    <>
      {isPreview && (
        <div
          role="status"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-accent bg-[#fff5f5] px-4 py-3 text-ink shadow-sm"
        >
          <div className="min-w-0">
            <b className="block text-[14px] font-semibold text-accent">
              Preview mode — unpublished draft
            </b>
            <span className="text-[12.5px] text-mut">
              Customers do not see these changes until you publish.
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {onExitPreview && (
              <button
                type="button"
                onClick={onExitPreview}
                className="min-h-[40px] rounded-full bg-white px-4 text-[13px] font-medium"
              >
                Back to Admin
              </button>
            )}
            {onPublishPreview && (
              <button
                type="button"
                onClick={onPublishPreview}
                className="min-h-[40px] rounded-full border-accent bg-accent px-5 text-[13px] font-semibold text-white hover:bg-ink"
              >
                Publish live
              </button>
            )}
          </div>
        </div>
      )}

      <div className="mb-5 text-center">
        <h1 className="mb-1.5 text-[clamp(32px,5.5vw,48px)] font-medium leading-[1.12] tracking-[-0.02em]">
          Catalog
        </h1>
        <p className="mx-auto max-w-[30em] text-mut">
          Everything in stock for your city. Tap a kit to pick your size.
        </p>
      </div>

      <HeroCarousel
        slides={storefront.slides}
        products={products}
        settings={settings}
        onQuickSearch={handleQuickSearch}
        onJumpSection={handleJumpSection}
      />

      {/* Large search bar + Category & Retro pills + League dropdown */}
      <div className="mb-7 flex flex-col gap-3">
        <SearchBar
          products={products}
          clubs={clubs}
          query={query}
          onQueryChange={onQueryChange}
        />

        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <div
            className="no-scrollbar flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-0.5"
            role="group"
            aria-label="Filter by type"
          >
            {TYPE_FILTERS.map((tf) => (
              <button
                key={tf.label}
                type="button"
                onClick={() => setTypeFilter(tf.value)}
                className={`min-h-[40px] flex-none whitespace-nowrap rounded-full px-4 py-0 text-[13.5px] font-medium ${
                  typeFilter === tf.value ? 'z-on' : 'bg-white'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>

          <Dropdown
            name="lg"
            placeholder="League"
            options={leagues}
            value={league}
            allLabel="All leagues"
            onChange={onLeagueChange}
            className="w-[200px] flex-none max-[600px]:w-full"
          />
        </div>
      </div>

      <div ref={resRef} id="res" className="scroll-mt-24">
        {isFiltered ? (
          <>
            {stockItems.length > 0 ? (
              <>
                <p className="mb-4 text-[13px] text-mut">
                  {stockItems.length} item{stockItems.length === 1 ? '' : 's'}
                  {query.trim() ? ` for “${query.trim()}”` : ''}
                  {typeFilter ? ` in ${typeFilter}` : ''}
                </p>
                <div className={gridClass}>
                  {stockItems.map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      liked={wish.has(p.id)}
                      onToggleWish={onToggleWish}
                    />
                  ))}
                </div>
              </>
            ) : !preItems.length ? (
              query.trim() ? (
                <div className="rounded-[16px] border border-dashed border-line bg-white px-6 py-12 text-center">
                  <b className="block text-[17px] font-semibold text-ink">No club found</b>
                  <p className="mx-auto mt-1.5 max-w-[30em] text-[14px] text-mut">
                    Try a club in the Premier League, La Liga, Serie A, Bundesliga, Ligue 1, or a
                    national team in our catalog.
                  </p>
                </div>
              ) : (
                <ComingSoon />
              )
            ) : null}

            {preItems.length > 0 && (
              <div className="mt-8">
                <span className="mb-2 inline-block rounded-full bg-pill px-3 py-1 text-[12px] font-medium">
                  {stockItems.length ? 'Also available to pre-order' : 'Out of stock right now'}
                </span>
                <p className="mb-4 text-[13.5px] text-mut">
                  Not in stock, but you can pre-order these. Tap one to see sizes.
                </p>
                <div className={gridClass}>
                  {preItems.map((p) => (
                    <ProductCard
                      key={p.href || p.id}
                      product={p}
                      liked={wish.has(p.id)}
                      onToggleWish={onToggleWish}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          /* Default homepage: render Storefront sections in exact admin-controlled order */
          <div>
            {activeSections.map((sec) => {
              const items = resolveSectionProducts(sec, products, activeSections);
              if (!items.length) return null;

              if (sec.layout === 'horizontal') {
                return (
                  <ProductRail
                    key={sec.id}
                    id={sec.id}
                    sectionId={sec.id}
                    sectionPrices={sec.sectionPrices}
                    title={sec.title}
                    subtitle={sec.subtitle}
                    items={items}
                    wish={wish}
                    onToggleWish={onToggleWish}
                  />
                );
              }

              return (
                <section key={sec.id} id={sec.id} className="mb-12 scroll-mt-28">
                  <div className="mb-4">
                    <h2 className="m-0 text-[clamp(21px,3.8vw,28px)] font-medium leading-[1.2] tracking-[-0.02em]">
                      <i className="mr-[6px] not-italic text-accent">/</i> {sec.title}
                    </h2>
                    {sec.subtitle && (
                      <p className="mt-1 text-[13.5px] text-mut">{sec.subtitle}</p>
                    )}
                  </div>
                  <div className={gridClass}>
                    {items.map((p) => (
                      <ProductCard
                        key={p.id}
                        product={p}
                        liked={wish.has(p.id)}
                        onToggleWish={onToggleWish}
                        sectionId={sec.id}
                        offerPrice={sec.sectionPrices?.[p.id]}
                      />
                    ))}
                  </div>
                </section>
              );
            })}

            {activeSections.length === 0 && <ComingSoon />}
          </div>
        )}
      </div>
    </>
  );
}
