import { LEAGUES, SZ } from '../data/catalog';
import { PH } from '../data/assets';
import type { Product, StockUpdate } from '../types';

export const money = (n: number | string): string =>
  '₦' + Number(n).toLocaleString('en-NG', { maximumFractionDigits: 2 });

/** Normalizes legacy size codes (e.g. XXL -> 2XL) so old stored records match the new size toggles. */
export const normalizeSize = (raw: string): string => {
  const s = String(raw || '').trim().toUpperCase();
  if (s === 'XXL') return '2XL';
  if (s === 'XXXL') return '3XL';
  return s;
};

export const list = (s: string): string[] =>
  String(s || '')
    .split(',')
    .map((x) => normalizeSize(x))
    .filter(Boolean);

export const rawSizes = (p: Product, c: string): string[] => {
  const combined = new Set([
    ...(c !== 'Port Harcourt' ? list(p.ls) : []),
    ...(c !== 'Lagos' ? list(p.ps) : []),
  ]);
  // Return in canonical XS -> 3XL order
  const ordered = SZ.filter((z) => combined.has(z));
  const extras = [...combined].filter((z) => !SZ.includes(z as (typeof SZ)[number]));
  return [...ordered, ...extras];
};

export const isKitCategory = (cat?: string): boolean =>
  cat === 'Football kits' || cat === 'Birthday packages';

export const isPre = (p: Product): boolean =>
  !!p.pre || (p.cat !== 'Zoid Specials' && !isKitCategory(p.cat) && !rawSizes(p, '').length);

export const sizes = (p: Product, c: string): string[] => {
  const selected = rawSizes(p, c);
  if (selected.length) return selected;
  if (p.cat === 'Zoid Specials' || isKitCategory(p.cat) || isPre(p)) return [...SZ];
  return [];
};

export const ok = (p: Product): boolean => p.pub && !isPre(p);

/** Returns all non-empty product image URLs in display order (cover first). */
export const productImages = (p: Product): string[] => {
  const real = (Array.isArray(p.img) ? p.img : []).filter(
    (u): u is string => typeof u === 'string' && u.trim().length > 0
  );
  if (real.length) return real;
  if (!isPre(p) && p.stock && !isKitCategory(p.cat)) return [PH[0], PH[1]].filter(Boolean);
  return [];
};

/**
 * Returns the jersey image URL for a product slot (index 0 = cover/front, 1+ = additional photos).
 * Never returns placeholder slots for missing back photos when at least one real photo exists.
 */
export const imgSrc = (p: Product, i: number): string => {
  const real = (Array.isArray(p.img) ? p.img : []).filter(
    (u): u is string => typeof u === 'string' && u.trim().length > 0
  );
  if (real.length) return real[i] || '';
  if (!isPre(p) && p.stock && !isKitCategory(p.cat)) return PH[i] || '';
  return '';
};

export const hasRealPhoto = (p: Product): boolean =>
  (Array.isArray(p.img) ? p.img : []).some(
    (u) => typeof u === 'string' && u.trim().length > 0
  );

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
  allowCustom: true,
  img: [],
  stock: true,
  league: lg,
  lb: 10000,
  pb: 10500,
  ls: 'S,M,L,XL,2XL',
  ps: 'M,L,XL',
});
