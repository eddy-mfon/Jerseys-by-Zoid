import { isPre, money } from '../lib/format';
import { Icon } from './Icons';
import { Pic } from './Pic';
import type { Product } from '../types';

interface ProductCardProps {
  product: Product;
  liked: boolean;
  onToggleWish: (id: number) => void;
}

export function ProductCard({ product, liked, onToggleWish }: ProductCardProps) {
  const href = product.href || `#p${product.id}`;
  const pr = isPre(product) || product.cat === 'Zoid Specials';

  return (
    <div className="relative">
      <a href={href} className="card-link block text-inherit no-underline">
        <Pic product={product} index={1}>
          {pr && (
            <span className="tag-po absolute left-[10px] top-[10px] rounded-full bg-accent px-[11px] py-[5px] text-[12px] font-bold uppercase tracking-[0.05em] text-white shadow-[0_3px_10px_rgba(138,3,3,0.4)]">
              Pre-order
            </span>
          )}
        </Pic>
      </a>
      <div className="mt-[10px] flex items-start justify-between gap-2">
        <a href={href} className="min-w-0 flex-1 text-inherit no-underline">
          <b className="m-0 block font-medium">{product.n}</b>
          <em className="not-italic text-mut">{money(product.price)}</em>
        </a>
        {!product.v && (
          <div className="flex gap-[6px]">
            <button
              type="button"
              className={`z-ib grid min-h-[38px] w-[38px] place-items-center rounded-full p-0 hover:bg-ink hover:text-white ${
                liked ? 'liked text-accent hover:!bg-accent hover:!text-white' : ''
              }`}
              onClick={() => onToggleWish(product.id)}
              aria-pressed={liked}
              aria-label={`Save ${product.n}`}
            >
              <Icon name="h" size={17} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
