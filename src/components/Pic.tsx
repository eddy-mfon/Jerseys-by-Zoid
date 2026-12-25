import { forwardRef, type ReactNode } from 'react';
import { imgSrc, isKitCategory, isPre } from '../lib/format';
import type { Product } from '../types';

interface PicProps {
  product: Product;
  index?: number;
  className?: string;
  eager?: boolean;
  children?: ReactNode;
}

export const Pic = forwardRef<HTMLDivElement, PicProps>(function Pic(
  { product, index = 0, className = '', eager = false, children },
  ref
) {
  const u = imgSrc(product, index);
  const po = isPre(product);
  const isKit = isKitCategory(product.cat);
  const isUploadedOrSpecial =
    isKit ||
    product.cat === 'Football Boots' ||
    product.cat === 'Zoid Specials' ||
    u.startsWith('data:image/png') ||
    u.startsWith('data:image/webp') ||
    /\.png(\?|$)/i.test(u);

  const classes = [
    'pic',
    u ? '' : po ? 'oo' : 'ph',
    isKit ? 'kit-pic' : '',
    product.lt ? 'lt' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div ref={ref} className={classes}>
      {u ? (
        <img
          src={u}
          alt={product.n}
          loading={eager ? 'eager' : 'lazy'}
          className={isUploadedOrSpecial ? 'no-blend' : undefined}
        />
      ) : po ? (
        <span className="oos">
          Out of stock
          <small>Pre-order available</small>
        </span>
      ) : (
        <span className="px-2 text-[12px] leading-snug text-mut">{product.n}</span>
      )}
      {children}
    </div>
  );
});
