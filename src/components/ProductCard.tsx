import { isPre, money } from '../lib/format';
import { buildProductHref } from '../lib/storefront';
import { Icon } from './Icons';
import { Pic } from './Pic';
import type { Product } from '../types';

interface ProductCardProps {
  product: Product;
  liked: boolean;
  onToggleWish: (id: number) => void;
  sectionId?: string;
  offerPrice?: number;
}

export function ProductCard({
  product,
  liked,
  onToggleWish,
  sectionId,
  offerPrice,
}: ProductCardProps) {
  const href = buildProductHref(product, offerPrice != null ? sectionId : undefined);
  const pr = isPre(product);
  const hasOffer = typeof offerPrice === 'number' && offerPrice > 0 && offerPrice !== product.price;
  const displayPrice = hasOffer ? offerPrice : product.price;

  return (
    <div className="relative flex h-full min-w-0 flex-col">
      <a href={href} className="card-link block text-inherit no-underline">
        <Pic product={product} index={0}>
          {pr && (
            <span className="tag-po absolute left-[8px] top-[8px] z-[2] rounded-full bg-accent px-[9px] py-[4px] text-[10px] font-bold uppercase tracking-[0.05em] text-white shadow-[0_3px_10px_rgba(138,3,3,0.4)]">
              Pre-order
            </span>
          )}
          {!pr && hasOffer && (
            <span className="absolute left-[8px] top-[8px] z-[2] rounded-full bg-accent px-[9px] py-[4px] text-[10px] font-bold uppercase tracking-[0.05em] text-white shadow-sm">
              Offer
            </span>
          )}
        </Pic>
      </a>
      <div className="mt-[9px] flex flex-1 items-start justify-between gap-1.5">
        <a href={href} className="min-w-0 flex-1 text-inherit no-underline">
          <b className="m-0 block break-words text-[13.5px] font-medium leading-[1.3] text-ink">
            {product.n}
          </b>
          <div className="mt-[2px] flex flex-wrap items-baseline gap-x-1.5">
            <em className={`not-italic ${hasOffer ? 'font-semibold text-accent' : 'text-mut'}`}>
              {money(displayPrice)}
            </em>
            {hasOffer && (
              <s className="text-[12px] text-mut">{money(product.price)}</s>
            )}
          </div>
        </a>
        {!product.v && (
          <div className="flex flex-none">
            <button
              type="button"
              className={`z-ib grid min-h-[36px] w-[36px] place-items-center rounded-full p-0 hover:bg-ink hover:text-white ${
                liked ? 'liked text-accent hover:!bg-accent hover:!text-white' : ''
              }`}
              onClick={() => onToggleWish(product.id)}
              aria-pressed={liked}
              aria-label={`Save ${product.n}`}
            >
              <Icon name="h" size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
