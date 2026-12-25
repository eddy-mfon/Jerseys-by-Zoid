export type Season = 'New season' | 'Old season' | 'Retro' | '';
export type Category = 'Jerseys' | 'Football kits' | 'Birthday packages' | 'Football Boots' | 'Zoid Specials';
export type Zone = 'L' | 'G' | 'P' | 'O';
export type DeliveryMode = 'door' | 'exp' | 'pick' | 'enq';
export type DeliveryTarget = 'uni' | 'addr' | '';
export type OrderStatus = 'New' | 'Paid' | 'Processing' | 'Delivered';
export type UpdateStatus = 'Pending' | 'Approved' | 'Rejected';
export type Role = '' | 'admin' | 'supplier';
export type AdminTab = 'Storefront' | 'Orders' | 'Updates' | 'Products' | 'Stock' | 'Settings';
export type SupplierTab = 'Your jerseys' | 'Orders' | 'Add new jersey' | 'History';
export type SizeCode = 'XS' | 'S' | 'M' | 'L' | 'XL' | '2XL' | '3XL';
export type SectionLayout = 'grid' | 'horizontal';
export type SlideKind = 'card' | 'image';
export type SlideLinkType = '' | 'product' | 'section' | 'search';
export type SlideTheme = 's1' | 's2' | 's3' | 's4' | 's5';
export type SlideArt = 'newest' | 'custom' | 'homeaway' | 'delivery' | 'none';

export interface StorefrontSection {
  id: string;
  title: string;
  subtitle?: string;
  layout: SectionLayout;
  visible: boolean;
  productIds: number[];
  /** Optional per-product offer price applying ONLY inside this section while it is active. */
  sectionPrices?: Record<number, number>;
  /** Optional ISO date YYYY-MM-DD (inclusive). */
  startDate?: string;
  /** Optional ISO date YYYY-MM-DD (inclusive). */
  endDate?: string;
  /** When true, also appends published in-stock jerseys not already shown in other sections. */
  isDefaultAllOther?: boolean;
}

export interface CarouselSlide {
  id: string;
  kind: SlideKind;
  visible: boolean;
  theme?: SlideTheme;
  eyebrow?: string;
  heading?: string;
  body?: string;
  buttonText?: string;
  art?: SlideArt;
  /** Recommended size: 1920 x 720 px PNG for desktop & tablet. */
  desktopImg?: string;
  /** Optional size: 1080 x 1350 px PNG for phones. */
  mobileImg?: string;
  alt?: string;
  linkType?: SlideLinkType;
  linkTarget?: string;
}

export interface StorefrontConfig {
  slides: CarouselSlide[];
  sections: StorefrontSection[];
  updatedAt?: number;
}

export interface Product {
  id: number;
  n: string;
  club?: string;
  cat: Category | string;
  season: Season | string;
  price: number;
  pub: boolean;
  feat: boolean;
  retro?: boolean;
  allowCustom?: boolean;
  sections?: string[];
  img: string[];
  stock: boolean;
  league: string;
  lb: number;
  pb: number;
  ls: string;
  ps: string;
  sv?: number;
  lt?: boolean;
  pre?: boolean;
  v?: number;
  href?: string;
  cust?: number;
  sq?: Record<string, number>;
}

export interface Order {
  no: string;
  text: string;
  status: OrderStatus | string;
  pre?: number;
  email?: string;
  productTotal?: number;
  customTotal?: number;
  deliveryFee?: number;
  total?: number;
  distKm?: number | null;
  items?: CartLine[];
  customerName?: string;
  customerPhone?: string;
  destination?: string;
  mode?: string;
  createdAt?: number;
  sentToLagosAt?: number;
  sentToPhAt?: number;
}

export interface StockUpdate {
  id: number;
  k: 'update' | 'new';
  pid?: number;
  name: string;
  league?: string;
  sizes: Record<string, number>;
  st: UpdateStatus;
  at: number;
  done?: number;
}

export interface Settings {
  phone: string;
  lagosSupplierPhone?: string;
  phSupplierPhone?: string;
  bank: string;
  Lagos?: number;
  'Port Harcourt'?: number;
  baseLocal: number;
  stepKm: number;
  stepFee: number;
  roadF: number;
  lagosLat: number;
  lagosLng: number;
  phLat: number;
  phLng: number;
  pickLocal: number;
  doorFar: number;
  pickFar: number;
  cn: number;
  cb: number;
  expressExtra: number;
  terms: string;
  v5?: number;
}

export interface Database {
  p: Product[];
  o: Order[];
  s: Settings;
  u: StockUpdate[];
  storefrontDraft?: StorefrontConfig;
  storefrontLive?: StorefrontConfig;
  clubs?: KnownClub[];
}

export interface CartLine {
  id: number;
  name?: string;
  size: string;
  qty: number;
  nm?: string;
  no?: string;
  x: string;
  pre?: number;
  customImg?: string;
  /** Public hosted URL returned by the backend once uploaded (used in WhatsApp links). */
  customImgUrl?: string;
  /** Originating section ID when added from a scheduled/priced section offer. */
  sectionId?: string;
  sectionTitle?: string;
  /** Resolved unit price snapshot at add time (re-checked against active section state). */
  unitPrice?: number;
}

export interface CheckoutDraft {
  n?: string;
  em?: string;
  ph?: string;
  st?: string;
  opt?: DeliveryMode | '';
  dt?: DeliveryTarget;
  un?: string;
  hs?: string;
  ad?: string;
  ar?: string;
  pt?: string;
  tm?: string;
  nt?: string;
  m?: DeliveryMode | '';
  c?: string;
}

export interface Kit {
  c: string;
  f: string;
  l: string;
  o?: string;
}

export type PlaceEntry = [label: string, zone: Zone, lat?: number, lng?: number];
export type KnownClub = [club: string, league: string];

export interface SearchResult {
  have: Product[];
  pre: Product[];
}

export type RouteState =
  | { view: 'catalog' }
  | { view: 'saved' }
  | { view: 'cart' }
  | { view: 'admin' }
  | { view: 'supplier' }
  | { view: 'product'; product: Product }
  | { view: 'pre'; club: string };
