import { LEAGUES, SZ } from '../data/catalog';
import { PH } from '../data/assets';
import type { Product, StockUpdate } from '../types';

export const money = (n: number | string): string =>
  '₦' + Number(n).toLocaleString('en-NG', { maximumFractionDigits: 2 });

export const list = (s: string): string[] =>
  s
    .split(',')
    .map((x) => x.trim().toUpperCase())
    .filter(Boolean);

export const rawSizes = (p: Product, c: string): string[] => [
  ...new Set([
    ...(c !== 'Port Harcourt' ? list(p.ls) : []),
    ...(c !== 'Lagos' ? list(p.ps) : []),
  ]),
];

export const isPre = (p: Product): boolean =>
  !!p.pre || (p.cat !== 'Zoid Specials' && !rawSizes(p, '').length);

export const sizes = (p: Product, c: string): string[] =>
  p.cat === 'Zoid Specials' || isPre(p) ? [...SZ] : rawSizes(p, c);

export const ok = (p: Product): boolean => p.pub && !isPre(p);

/**
 * Returns the jersey-only image URL for a product slot:
 * - index `0` = front
 * - index `1` = back
 * Human model photos have been completely removed.
 * Returns `''` when no jersey-only image exists so callers show a neutral placeholder.
 */
export const imgSrc = (p: Product, i: number): string => {
  if (isPre(p)) return '';
  if (i === 0) return p.img[0] || (p.stock ? PH[0] : '');
  if (i === 1) return p.img[1] || (p.stock ? PH[1] : '');
  return '';
};

export const liveLG = (products: Product[]): string[] =>
  LEAGUES.filter((l) => products.some((p) => ok(p) && p.league === l));

export const fmtQ = (s: Record<string, number>): string =>
  SZ.filter((z) => s[z])
    .map((z) => `${z} × ${s[z]}`)
    .join(', ') || 'none';

export const ago = (t: number): string =>
  new Date(t).toLocaleString('en-NG', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });

export const pendCount = (updates: StockUpdate[]): number =>
  updates.filter((u) => u.st === 'Pending').length;

export const makeProduct = (
  n: string,
  cat: string,
  season: string,
  i: number,
  lg = 'Premier League'
): Product => ({
  id: i,
  n,
  cat,
  season,
  price: 14999.99,
  pub: true,
  feat: i < 3,
  img: [],
  stock: true,
  league: lg,
  lb: 10000,
  pb: 10500,
  ls: 'S,M,L,XL,XXL',
  ps: 'M,L,XL',
});
