import type {
  CarouselSlide,
  CartLine,
  Product,
  StorefrontConfig,
  StorefrontSection,
} from '../types';
import { ok } from './format';

export const DEFAULT_SECTION_IDS = {
  bestsellers: 'sec-bestsellers',
  popularTeams: 'sec-popular-teams',
  nationalKits: 'sec-national-kits',
  retroKits: 'sec-retro-kits',
  allOther: 'sec-all-other',
} as const;

export function buildDefaultSlides(): CarouselSlide[] {
  return [
    {
      id: 'slide-just-landed',
      kind: 'card',
      visible: true,
      theme: 's1',
      eyebrow: 'Just landed',
      heading: 'PSG, Brighton and Bodø/Glimt are in',
      body: 'Fresh home kits just dropped. Tap a jersey to pick your size.',
      buttonText: 'See new arrivals',
      art: 'newest',
      linkType: 'search',
      linkTarget: 'Paris',
    },
    {
      id: 'slide-custom-print',
      kind: 'card',
      visible: true,
      theme: 's3',
      eyebrow: 'Custom print',
      heading: 'Put your name and number on it',
      body: 'Add your own name and number to any jersey with a club photo.',
      buttonText: '',
      art: 'custom',
      linkType: '',
      linkTarget: '',
    },
    {
      id: 'slide-home-away',
      kind: 'card',
      visible: true,
      theme: 's4',
      eyebrow: 'Home and away',
      heading: 'Home and away, all in one place',
      body: 'Every club has its home and away kits here. Tap below to see every away kit.',
      buttonText: 'Browse away kits',
      art: 'homeaway',
      linkType: 'search',
      linkTarget: 'away',
    },
    {
      id: 'slide-delivery',
      kind: 'card',
      visible: true,
      theme: 's5',
      eyebrow: 'Delivery made simple',
      heading: 'Doorstep or terminal pickup',
      body: 'Direct delivery in Lagos, Ogun and Rivers (Port Harcourt). GUO terminal pickup nationwide.',
      buttonText: '',
      art: 'delivery',
      linkType: '',
      linkTarget: '',
    },
  ];
}

export function buildDefaultSections(products: Product[]): StorefrontSection[] {
  const bestRe = /Liverpool Home|Arsenal Home|Barcelona Home|Real Madrid Home|Manchester United Home|Chelsea Home/i;
  const popRe = /Manchester City|Tottenham|Paris Saint-Germain|Bayern Munich|AC Milan|Inter Milan|Juventus|Borussia Dortmund|Roma|Atletico Madrid/i;

  const bestsellers = products
    .filter((p) => ok(p) && (p.feat || bestRe.test(p.n)))
    .map((p) => p.id);

  const popularTeams = products
    .filter((p) => ok(p) && !bestsellers.includes(p.id) && popRe.test(p.n))
    .map((p) => p.id);

  const nationalKits = products
    .filter((p) => p.pub && p.league === 'National team')
    .map((p) => p.id);

  const retroKits = products
    .filter((p) => p.pub && (p.retro || p.season === 'Retro' || /\bretro\b/i.test(p.n)))
    .map((p) => p.id);

  return [
    {
      id: DEFAULT_SECTION_IDS.bestsellers,
      title: 'Bestsellers',
      subtitle: 'Our most-ordered jerseys right now.',
      layout: 'horizontal',
      visible: true,
      productIds: bestsellers,
      sectionPrices: {},
    },
    {
      id: DEFAULT_SECTION_IDS.popularTeams,
      title: 'Popular Teams',
      subtitle: 'Top clubs from the Premier League, La Liga, Serie A and more.',
      layout: 'grid',
      visible: true,
      productIds: popularTeams,
      sectionPrices: {},
    },
    {
      id: DEFAULT_SECTION_IDS.nationalKits,
      title: 'National Football Kits',
      subtitle: 'Countries and international jerseys.',
      layout: 'horizontal',
      visible: true,
      productIds: nationalKits,
      sectionPrices: {},
    },
    {
      id: DEFAULT_SECTION_IDS.retroKits,
      title: 'Retro Kits',
      subtitle: 'Classic throwbacks — tick jerseys in the product editor to add them here.',
      layout: 'grid',
      visible: true,
      productIds: retroKits,
      sectionPrices: {},
    },
    {
      id: DEFAULT_SECTION_IDS.allOther,
      title: 'All Other Jerseys',
      subtitle: 'Every jersey in the shop, mixed together.',
      layout: 'grid',
      visible: true,
      productIds: [],
      sectionPrices: {},
      isDefaultAllOther: true,
    },
  ];
}

export function buildDefaultStorefront(products: Product[]): StorefrontConfig {
  return {
    slides: buildDefaultSlides(),
    sections: buildDefaultSections(products),
    updatedAt: Date.now(),
  };
}

/** Local YYYY-MM-DD key so date schedule comparisons stay timezone-safe on phones & desktops. */
export function localDateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isSectionActive(section: StorefrontSection | undefined, now: Date = new Date()): boolean {
  if (!section || !section.visible) return false;
  const today = localDateKey(now);
  if (section.startDate && today < section.startDate) return false;
  if (section.endDate && today > section.endDate) return false;
  return true;
}

export function sectionScheduleLabel(section: StorefrontSection): string {
  if (!section.visible) return 'Hidden';
  const today = localDateKey();
  if (section.startDate && today < section.startDate) return `Scheduled · starts ${section.startDate}`;
  if (section.endDate && today > section.endDate) return `Ended ${section.endDate}`;
  if (section.startDate && section.endDate) return `Live · ${section.startDate} to ${section.endDate}`;
  if (section.startDate) return `Live since ${section.startDate}`;
  if (section.endDate) return `Live until ${section.endDate}`;
  return 'Live';
}

export function cloneStorefront(cfg: StorefrontConfig): StorefrontConfig {
  return {
    updatedAt: cfg.updatedAt,
    slides: cfg.slides.map((s) => ({ ...s })),
    sections: cfg.sections.map((sec) => ({
      ...sec,
      productIds: [...sec.productIds],
      sectionPrices: sec.sectionPrices ? { ...sec.sectionPrices } : {},
    })),
  };
}

export interface EffectivePrice {
  price: number;
  regularPrice: number;
  onOffer: boolean;
  sectionId?: string;
  sectionTitle?: string;
}

/**
 * Resolves the effective unit price for a product.
 * A section offer price applies ONLY to that section AND ONLY while the section is active.
 */
export function resolveEffectivePrice(
  product: Product,
  sectionId: string | undefined,
  sections: StorefrontSection[] | undefined,
  now: Date = new Date()
): EffectivePrice {
  if (sectionId && sections && sections.length) {
    const sec = sections.find((s) => s.id === sectionId);
    if (sec && isSectionActive(sec, now)) {
      const hasProduct =
        sec.productIds.includes(product.id) || Boolean(sec.isDefaultAllOther && ok(product));
      const offer = sec.sectionPrices?.[product.id];
      if (hasProduct && typeof offer === 'number' && offer > 0) {
        return {
          price: offer,
          regularPrice: product.price,
          onOffer: offer !== product.price,
          sectionId: sec.id,
          sectionTitle: sec.title,
        };
      }
    }
  }
  return {
    price: product.price,
    regularPrice: product.price,
    onOffer: false,
  };
}

export function resolveCartLineUnitPrice(
  line: CartLine,
  products: Product[],
  sections?: StorefrontSection[]
): number {
  const p = products.find((x) => x.id === line.id);
  if (!p) return line.unitPrice || 0;
  if (line.sectionId && sections) {
    return resolveEffectivePrice(p, line.sectionId, sections).price;
  }
  return p.price;
}

/** Deterministic hash so scattered jersey ordering stays stable across re-renders. */
function scatterKey(id: number, name: string): number {
  let h = (id * 2654435761) >>> 0;
  for (let i = 0; i < name.length; i++) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

export function resolveSectionProducts(
  section: StorefrontSection,
  products: Product[],
  _allVisibleSections: StorefrontSection[]
): Product[] {
  const byId = new Map(products.filter((p) => p.pub).map((p) => [p.id, p]));
  const picked: Product[] = [];
  const seen = new Set<number>();

  for (const id of section.productIds) {
    const p = byId.get(id);
    if (p && !seen.has(id)) {
      picked.push(p);
      seen.add(id);
    }
  }

  if (section.isDefaultAllOther) {
    const rest: Product[] = [];
    for (const p of products) {
      if (p.pub && ok(p) && !seen.has(p.id)) {
        rest.push(p);
        seen.add(p.id);
      }
    }
    rest.sort((a, b) => scatterKey(a.id, a.n) - scatterKey(b.id, b.n));
    picked.push(...rest);
  }

  return picked;
}

export function buildProductHref(product: Product, sectionId?: string): string {
  if (product.href) return product.href;
  return sectionId ? `#p${product.id}?sec=${encodeURIComponent(sectionId)}` : `#p${product.id}`;
}

export function parseProductHash(hash: string): { id: number; sectionId?: string } | null {
  const m = /^p(\d+)(?:\?(.*))?$/.exec(hash);
  if (!m) return null;
  const id = Number(m[1]);
  const params = new URLSearchParams(m[2] || '');
  const sec = params.get('sec') || undefined;
  return { id, sectionId: sec };
}

export function isRetroProduct(product: Product, sections?: StorefrontSection[]): boolean {
  if (product.retro || product.season === 'Retro' || /\bretro\b/i.test(product.n)) return true;
  if (product.sections?.includes(DEFAULT_SECTION_IDS.retroKits)) return true;
  if (sections) {
    const retroSec = sections.find(
      (s) => s.id === DEFAULT_SECTION_IDS.retroKits || /\bretro\b/i.test(s.title)
    );
    if (retroSec && retroSec.productIds.includes(product.id)) return true;
  }
  return false;
}

export function makeSectionId(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 28);
  return `sec-${slug || 'custom'}-${Date.now().toString(36).slice(-4)}`;
}
