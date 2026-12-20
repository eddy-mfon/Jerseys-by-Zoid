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

export const linePrice = (c: CartLine, products: Product[], s: Settings): number => {
  const p = products.find((x) => x.id === c.id);
  return c.qty * ((p ? p.price : 0) + cfee(c, s));
};

export const lineText = (c: CartLine, products: Product[], s: Settings): string => {
  const p = products.find((x) => x.id === c.id);
  const name = p ? p.n : 'Jersey';
  return `${c.qty} × ${name}${c.pre ? ' [PRE-ORDER]' : ''}, size ${c.size}${
    c.x ? ', custom: ' + c.x + ' (+' + money(cfee(c, s)) + ' each)' : ''
  }`;
};
