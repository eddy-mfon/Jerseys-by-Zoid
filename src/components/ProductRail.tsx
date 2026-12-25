import { useRef } from 'react';
import { Icon } from './Icons';
import { ProductCard } from './ProductCard';
import type { Product } from '../types';

interface ProductRailProps {
  items: Product[];
  title: string;
  subtitle?: string;
  id?: string;
  sectionId?: string;
  sectionPrices?: Record<number, number>;
  showAll?: boolean;
  onGoCatalog?: () => void;
  wish: Set<number>;
  onToggleWish: (id: number) => void;
}

export function ProductRail({
  items,
  title,
  subtitle,
  id,
  sectionId,
  sectionPrices,
  showAll = false,
  onGoCatalog,
  wish,
  onToggleWish,
}: ProductRailProps) {
  const railRef = useRef<HTMLDivElement>(null);

  if (!items.length) return null;

  const scrollBy = (dir: number) => {
    railRef.current?.scrollBy({ left: dir * 280, behavior: 'smooth' });
  };

  return (
    <section id={id} className="mb-11 scroll-mt-28">
      <div className="mb-[14px] mt-[8px] flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="m-0 text-[clamp(21px,3.8vw,28px)] font-medium leading-[1.2] tracking-[-0.02em]">
            <i className="mr-[6px] not-italic text-accent">/</i> {title}
          </h2>
          {subtitle && (
            <p className="mt-1 text-[13.5px] text-mut">{subtitle}</p>
          )}
        </div>
        <div className="flex flex-none items-center gap-2">
          {showAll && (
            <a
              className="mr-[10px] text-[13px] text-ink no-underline"
              href="#catalog"
              onClick={(e) => {
                if (onGoCatalog) {
                  e.preventDefault();
                  onGoCatalog();
                }
              }}
            >
              View catalog
            </a>
          )}
          <button
            type="button"
            className="grid min-h-[38px] w-[38px] place-items-center rounded-full p-0"
            onClick={() => scrollBy(-1)}
            aria-label={`Previous in ${title}`}
          >
            <Icon name="l" size={16} />
          </button>
          <button
            type="button"
            className="grid min-h-[38px] w-[38px] place-items-center rounded-full p-0"
            onClick={() => scrollBy(1)}
            aria-label={`Next in ${title}`}
          >
            <Icon name="r" size={16} />
          </button>
        </div>
      </div>
      <div
        ref={railRef}
        className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2"
      >
        {items.map((p) => (
          <div key={p.id} className="w-[min(44vw,200px)] flex-none snap-start">
            <ProductCard
              product={p}
              liked={wish.has(p.id)}
              onToggleWish={onToggleWish}
              sectionId={sectionId}
              offerPrice={sectionPrices?.[p.id]}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
