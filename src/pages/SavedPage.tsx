import { EmptyState } from '../components/EmptyState';
import { ProductCard } from '../components/ProductCard';
import type { Product } from '../types';

interface SavedPageProps {
  products: Product[];
  wish: Set<number>;
  onToggleWish: (id: number) => void;
  onBrowse: () => void;
}

export function SavedPage({ products, wish, onToggleWish, onBrowse }: SavedPageProps) {
  const saved = products.filter((p) => wish.has(p.id) && p.pub);

  if (!saved.length) {
    return (
      <EmptyState
        icon="h"
        title="No saved jerseys yet"
        description="Tap the heart on a jersey to keep it here."
        onBrowse={onBrowse}
      />
    );
  }

  return (
    <>
      <div className="mb-[30px] text-center">
        <h1 className="mb-[10px] text-[clamp(34px,6vw,52px)] font-medium leading-[1.15] tracking-[-0.02em]">
          Saved
        </h1>
        <p className="mx-auto mb-[22px] max-w-[30em] text-mut">
          Jerseys you saved on this device.
        </p>
      </div>
      <div className="mt-[14px] grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-x-[18px] gap-y-7">
        {saved.map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            liked={wish.has(p.id)}
            onToggleWish={onToggleWish}
          />
        ))}
      </div>
    </>
  );
}
