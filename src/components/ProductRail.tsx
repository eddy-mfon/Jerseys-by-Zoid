import { useRef } from 'react';
import { Icon } from './Icons';
import { ProductCard } from './ProductCard';
import type { Product } from '../types';

interface ProductRailProps {
  items: Product[];
  title: string;
  showAll?: boolean;
  onGoCatalog?: () => void;
  wish: Set<number>;
  onToggleWish: (id: number) => void;
}

export function ProductRail({
  items,
  title,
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
    <>
      <div className="mb-[22px] mt-[10px] flex items-center justify-between">
        <h2 className="m-0 text-[clamp(22px,4vw,30px)] font-medium tracking-[-0.02em]">
          <i className="mr-[6px] not-italic text-accent">/</i> {title}
        </h2>
        <div className="flex items-center gap-2">
          {showAll && (
            <a
              className="mr-[14px] text-[13px] text-ink no-underline"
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
            aria-label="Previous"
          >
            <Icon name="l" size={16} />
          </button>
          <button
            type="button"
            className="grid min-h-[38px] w-[38px] place-items-center rounded-full p-0"
            onClick={() => scrollBy(1)}
            aria-label="Next"
          >
            <Icon name="r" size={16} />
          </button>
        </div>
      </div>
      <div
        ref={railRef}
        className="no-scrollbar mb-[56px] flex snap-x snap-mandatory gap-[18px] overflow-x-auto pb-[6px]"
      >
        {items.map((p) => (
          <div key={p.id} className="flex-[0_0_min(46%,210px)] snap-start">
            <ProductCard product={p} liked={wish.has(p.id)} onToggleWish={onToggleWish} />
          </div>
        ))}
      </div>
    </>
  );
}
