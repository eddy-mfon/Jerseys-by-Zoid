import { PLACES } from '../data/catalog';
import { DELIVERY_CONFIG, isCovenantUniversity } from '../data/deliveryConfig';
import { getStateCapitalInfo, getTownSuggestionsForState } from '../data/stateCapitals';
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

export const areasOf = (z: Zone, state = ''): string[] => {
  if (z === 'O' && state) return getTownSuggestionsForState(state);
  return PLACES.filter((p) => p[1] === z).map((p) => p[0]);
};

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

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasWordMatch(haystack: string, needle: string): boolean {
  if (!haystack || !needle) return false;
  return new RegExp(`(?:^|\\b)${escapeRegExp(needle)}(?:\\b|$)`).test(haystack);
}

/**
 * Estimates road km AND returns the matched area label from the nearest supplier origin.
 * Matches exact place labels first, then word-boundary area segments, then fuzzy match.
 */
export const kmOfWithLabel = (
  text: string,
  _s?: Settings,
  preferredZone?: Zone
): { km: number; label: string } | null => {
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
    return { km: nearestSupplierKm(exact[2], exact[3]), label: exact[0] };
  }

  // 2. Match any known area segment contained inside the customer's input (word-boundary safe)
  const genericSegments = new Set(['lagos', 'port harcourt', 'port harcourt town']);
  const contained = candidates
    .flatMap((p) =>
      p[0]
        .split(',')
        .map((seg) => norm(seg))
        .filter((seg) => seg.length >= 3 && !genericSegments.has(seg))
        .map((seg) => ({ p, areaOnly: seg }))
    )
    .filter((item) => hasWordMatch(q, item.areaOnly))
    .sort((a, b) => b.areaOnly.length - a.areaOnly.length)[0];
  if (contained && contained.p[2] != null && contained.p[3] != null) {
    return { km: nearestSupplierKm(contained.p[2], contained.p[3]), label: contained.p[0] };
  }

  // 3. Fuzzy match fallback
  const scored = candidates
    .map((p) => ({ p, s: score(q, p[0], '') }))
    .filter((x): x is { p: typeof x.p; s: number } => x.s != null)
    .sort((a, b) => a.s - b.s)[0];
  if (scored && scored.p[2] != null && scored.p[3] != null) {
    return { km: nearestSupplierKm(scored.p[2], scored.p[3]), label: scored.p[0] };
  }

  return null;
};

/**
 * Estimates road km from the nearest supplier origin for a given area or address text.
 * Matches exact place labels first, then falls back to fuzzy/substring match within Lagos & PH areas.
 */
export const kmOf = (text: string, s?: Settings, preferredZone?: Zone): number | null =>
  kmOfWithLabel(text, s, preferredZone)?.km ?? null;

/**
 * Computes distance fee using the exact rule:
 * Fee = ₦5,000 for the first 3 km, plus ₦200 for each extra km, rounded to the nearest ₦100.
 */
export const distanceFeeFromKm = (km: number): number => {
  const { baseFee, baseKm, extraPerKm, roundTo } = DELIVERY_CONFIG.distance;
  const safeKm = Math.max(0, Number(km) || 0);
  const extraKm = Math.max(0, safeKm - baseKm);
  const raw = baseFee + extraKm * extraPerKm;
  return Math.round(raw / roundTo) * roundTo;
};

/**
 * State-capital doorstep fee rule:
 * ₦5,000 inside the state capital (first `baseKm` km), plus ₦200/extra km from the capital,
 * rounded to the nearest ₦100.
 */
export const capitalDistanceFeeFromKm = (km: number): number => {
  const { capitalBaseFee, baseKm, extraPerKm, roundTo } = DELIVERY_CONFIG.distance;
  const safeKm = Math.max(0, Number(km) || 0);
  if (safeKm <= baseKm) return capitalBaseFee;
  const extra = Math.round(((safeKm - baseKm) * extraPerKm) / roundTo) * roundTo;
  return capitalBaseFee + extra;
};

/** Resolves a customer's town/area distance (road km) from the state's capital. */
export const kmFromStateCapital = (
  state: string,
  area?: string,
  address?: string
): { km: number | null; matchedTown: string | null; isCapital: boolean; capital: string } | null => {
  const info = getStateCapitalInfo(state);
  if (!info) return null;
  const query = norm(`${area || ''} ${address || ''}`);
  if (!query) {
    return { km: null, matchedTown: null, isCapital: false, capital: info.capital };
  }

  const capNorm = norm(info.capital);
  const townHits = info.towns
    .map((t) => ({ t, n: norm(t.name) }))
    .filter(({ n }) => n.length >= 3 && hasWordMatch(query, n))
    .sort((a, b) => b.n.length - a.n.length);

  // Prefer a specific non-capital town match if present (e.g. "Eket" even if "Uyo Road" appears)
  if (townHits.length > 0) {
    const { t } = townHits[0];
    const straightKm = hav(info.lat, info.lng, t.lat, t.lng);
    const roadKm = Math.round(straightKm * DELIVERY_CONFIG.distance.fallbackRoadFactor * 10) / 10;
    return { km: roadKm, matchedTown: t.name, isCapital: false, capital: info.capital };
  }

  if (capNorm && hasWordMatch(query, capNorm)) {
    return { km: 0, matchedTown: info.capital, isCapital: true, capital: info.capital };
  }

  // Fuzzy match against known towns in this state
  const fuzzy = info.towns
    .map((t) => ({ t, s: score(query, t.name, '') }))
    .filter((x): x is { t: typeof x.t; s: number } => x.s != null)
    .sort((a, b) => a.s - b.s)[0];
  if (fuzzy) {
    const straightKm = hav(info.lat, info.lng, fuzzy.t.lat, fuzzy.t.lng);
    const roadKm = Math.round(straightKm * DELIVERY_CONFIG.distance.fallbackRoadFactor * 10) / 10;
    return { km: roadKm, matchedTown: fuzzy.t.name, isCapital: false, capital: info.capital };
  }

  return { km: null, matchedTown: null, isCapital: false, capital: info.capital };
};

export interface DeliveryFeeResult {
  fee: number;
  basis:
    | 'pickup'
    | 'express'
    | 'cu'
    | 'ogun'
    | 'distance'
    | 'capital'
    | 'capital_distance'
    | 'fallback';
  distanceKm: number | null;
  capitalName?: string;
  matchedTown?: string | null;
  /** Customer-facing matched area/zone label (never contains internal origin names/coords). */
  matchedLocation?: string;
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
 *   (₦5,000 first 3 km + ₦200/extra km, rounded to nearest ₦100).
 * - Standard doorstep in all other states: ₦5,000 in the state capital, plus ₦200/extra km
 *   beyond the capital (rounded to nearest ₦100). E.g. Uyo = ₦5,000; Eket = ₦5,000 + distance fee.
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
    return {
      fee: DELIVERY_CONFIG.flat.pickupFee,
      basis: 'pickup',
      distanceKm: null,
      matchedLocation: state ? `GUO pickup · ${state}` : 'GUO pickup',
    };
  }
  if (mode === 'exp') {
    return {
      fee: DELIVERY_CONFIG.flat.expressFee,
      basis: 'express',
      distanceKm: null,
      matchedLocation: state ? `Express · ${state}` : 'Express delivery',
    };
  }
  if (mode !== 'door') {
    return { fee: 0, basis: 'fallback', distanceKm: null };
  }

  // CU is always fixed (never distance-priced), even though CU is in Ogun State
  if (isCovenantUniversity(university, address || area)) {
    return {
      fee: DELIVERY_CONFIG.fallback.cuFixedFee,
      basis: 'cu',
      distanceKm: null,
      matchedLocation: 'Covenant University',
    };
  }

  const zone = stZ(state);
  if (zone === 'G') {
    return {
      fee: DELIVERY_CONFIG.fallback.ogunFixedFee,
      basis: 'ogun',
      distanceKm: null,
      matchedLocation: 'Ogun State',
    };
  }

  if (zone === 'L' || zone === 'P') {
    if (roadDistanceKm != null && Number.isFinite(roadDistanceKm) && roadDistanceKm >= 0) {
      return {
        fee: distanceFeeFromKm(roadDistanceKm),
        basis: 'distance',
        distanceKm: roadDistanceKm,
        matchedLocation: area || state,
      };
    }

    const matched =
      kmOfWithLabel(area || '', undefined, zone) ??
      kmOfWithLabel(address || '', undefined, zone) ??
      kmOfWithLabel(university || '', undefined, zone);

    if (matched) {
      return {
        fee: distanceFeeFromKm(matched.km),
        basis: 'distance',
        distanceKm: matched.km,
        matchedLocation: matched.label,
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

  // All other states: ₦5,000 at state capital + distance pricing outside capital
  const combinedDetail = [address, university].filter(Boolean).join(' ');
  const capRes = kmFromStateCapital(state, area, combinedDetail);
  if (capRes) {
    if (roadDistanceKm != null && Number.isFinite(roadDistanceKm) && roadDistanceKm >= 0) {
      return {
        fee: capitalDistanceFeeFromKm(roadDistanceKm),
        basis: roadDistanceKm > DELIVERY_CONFIG.distance.baseKm ? 'capital_distance' : 'capital',
        distanceKm: roadDistanceKm,
        capitalName: capRes.capital,
        matchedTown: capRes.matchedTown,
        matchedLocation: capRes.matchedTown ? `${capRes.matchedTown}, ${state}` : state,
      };
    }
    if (!capRes.isCapital && capRes.km != null && capRes.km > DELIVERY_CONFIG.distance.baseKm) {
      return {
        fee: capitalDistanceFeeFromKm(capRes.km),
        basis: 'capital_distance',
        distanceKm: capRes.km,
        capitalName: capRes.capital,
        matchedTown: capRes.matchedTown,
        matchedLocation: capRes.matchedTown ? `${capRes.matchedTown}, ${state}` : state,
      };
    }
    return {
      fee: DELIVERY_CONFIG.distance.capitalBaseFee,
      basis: 'capital',
      distanceKm: capRes.isCapital ? 0 : null,
      capitalName: capRes.capital,
      matchedTown: capRes.matchedTown,
      matchedLocation: capRes.matchedTown ? `${capRes.matchedTown} (state capital)` : undefined,
    };
  }

  return { fee: DELIVERY_CONFIG.distance.capitalBaseFee, basis: 'capital', distanceKm: null };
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
