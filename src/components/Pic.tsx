import { forwardRef, type ReactNode } from 'react';
import { imgSrc, isPre } from '../lib/format';
import type { Product } from '../types';

interface PicProps {
  product: Product;
  index?: number;
  className?: string;
  children?: ReactNode;
}

export const Pic = forwardRef<HTMLDivElement, PicProps>(function Pic(
  { product, index = 1, className = '', children },
  ref
) {
  const u = imgSrc(product, index);
  const po = isPre(product);
  const classes = [
    'pic',
    u ? '' : po ? 'oo' : 'ph',
    index === 0 ? 'cov' : '',
    product.lt ? 'lt' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div ref={ref} className={classes}>
      {u ? (
        <img src={u} alt={product.n} loading="lazy" />
      ) : po ? (
        <span className="oos">
          Out of stock
          <small>Pre-order available</small>
        </span>
      ) : (
        product.n
      )}
      {children}
    </div>
  );
});
