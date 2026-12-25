import { AIMGS, IMGS } from '../data/assets';
import { CLUBS, KNOWN, LIGHT, SV, SZ } from '../data/catalog';
import { DELIVERY_CONFIG } from '../data/deliveryConfig';
import { list, makeProduct, normalizeSize } from './format';
import { core } from './search';
import { buildDefaultStorefront, cloneStorefront } from './storefront';
import type { CartLine, Database, KnownClub, Product, StockUpdate } from '../types';

export const DB_KEY = 'zoid3';
export const CART_KEY = 'zoidc';
export const WISH_KEY = 'zoidw';

export const BI: Record<string, string[]> = {};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

const adopt = (q: Product, n: string, im: string[]): void => {
  BI[n] = im;
  if ((q.sv || 0) < SV || !q.img || !q.img.length || q.img.every((x, i) => x === im[i])) {
    q.img = im;
    q.sv = SV;
  }
};

export function initDb(): Database {
  const seed: Database = {
    p: ['Liverpool Home 2026/27'].map((n, i) => makeProduct(n, 'Jerseys', 'New season', i + 1)),
    o: [],
    u: [],
    s: {
      phone: '2348111085097',
      lagosSupplierPhone: '2349133592537',
      phSupplierPhone: '2349035432817',
      bank: '[Bank name], [Account number]',
      Lagos: DELIVERY_CONFIG.fallback.lagos,
      'Port Harcourt': DELIVERY_CONFIG.fallback.portHarcourt,
      baseLocal: DELIVERY_CONFIG.distance.baseFee,
      stepKm: 1,
      stepFee: DELIVERY_CONFIG.distance.extraPerKm,
      roadF: DELIVERY_CONFIG.distance.fallbackRoadFactor,
      lagosLat: DELIVERY_CONFIG.origins.lagos.coords.lat,
      lagosLng: DELIVERY_CONFIG.origins.lagos.coords.lng,
      phLat: DELIVERY_CONFIG.origins.portHarcourt.coords.lat,
      phLng: DELIVERY_CONFIG.origins.portHarcourt.coords.lng,
      pickLocal: DELIVERY_CONFIG.flat.pickupFee,
      doorFar: DELIVERY_CONFIG.fallback.ogunFixedFee,
      pickFar: DELIVERY_CONFIG.flat.pickupFee,
      cn: 4500,
      cb: 5000,
      expressExtra: DELIVERY_CONFIG.flat.expressFee,
      terms: 'Use src/data/terminals.ts to edit official GUO terminals.',
    },
  };

  const db = loadJson<Database>(DB_KEY, seed);
  if (!Array.isArray(db.p)) db.p = seed.p;
  if (!Array.isArray(db.o)) db.o = [];
  db.p.forEach((p) => {
    p.n = String(p.n)
      .replace(/ 2025\/26$/, ' 2026/27')
      .replace(/ Away 2026$/, ' Away 2026/27');
  });
  db.p = db.p.filter(
    (p) =>
      ![
        'Liverpool Away 2026/27',
        'Liverpool Third 2026/27',
        'Liverpool Home 2024/25',
        'Liverpool Away 2024/25',
        'Liverpool Third 2024/25',
      ].includes(p.n)
  );
  db.u = db.u || [];

  if (!db.s || !db.s.phone || db.s.phone === '2340000000000') {
    db.s = { ...seed.s, ...db.s, phone: '2348111085097' };
  }
  const existingSettings: Partial<typeof seed.s> = db.s;
  db.s = {
    ...seed.s,
    ...existingSettings,
  };
  if (db.s.phone === '2348111085090') db.s.phone = '2348111085097';
  if (!db.s.lagosSupplierPhone) db.s.lagosSupplierPhone = '2349133592537';
  if (!db.s.phSupplierPhone) db.s.phSupplierPhone = '2349035432817';
  // Keep delivery rates synchronized with DELIVERY_CONFIG (express ₦7,500, pickup ₦5,000, all doorstep base ₦5,000 + ₦200/km)
  db.s.Lagos = DELIVERY_CONFIG.fallback.lagos;
  db.s['Port Harcourt'] = DELIVERY_CONFIG.fallback.portHarcourt;
  db.s.doorFar = DELIVERY_CONFIG.fallback.ogunFixedFee;
  db.s.pickLocal = DELIVERY_CONFIG.flat.pickupFee;
  db.s.pickFar = DELIVERY_CONFIG.flat.pickupFee;
  db.s.baseLocal = DELIVERY_CONFIG.distance.baseFee;
  db.s.stepKm = 1;
  db.s.stepFee = DELIVERY_CONFIG.distance.extraPerKm;
  db.s.expressExtra = DELIVERY_CONFIG.flat.expressFee;
  if (!db.s.terms || db.s.terms.includes('GIGO')) {
    db.s.terms = 'Use src/data/terminals.ts to edit official GUO terminals.';
  }
  if (!db.s.v5) {
    db.s.cn = 4500;
    db.s.cb = 5000;
    db.s.v5 = 1;
  }

  // Normalize legacy XXL -> 2XL across stored products and strip legacy model slot on old records
  db.p.forEach((p) => {
    if (Array.isArray(p.img) && p.img.length === 3 && (p.sv || 0) < SV) {
      p.img = [p.img[1] || '', p.img[2] || ''].filter(Boolean);
    }
    if (p.ls && /\bXXL\b/i.test(p.ls)) {
      p.ls = list(p.ls).join(',');
    }
    if (p.ps && /\bXXL\b/i.test(p.ps)) {
      p.ps = list(p.ps).join(',');
    }
    if (p.sq) {
      const nextSq: Record<string, number> = {};
      for (const [k, v] of Object.entries(p.sq)) {
        nextSq[normalizeSize(k)] = v;
      }
      p.sq = nextSq;
    }
    if (p.allowCustom === undefined) {
      p.allowCustom = true;
    }
  });

  let id = 100;
  for (const [l, a] of Object.entries(CLUBS)) {
    for (const c of a) {
      const n = c + ' Home 2026/27';
      id++;
      if (!db.p.some((p) => p.n === n)) {
        db.p.push({ ...makeProduct(n, 'Jerseys', 'New season', id, l), feat: false, stock: false });
      }
      const q = db.p.find((p) => p.n === n)!;
      if (IMGS[c]) adopt(q, n, IMGS[c]);
      if (LIGHT.includes(c)) q.lt = true;
    }
  }

  let aid = 200;
  for (const [n, [l, lt, im]] of Object.entries(AIMGS)) {
    aid++;
    if (!db.p.some((p) => p.n === n)) {
      db.p.push({ ...makeProduct(n, 'Jerseys', 'New season', aid, l), feat: false, stock: false });
    }
    const q = db.p.find((p) => p.n === n)!;
    adopt(q, n, im);
    if (lt) q.lt = true;
  }

  // Merge editable club list (preserve admin additions while ensuring all default top-5 clubs exist)
  const storedClubs: KnownClub[] = Array.isArray(db.clubs) ? db.clubs : [];
  if (!storedClubs.length) {
    db.clubs = KNOWN.map(([club, league]) => [club, league]);
  } else {
    db.clubs = storedClubs;
  }

  // Initialize storefront draft & live config with the 5 default sections and default carousel slides
  if (!db.storefrontLive || !Array.isArray(db.storefrontLive.sections)) {
    db.storefrontLive = buildDefaultStorefront(db.p);
  }
  if (!db.storefrontDraft || !Array.isArray(db.storefrontDraft.sections)) {
    db.storefrontDraft = cloneStorefront(db.storefrontLive);
  }

  return db;
}

export function saveDbAndCart(
  db: Database,
  cart: CartLine[]
): { quotaExceeded: boolean } {
  try {
    localStorage.setItem(
      DB_KEY,
      JSON.stringify(db, function (this: Partial<Product>, k: string, v: unknown) {
        return k === 'img' && this && this.n && BI[this.n] && v === BI[this.n] ? undefined : v;
      })
    );
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    return { quotaExceeded: false };
  } catch (e) {
    const err = e as { name?: string };
    return { quotaExceeded: err?.name === 'QuotaExceededError' };
  }
}

export function loadCart(): CartLine[] {
  const c = loadJson<CartLine[]>(CART_KEY, []);
  return Array.isArray(c) ? c : [];
}

export function loadWish(): Set<number> {
  const w = loadJson<number[]>(WISH_KEY, []);
  return new Set(Array.isArray(w) ? w : []);
}

export function saveWish(wish: Set<number>): void {
  try {
    localStorage.setItem(WISH_KEY, JSON.stringify([...wish]));
  } catch {
    // ignore storage errors
  }
}

export function applyUpdateToDb(
  db: Database,
  u: StockUpdate
): { db: Database; isNew: boolean } {
  const products = db.p.map((x) => ({ ...x }));
  const updates = db.u.map((x) => ({ ...x }));
  const tu = updates.find((x) => x.id === u.id);
  let p =
    u.pid != null
      ? products.find((x) => x.id === u.pid)
      : products.find((x) => x.cat !== 'Zoid Specials' && core(x.n) === core(u.name));
  const isNew = !p;
  if (!p) {
    p = {
      ...makeProduct(u.name, 'Jerseys', 'New season', Date.now(), u.league || 'Other'),
      feat: false,
      stock: false,
      img: [],
    };
    products.push(p);
  }
  p.pre = false;
  p.pub = true;
  p.sq = { ...u.sizes };
  const ins = SZ.filter((z) => (u.sizes[z] || 0) > 0).join(',');
  p.ls = ins;
  p.ps = ins;
  if (tu) {
    tu.st = 'Approved';
    tu.done = Date.now();
  }
  return { db: { ...db, p: products, u: updates }, isNew };
}
