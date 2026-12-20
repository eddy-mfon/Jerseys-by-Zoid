import type { CSSProperties } from 'react';
import { KITS } from '../data/catalog';
import { core } from './search';
import type { Kit, Product } from '../types';

export const kit = (p: Product): Kit => {
  const b = core(p.n);
  const key = /\baway\b/i.test(p.n) && KITS[b + ' away'] ? b + ' away' : b;
  const k = KITS[key];
  return k ? { c: k[0], f: k[1], l: k[2], o: k[3] } : { c: '', f: 'Oswald', l: 'club style' };
};

export const kitStyle = (k: Kit): CSSProperties => ({
  ...(k.c ? { color: k.c } : {}),
  fontFamily: `'${k.f}', Inter, sans-serif`,
  fontWeight: k.f === 'Anton' || k.f === 'Bebas Neue' ? 400 : 600,
  letterSpacing: '0.04em',
  ...(k.o
    ? {
        textShadow: `1px 1px 0 ${k.o}, -1px -1px 0 ${k.o}, 1px -1px 0 ${k.o}, -1px 1px 0 ${k.o}`,
      }
    : {}),
});
