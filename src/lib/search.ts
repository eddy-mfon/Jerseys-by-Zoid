import { ALIAS, KNOWN } from '../data/catalog';
import { isPre, makeProduct, ok } from './format';
import type { KnownClub, Product, SearchResult } from '../types';

export const norm = (s: string): string =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const core = (n: string): string =>
  norm(n)
    .replace(/\b(home|away|third|retro|classic|jerseys?|kits?|shirts?)\b/g, '')
    .replace(/\b\d{2,4}\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();

export const clubOf = (n: string): string =>
  String(n).replace(/\s*\b(home|away|third|retro|classic)\b.*$/i, '').trim() || String(n);

export const clean = (s: string): string =>
  String(s || '')
    .replace(/[^\p{L}\p{N} .'&-]/gu, ' ')
    .replace(/\b(jerseys?|kits?|shirts?)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);

export const titleCase = (s: string): string =>
  s.toLowerCase().replace(/(^|[\s\-'.])(\p{L})/gu, (_m, a: string, b: string) => a + b.toUpperCase());

export const lev = (a: string, b: string): number => {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let p = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const c = [i];
    for (let j = 1; j <= n; j++) {
      c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    p = c;
  }
  return p[n];
};

export const tw = (t: string, w: string): number | null => {
  if (t === w) return 0;
  if (w.startsWith(t)) return t.length > 1 ? 1 : 2;
  const L = t.length;
  if (L < 3) return null;
  if (L >= 5 && w.includes(t)) return 3;
  // Tight typo tolerance so made-up words like "Head" never fuzzy-match unrelated clubs
  const mx = L <= 4 ? 0 : L <= 6 ? 1 : L <= 9 ? 2 : 3;
  if (mx === 0) return null;
  const d = Math.min(lev(t, w), lev(t, w.slice(0, L)) + 0.5);
  return d <= mx ? 4 + d : null;
};

export const score = (t: string, name: string, lg2: string): number | null => {
  const ts = t
    .split(' ')
    .map((x) => ALIAS[x] || x)
    .join(' ')
    .split(' ');
  const ws = norm(name).split(' ');
  const ls = norm(lg2).split(' ');
  let tot: number | null = 0;
  for (const x of ts) {
    let b: number | null = null;
    for (const w of ws) {
      const s = tw(x, w);
      if (s != null && (b == null || s < b)) b = s;
    }
    for (const w of ls) {
      const s = tw(x, w);
      if (s === 0 && (b == null || s + 2 < b)) b = 2;
    }
    if (b == null) {
      tot = null;
      break;
    }
    tot += b;
  }
  if (tot != null) return tot;
  const c = ts.join('');
  const n = ws.join('');
  if (c.length >= 5) {
    if (n.includes(c)) return 3;
    const d = lev(c, n.slice(0, c.length));
    if (d <= (c.length <= 7 ? 1 : 2)) return 5 + d;
  }
  return null;
};

/** Combines the editable admin club list with clubs/national teams already present in the catalog. */
export function getAllowedClubs(products: Product[], clubs?: KnownClub[]): KnownClub[] {
  const map = new Map<string, KnownClub>();
  const list = clubs && clubs.length ? clubs : KNOWN;
  for (const [club, league] of list) {
    const key = core(club);
    if (key && !map.has(key)) map.set(key, [club, league]);
  }
  for (const p of products) {
    if (!p.pub) continue;
    const c = (p.club || '').trim() || (p.cat === 'Jerseys' ? clubOf(p.n) : '');
    const key = core(c);
    if (key && !map.has(key)) map.set(key, [c, p.league || 'Other']);
  }
  return [...map.values()];
}

export const leagueOf = (c: string, clubs?: KnownClub[]): string => {
  const list = clubs && clubs.length ? clubs : KNOWN;
  return list.find((k) => core(k[0]) === core(c))?.[1] ?? 'Other';
};

/** Strict check used by both search and pre-order route/form: only real/allowed clubs or catalog clubs pass. */
export function matchAllowedClub(
  rawClub: string,
  products: Product[],
  clubs?: KnownClub[]
): KnownClub | null {
  const key = core(rawClub);
  if (!key) return null;
  const allowed = getAllowedClubs(products, clubs);
  const exact = allowed.find(([name]) => core(name) === key || norm(name) === norm(rawClub));
  if (exact) return exact;
  // Also allow known alias exact match (e.g. "barca" -> Barcelona, "psg" -> Paris Saint-Germain)
  const expanded = norm(rawClub)
    .split(' ')
    .map((x) => ALIAS[x] || x)
    .join(' ');
  const expKey = core(expanded);
  return allowed.find(([name]) => core(name) === expKey) || null;
}

export const mkv = (club: string, lg2?: string): Product => ({
  ...makeProduct(
    club + ' Home 2026/27',
    'Jerseys',
    'New season',
    Date.now() + Math.floor(Math.random() * 999),
    lg2 || 'Other'
  ),
  club,
  pre: true,
  v: 1,
  feat: false,
  stock: false,
  pub: true,
  allowCustom: false,
  ls: '',
  ps: '',
  href: '#pre-' + encodeURIComponent(club),
});

export function findProducts(
  products: Product[],
  qs: string,
  lgF = '',
  clubs?: KnownClub[]
): SearchResult {
  const t = norm(qs);
  if (!t) return { have: [], pre: [] };
  const have: Array<[number, Product]> = [];
  const pre: Array<[number, Product]> = [];
  const seen = new Set<string>();
  const allowedClubs = clubs && clubs.length ? clubs : KNOWN;

  products
    .filter((p) => ok(p) && (!lgF || p.league === lgF))
    .forEach((p) => {
      seen.add(core(p.n));
      const s = score(t, p.club ? `${p.n} ${p.club}` : p.n, p.league);
      if (s != null) have.push([s, p]);
    });

  products.filter(ok).forEach((p) => seen.add(core(p.n)));

  const cand: Array<{ n: string; l: string; product?: Product }> = [
    ...products
      .filter((p) => p.cat !== 'Zoid Specials' && p.pub && isPre(p))
      .map((p) => ({ n: p.club || clubOf(p.n), l: p.league, product: p })),
    ...allowedClubs.map(([n, l]) => ({ n, l })),
  ];

  cand.forEach((c) => {
    const k = core(c.n);
    if (!k || seen.has(k)) return;
    seen.add(k);
    if (lgF && c.l !== lgF) return;
    const s = score(t, c.product ? c.product.n : c.n, c.l);
    if (s != null) {
      if (c.product) {
        pre.push([s, { ...c.product, pre: true, href: `#p${c.product.id}` }]);
      } else {
        pre.push([s, mkv(c.n, c.l)]);
      }
    }
  });

  const srt = (a: Array<[number, Product]>): Product[] =>
    a.sort((x, y) => x[0] - y[0] || x[1].n.localeCompare(y[1].n)).map((x) => x[1]);

  // Never fabricate a pre-order item for unknown/made-up club names (e.g. "Head FC")
  return {
    have: srt(have).slice(0, 24),
    pre: srt(pre).slice(0, 8),
  };
}

export function resolvePreProduct(
  products: Product[],
  rawClub: string,
  clubs?: KnownClub[]
): Product | null {
  const club = clean(rawClub);
  if (!club) return null;
  const ex = products.find(
    (x) => x.cat !== 'Zoid Specials' && x.pub && (core(x.n) === core(club) || (x.club && core(x.club) === core(club)))
  );
  if (ex) return ex;
  const matched = matchAllowedClub(club, products, clubs);
  if (!matched) return null;
  return mkv(matched[0], matched[1]);
}

export function splitHighlightParts(
  text: string,
  tokens: string[]
): Array<{ text: string; match: boolean }> {
  const valid = tokens.filter(Boolean).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!valid.length) return [{ text, match: false }];
  const re = new RegExp('(' + valid.join('|') + ')', 'gi');
  return text.split(re).map((part, i) => ({ text: part, match: i % 2 === 1 }));
}
