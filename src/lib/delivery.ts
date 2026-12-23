import { PLACES } from '../data/catalog';
import { DELIVERY_CONFIG, isCovenantUniversity } from '../data/deliveryConfig';
import { findGuoTerminals, formatTerminalLabel, type GuoTerminal } from '../data/terminals';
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

export const zCity = (z: Zone): string =>
  z === 'L' ? 'Lagos' : z === 'P' ? 'Port Harcourt' : z === 'G' ? 'Ogun' : '';

export const stZ = (s: string): Zone =>
  s === 'Lagos State'
    ? 'L'
    : s === 'Rivers State'
      ? 'P'
      : s === 'Ogun State'
        ? 'G'
        : 'O';

export const isDirectDeliveryState = (state: string): boolean => stZ(state) !== 'O';

export const areasOf = (z: Zone): string[] =>
  PLACES.filter((p) => p[1] === z).map((p) => p[0]);

/** Returns all internal supplier dispatch origin points (never expose labels/coords to customers). */
export const allSupplierOrigins = (): Array<{ lat: number; lng: number }> => [
  DELIVERY_CONFIG.origins.lagos.coords,
  DELIVERY_CONFIG.origins.portHarcourt.coords,
];

/** Returns road km from the NEAREST supplier origin using haversine × road factor. */
export const nearestSupplierKm = (lat: number, lng: number): number => {
  const factor = DELIVERY_CONFIG.distance.fallbackRoadFactor;
  const minStraightKm = Math.min(
    ...allSupplierOrigins().map((o) => hav(o.lat, o.lng, lat, lng))
  );
  return Math.round(minStraightKm * factor * 10) / 10;
};

/**
 * Estimates road km from the nearest supplier origin for a given area or address text.
 * Matches exact place labels first, then falls back to fuzzy/substring match within Lagos & PH areas.
 */
export const kmOf = (text: string, _s?: Settings, preferredZone?: Zone): number | null => {
  const q = norm(text);
  if (!q) return null;

  const candidates = PLACES.filter(
    (p) =>
      (p[1] === 'L' || p[1] === 'P') &&
      p[2] != null &&
      p[3] != null &&
      (!preferredZone || preferredZone === 'O' || preferredZone === 'G' || p[1] === preferredZone)
  );

  // 1. Exact label match
  const exact = candidates.find((p) => norm(p[0]) === q);
  if (exact && exact[2] != null && exact[3] != null) {
    return nearestSupplierKm(exact[2], exact[3]);
  }

  // 2. Match any known area segment contained inside the customer's address / area input
  const genericSegments = new Set(['lagos', 'port harcourt', 'port harcourt town']);
  const contained = candidates
    .flatMap((p) =>
      p[0]
        .split(',')
        .map((seg) => norm(seg))
        .filter((seg) => seg.length >= 3 && !genericSegments.has(seg))
        .map((seg) => ({ p, areaOnly: seg }))
    )
    .filter((item) => q.includes(item.areaOnly))
    .sort((a, b) => b.areaOnly.length - a.areaOnly.length)[0];
  if (contained && contained.p[2] != null && contained.p[3] != null) {
    return nearestSupplierKm(contained.p[2], contained.p[3]);
  }

  // 3. Fuzzy match fallback
  const scored = candidates
    .map((p) => ({ p, s: score(q, p[0], '') }))
    .filter((x): x is { p: typeof x.p; s: number } => x.s != null)
    .sort((a, b) => a.s - b.s)[0];
  if (scored && scored.p[2] != null && scored.p[3] != null) {
    return nearestSupplierKm(scored.p[2], scored.p[3]);
  }

  return null;
};

/**
 * Computes distance fee using the exact rule:
 * Fee = ₦1,500 for the first 3 km, plus ₦200 for each extra km, rounded to the nearest ₦100.
 */
export const distanceFeeFromKm = (km: number): number => {
  const { baseFee, baseKm, extraPerKm, roundTo } = DELIVERY_CONFIG.distance;
  const safeKm = Math.max(0, Number(km) || 0);
  const extraKm = Math.max(0, safeKm - baseKm);
  const raw = baseFee + extraKm * extraPerKm;
  return Math.round(raw / roundTo) * roundTo;
};

export interface DeliveryFeeResult {
  fee: number;
  basis: 'pickup' | 'express' | 'cu' | 'ogun' | 'distance' | 'fallback';
  distanceKm: number | null;
}

/**
 * SINGLE delivery pricing function for the entire shop.
 *
 * Rules (no external maps API):
 * - Terminal pickup: flat ₦5,000 everywhere.
 * - Express delivery: flat ₦7,500 (never priced by distance).
 * - Covenant University (CU): fixed fee (never priced by distance, even though in Ogun State).
 * - Ogun State (non-CU): fixed fee (never priced by distance).
 * - Standard doorstep in Lagos & Port Harcourt: priced per km from the NEAREST supplier origin
 *   (₦1,500 first 3 km + ₦200/extra km, rounded to nearest ₦100).
 *   If area/distance cannot be worked out, charges the fixed fallback fee.
 */
export function calculateDeliveryFee(args: {
  state: string;
  mode: DeliveryMode | '';
  area?: string;
  university?: string;
  address?: string;
  roadDistanceKm?: number | null;
}): DeliveryFeeResult {
  const { state, mode, area, university, address, roadDistanceKm } = args;

  if (mode === 'pick') {
    return { fee: DELIVERY_CONFIG.flat.pickupFee, basis: 'pickup', distanceKm: null };
  }
  if (mode === 'exp') {
    return { fee: DELIVERY_CONFIG.flat.expressFee, basis: 'express', distanceKm: null };
  }
  if (mode !== 'door') {
    return { fee: 0, basis: 'fallback', distanceKm: null };
  }

  // CU is always fixed (never distance-priced), even though CU is in Ogun State
  if (isCovenantUniversity(university, address || area)) {
    return { fee: DELIVERY_CONFIG.fallback.cuFixedFee, basis: 'cu', distanceKm: null };
  }

  const zone = stZ(state);
  if (zone === 'G') {
    return { fee: DELIVERY_CONFIG.fallback.ogunFixedFee, basis: 'ogun', distanceKm: null };
  }

  if (zone === 'L' || zone === 'P') {
    const resolvedKm =
      roadDistanceKm != null && Number.isFinite(roadDistanceKm) && roadDistanceKm >= 0
        ? roadDistanceKm
        : kmOf(area || '', undefined, zone) ?? kmOf(address || '', undefined, zone);

    if (resolvedKm != null) {
      return {
        fee: distanceFeeFromKm(resolvedKm),
        basis: 'distance',
        distanceKm: resolvedKm,
      };
    }

    return {
      fee:
        zone === 'L'
          ? DELIVERY_CONFIG.fallback.lagos
          : DELIVERY_CONFIG.fallback.portHarcourt,
      basis: 'fallback',
      distanceKm: null,
    };
  }

  return { fee: DELIVERY_CONFIG.flat.pickupFee, basis: 'pickup', distanceKm: null };
}

/** Convenience wrapper returning just the numeric fee. */
export const dFee = (
  st: string,
  m: DeliveryMode | '',
  ar: string | undefined,
  _s: Settings,
  opts?: { university?: string; address?: string; roadDistanceKm?: number | null }
): number =>
  calculateDeliveryFee({
    state: st,
    mode: m,
    area: ar,
    university: opts?.university,
    address: opts?.address,
    roadDistanceKm: opts?.roadDistanceKm,
  }).fee;

/** GUO terminals only — sourced from single editable file `src/data/terminals.ts`. */
export const guoTerminalsFor = (state: string, areaQuery = ''): GuoTerminal[] =>
  findGuoTerminals(state, areaQuery);

export const termsOf = (state: string, _s?: Settings, areaQuery = ''): string[] =>
  findGuoTerminals(state, areaQuery).map(formatTerminalLabel);

export const modeName = (d: Pick<CheckoutDraft, 'm'>): string =>
  d.m === 'pick'
    ? 'Terminal pickup'
    : d.m === 'exp'
      ? 'Express delivery'
      : 'Delivery';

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
