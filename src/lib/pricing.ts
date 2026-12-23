import { money } from './format';
import type { CartLine, Product, Settings } from '../types';

export const feeFor = (a: string, b: string, s: Settings): number =>
  !a && !b ? 0 : a && !b ? +s.cn || 0 : +s.cb || 0;

export const nn = (c: Pick<CartLine, 'nm' | 'no' | 'x'>): [string, string] => {
  if (c.nm !== undefined || c.no !== undefined) return [c.nm || '', c.no || ''];
  const w = (c.x || '').split(' ').filter(Boolean);
  const l = w[w.length - 1];
  return /^\d{1,2}$/.test(l || '') ? [w.slice(0, -1).join(' '), l] : [w.join(' '), ''];
};

export const cfee = (c: CartLine, s: Settings): number => {
  const [a, b] = nn(c);
  return feeFor(a, b, s);
};

export const lineProductTotal = (c: CartLine, products: Product[]): number => {
  const p = products.find((x) => x.id === c.id);
  return c.qty * (p ? p.price : 0);
};

export const lineCustomTotal = (c: CartLine, s: Settings): number =>
  c.qty * cfee(c, s);

export const linePrice = (c: CartLine, products: Product[], s: Settings): number =>
  lineProductTotal(c, products) + lineCustomTotal(c, s);

export interface OrderTotals {
  productTotal: number;
  customTotal: number;
  deliveryFee: number;
  total: number;
}

/** Single breakdown calculator ensuring product price + customisation + delivery ALWAYS equals total. */
export const calculateOrderTotals = (
  items: CartLine[],
  products: Product[],
  s: Settings,
  deliveryFee: number
): OrderTotals => {
  const productTotal = items.reduce((acc, c) => acc + lineProductTotal(c, products), 0);
  const customTotal = items.reduce((acc, c) => acc + lineCustomTotal(c, s), 0);
  const fee = Number(deliveryFee) || 0;
  return {
    productTotal,
    customTotal,
    deliveryFee: fee,
    total: productTotal + customTotal + fee,
  };
};

export const lineText = (c: CartLine, products: Product[], s: Settings): string => {
  const p = products.find((x) => x.id === c.id);
  const name = p ? p.n : 'Jersey';
  const unitPrice = p ? p.price : 0;
  const custEach = cfee(c, s);
  return `${c.qty} × ${name}${c.pre ? ' [PRE-ORDER]' : ''}, size ${c.size} (${money(unitPrice)} each)${
    c.x ? `, custom: ${c.x} (+${money(custEach)} each)` : ''
  }`;
};
