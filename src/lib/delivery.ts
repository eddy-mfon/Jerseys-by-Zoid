import { PLACES } from '../data/catalog';
import { norm, score } from './search';
import type { CheckoutDraft, DeliveryMode, Settings, Zone } from '../types';

export const zoneOf = (c: string): Zone =>
  PLACES.find((p) => norm(p[0]) === norm(c))?.[1] ?? 'O';

export const hav = (a: number, b: number, c: number, d: number): number => {
  const R = 6371;
  const r = (x: number) => (x * Math.PI) / 180;
  const q =
    Math.sin(r(c - a) / 2) ** 2 +
    Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(q));
};

export const kmOf = (c: string, s: Settings): number | null => {
  const p = PLACES.find((x) => norm(x[0]) === norm(c));
  if (!p || p[1] === 'O' || p[2] == null || p[3] == null) return null;
  const o: [number, number] = p[1] === 'L' ? [s.lagosLat, s.lagosLng] : [s.phLat, s.phLng];
  return Math.round(hav(o[0], o[1], p[2], p[3]) * (+s.roadF || 1) * 10) / 10;
};

export const feeOf = (z: Zone, m: DeliveryMode | '', c: string, s: Settings): number => {
  if (m === 'pick') return +(z === 'O' ? s.pickFar : s.pickLocal) || 0;
  if (z === 'O') return +s.doorFar || 0;
  const k = kmOf(c, s) || 0;
  return Math.min(
    +s.doorFar || 1e9,
    (+s.baseLocal || 0) + Math.max(0, Math.ceil(k / (+s.stepKm || 2.5)) - 1) * (+s.stepFee || 0)
  );
};

export const zCity = (z: Zone): string =>
  z === 'L' ? 'Lagos' : z === 'P' ? 'Port Harcourt' : '';

export const stZ = (s: string): Zone =>
  s === 'Lagos State' ? 'L' : s === 'Rivers State' ? 'P' : 'O';

export const areasOf = (z: Zone): string[] =>
  PLACES.filter((p) => p[1] === z).map((p) => p[0]);

export const termsOf = (state: string, s: Settings): string[] =>
  String(s.terms || '')
    .split(';')
    .map((x) => x.split('|').map((t) => t.trim()))
    .filter((a) => a[0] && a[1] && norm(a[0]) === norm(state))
    .map((a) => a[1]);

export const dFee = (
  st: string,
  m: DeliveryMode | '',
  ar: string | undefined,
  s: Settings
): number => {
  if (m === 'pick') return +s.pickLocal || 0;
  const b = feeOf(stZ(st), 'door', ar || '', s);
  return m === 'exp' ? b + (+s.expressExtra || 0) : b;
};

export const modeName = (d: Pick<CheckoutDraft, 'm'>): string =>
  d.m === 'pick' ? 'Terminal pickup' : d.m === 'exp' ? 'Express delivery' : 'Delivery';

export const destOf = (d: CheckoutDraft): string =>
  d.m === 'pick'
    ? [d.tm, d.pt || d.st].filter(Boolean).join(', ')
    : [d.dt === 'uni' ? [d.un, d.hs].filter(Boolean).join(', ') : d.ad, d.ar, d.st]
        .filter(Boolean)
        .join(', ');

export const placeFind = (t: string): string[] => {
  const n = norm(t);
  return PLACES.map(([l]): [number | null, string] => [score(n, l, ''), l])
    .filter((x): x is [number, string] => x[0] != null)
    .sort((a, b) => a[0] - b[0] || a[1].length - b[1].length || a[1].localeCompare(b[1]))
    .slice(0, 6)
    .map((x) => x[1]);
};
