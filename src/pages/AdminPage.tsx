import { useMemo, useState } from 'react';
import { Icon } from '../components/Icons';
import { Modal } from '../components/Modal';
import { Pic } from '../components/Pic';
import {
  OrderJerseyCollage,
  SupplierDeliveryCardContent,
} from '../components/SupplierDeliveryCardModal';
import { LEAGUES, SZ } from '../data/catalog';
import { ago, fmtQ, isPre, makeProduct, money, pendCount, rawSizes } from '../lib/format';
import { cfee, lineProductTotal } from '../lib/pricing';
import type { AdminTab, Database, Order, Product, Settings, StockUpdate } from '../types';

interface AdminPageProps {
  db: Database;
  tab: AdminTab;
  onTabChange: (t: AdminTab) => void;
  onLogout: () => void;
  onOrderStatus: (index: number, status: string) => void;
  onMarkSupplierSent: (index: number, supplier: 'lagos' | 'ph') => void;
  onApproveUpdate: (u: StockUpdate) => void;
  onRejectUpdate: (id: number) => void;
  onSaveProduct: (product: Product) => void;
  onSaveSettings: (settings: Settings) => void;
  onToast: (message: string) => void;
}

const ORDER_STATUSES = ['New', 'Paid', 'Processing', 'Delivered'] as const;
const TABS: readonly AdminTab[] = ['Orders', 'Updates', 'Products', 'Stock', 'Settings'];

interface SettingFieldDef {
  key: keyof Settings;
  label: string;
  helper?: string;
  prefix?: string;
  type?: 'text' | 'number';
  fullWidth?: boolean;
}

interface SettingSectionDef {
  id: string;
  title: string;
  description: string;
  badge?: string;
  fields: SettingFieldDef[];
}

const SETTING_SECTIONS: SettingSectionDef[] = [
  {
    id: 'contact',
    title: 'Contact & Payments',
    description: 'Shown to customers on WhatsApp checkout and order help.',
    fields: [
      {
        key: 'phone',
        label: 'Admin WhatsApp number',
        helper: 'Customers send the full delivery card here. Include country code without +, e.g. 2348111085097',
      },
      {
        key: 'bank',
        label: 'Bank details',
        helper: 'Account name, bank and number for transfers',
        fullWidth: true,
      },
    ],
  },
  {
    id: 'suppliers',
    title: 'Supplier WhatsApp Contacts',
    description:
      'Used by the admin to forward price-free supplier dispatch cards (jersey, size & delivery location only) for pre-orders and dispatch.',
    badge: 'No price sent',
    fields: [
      {
        key: 'lagosSupplierPhone',
        label: 'Lagos supplier WhatsApp',
        helper: 'Optional — include country code without +, e.g. 2348012345678',
      },
      {
        key: 'phSupplierPhone',
        label: 'Port Harcourt supplier WhatsApp',
        helper: 'Optional — include country code without +, e.g. 2348098765432',
      },
    ],
  },
  {
    id: 'custom',
    title: 'Customization Fees',
    description: 'Extra charge added per jersey when a customer adds back printing.',
    fields: [
      {
        key: 'cn',
        label: 'Name only',
        prefix: '₦',
        type: 'number',
      },
      {
        key: 'cb',
        label: 'Name & number',
        prefix: '₦',
        type: 'number',
      },
    ],
  },
  {
    id: 'delivery',
    title: 'Local & Express Delivery',
    description: 'Distance pricing rules for Lagos/PH plus fixed Ogun and Express rates.',
    fields: [
      {
        key: 'baseLocal',
        label: 'Base local fee (first 3 km)',
        helper: 'Configured in deliveryConfig.ts',
        prefix: '₦',
        type: 'number',
      },
      {
        key: 'stepFee',
        label: 'Extra fee per km',
        helper: 'Added after base distance',
        prefix: '₦',
        type: 'number',
      },
      {
        key: 'stepKm',
        label: 'Distance step (km)',
        type: 'number',
      },
      {
        key: 'roadF',
        label: 'Fallback road factor',
        helper: 'Multiplier when route distance is estimated',
        type: 'number',
      },
      {
        key: 'doorFar',
        label: 'Ogun fixed doorstep fee',
        helper: 'Applies to non-CU Ogun addresses',
        prefix: '₦',
        type: 'number',
      },
      {
        key: 'expressExtra',
        label: 'Express delivery fee',
        helper: 'Flat rate for express orders',
        prefix: '₦',
        type: 'number',
      },
    ],
  },
  {
    id: 'pickup',
    title: 'GUO Terminal Pickup',
    description: 'Nationwide terminal pickup pricing and terminal directory note.',
    fields: [
      {
        key: 'pickLocal',
        label: 'Pickup fee (nationwide)',
        prefix: '₦',
        type: 'number',
      },
      {
        key: 'pickFar',
        label: 'Secondary pickup fee',
        helper: 'Keep matched with pickLocal',
        prefix: '₦',
        type: 'number',
      },
      {
        key: 'terms',
        label: 'GUO terminals note',
        helper: 'Official terminal list is managed in src/data/terminals.ts',
        fullWidth: true,
      },
    ],
  },
  {
    id: 'origins',
    title: 'Dispatch Origins',
    description: 'Used silently to calculate distance from the nearest supplier.',
    badge: 'Internal only',
    fields: [
      {
        key: 'lagosLat',
        label: 'Lagos latitude (Balogun)',
        type: 'number',
      },
      {
        key: 'lagosLng',
        label: 'Lagos longitude (Balogun)',
        type: 'number',
      },
      {
        key: 'phLat',
        label: 'Port Harcourt latitude',
        type: 'number',
      },
      {
        key: 'phLng',
        label: 'Port Harcourt longitude',
        type: 'number',
      },
    ],
  },
];

const ALL_SETTING_KEYS: Array<keyof Settings> = SETTING_SECTIONS.flatMap((sec) =>
  sec.fields.map((f) => f.key)
);

const OPTIONAL_SETTING_KEYS: ReadonlySet<keyof Settings> = new Set([
  'lagosSupplierPhone',
  'phSupplierPhone',
]);

const NUMERIC_SETTING_KEYS: ReadonlyArray<keyof Settings> = [
  'baseLocal',
  'stepFee',
  'stepKm',
  'roadF',
  'pickLocal',
  'expressExtra',
  'cn',
  'cb',
  'lagosLat',
  'lagosLng',
  'phLat',
  'phLng',
  'doorFar',
  'pickFar',
];

function statusBadgeClass(status: string): string {
  if (status === 'Delivered') return 'bg-[#e3f3e6] text-[#1f5a2c]';
  if (status === 'Paid') return 'bg-[#e8effc] text-[#1b3f8b]';
  if (status === 'Processing') return 'bg-[#fff4e0] text-[#8a5203]';
  return 'bg-ink text-white';
}

function AdminOrderDetailModal({
  order,
  orderIndex,
  products,
  settings,
  onStatusChange,
  onMarkSupplierSent,
  onGoSettings,
  onClose,
  onToast,
}: {
  order: Order;
  orderIndex: number;
  products: Product[];
  settings: Settings;
  onStatusChange: (index: number, status: string) => void;
  onMarkSupplierSent: (index: number, supplier: 'lagos' | 'ph') => void;
  onGoSettings: () => void;
  onClose: () => void;
  onToast: (msg: string) => void;
}) {
  const [viewMode, setViewMode] = useState<'admin' | 'supplier'>('admin');
  const items = order.items || [];
  const isPreOrder = Boolean(order.pre) || items.some((c) => Boolean(c.pre));

  const handleCopyText = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(order.text)
        .then(() => onToast('Order summary copied.'))
        .catch(() => onToast('Could not copy summary.'));
    } else {
      onToast('Clipboard unavailable.');
    }
  };

  return (
    <Modal onClose={onClose}>
      <div
        className="anim-rise relative max-h-[92vh] w-[min(680px,100%)] overflow-auto rounded-[20px] bg-bg p-5 max-[700px]:w-full max-[700px]:rounded-[20px_20px_0_0]"
        role="dialog"
        aria-modal="true"
        aria-label={`Order ${order.no}`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="z-ib absolute right-3 top-3 grid min-h-[38px] w-[38px] place-items-center rounded-full p-0 hover:bg-ink hover:text-white"
        >
          <Icon name="x" size={16} />
        </button>

        <div className="mb-3 pr-10">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="m-0 text-[22px] font-semibold tracking-[-0.02em] text-ink">
              Order {order.no || 'Details'}
            </h2>
            {Boolean(order.pre) && (
              <span className="rounded-full bg-accent px-2.5 py-[2px] text-[11px] font-bold uppercase tracking-[0.04em] text-white">
                Pre-order
              </span>
            )}
            <span
              className={`rounded-full px-2.5 py-[2px] text-[11px] font-semibold ${statusBadgeClass(
                order.status
              )}`}
            >
              {order.status}
            </span>
          </div>
          {order.createdAt && (
            <p className="mt-1 text-[12px] text-mut">Placed {ago(order.createdAt)}</p>
          )}
        </div>

        {/* Two-step pre-order dispatch guidance */}
        {isPreOrder && (
          <div className="mb-4 rounded-[14px] border border-accent/30 bg-[#fff6f6] px-3.5 py-2.5 text-[12.5px] text-ink">
            <b className="text-accent">Pre-order workflow:</b>{' '}
            <span>
              1. Full delivery card goes to admin WhatsApp (+{settings.phone}).{' '}
              2. Forward the{' '}
              <button
                type="button"
                onClick={() => setViewMode('supplier')}
                className="min-h-0 border-0 bg-transparent p-0 font-semibold text-accent underline shadow-none hover:translate-y-0 hover:shadow-none"
              >
                price-free supplier card
              </button>{' '}
              to Lagos &amp; Port Harcourt suppliers.
            </span>
          </div>
        )}

        {/* Toggle between Full Admin View and Limited Supplier Delivery Card */}
        <div className="mb-4 inline-flex rounded-full border border-line bg-white p-1">
          <button
            type="button"
            onClick={() => setViewMode('admin')}
            className={`min-h-[36px] rounded-full border-0 px-4 py-1 text-[13px] font-medium ${
              viewMode === 'admin' ? 'z-on' : 'bg-transparent text-mut hover:bg-pill hover:shadow-none'
            }`}
          >
            Full order details
          </button>
          <button
            type="button"
            onClick={() => setViewMode('supplier')}
            className={`min-h-[36px] rounded-full border-0 px-4 py-1 text-[13px] font-medium ${
              viewMode === 'supplier'
                ? 'z-on'
                : 'bg-transparent text-mut hover:bg-pill hover:shadow-none'
            }`}
          >
            Supplier card (No price)
          </button>
        </div>

        {viewMode === 'supplier' ? (
          <SupplierDeliveryCardContent
            order={order}
            products={products}
            onToast={onToast}
            adminDispatch={{
              lagosPhone: settings.lagosSupplierPhone,
              phPhone: settings.phSupplierPhone,
              sentToLagosAt: order.sentToLagosAt,
              sentToPhAt: order.sentToPhAt,
              onMarkSent: (supplier) => onMarkSupplierSent(orderIndex, supplier),
              onGoSettings,
            }}
          />
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-4 rounded-[16px] border border-line bg-white p-4 max-[580px]:grid-cols-1">
              <OrderJerseyCollage items={items} products={products} className="!aspect-square" />

              <div className="min-w-0 space-y-3">
                <dl className="grid gap-2 text-[13.5px]">
                  {order.customerName && (
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.05em] text-mut">
                        Customer
                      </dt>
                      <dd className="m-0 font-semibold text-ink">{order.customerName}</dd>
                    </div>
                  )}
                  {order.customerPhone && (
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.05em] text-mut">
                        Phone
                      </dt>
                      <dd className="m-0 text-ink">{order.customerPhone}</dd>
                    </div>
                  )}
                  {order.email && (
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.05em] text-mut">
                        Email
                      </dt>
                      <dd className="m-0 break-all text-ink">{order.email}</dd>
                    </div>
                  )}
                  {order.destination && (
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.05em] text-mut">
                        Destination
                      </dt>
                      <dd className="m-0 break-words text-ink">
                        {order.destination}
                        {order.mode ? ` · ${order.mode}` : ''}
                      </dd>
                    </div>
                  )}
                </dl>

                <div className="border-t border-line pt-2.5">
                  <label className="mb-1 text-[11px] font-semibold uppercase tracking-[0.05em] text-mut">
                    Update status
                    <select
                      aria-label="Order status"
                      value={order.status}
                      onChange={(e) => onStatusChange(orderIndex, e.target.value)}
                      className="mb-0 mt-1"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            </div>

            {items.length > 0 && (
              <div className="rounded-[16px] border border-line bg-white p-4">
                <h3 className="mb-3 text-[13px] font-semibold uppercase tracking-[0.05em] text-mut">
                  Ordered jerseys ({items.reduce((a, c) => a + c.qty, 0)})
                </h3>
                <ul className="grid list-none gap-2.5 p-0">
                  {items.map((c, idx) => {
                    const p = products.find((x) => x.id === c.id);
                    const prodAmt = p ? lineProductTotal(c, products) : 0;
                    const custEach = cfee(c, settings);
                    return (
                      <li
                        key={`${c.id}-${c.size}-${idx}`}
                        className="flex items-start justify-between gap-3 rounded-[10px] bg-bg px-3 py-2.5 text-[13.5px]"
                      >
                        <div className="min-w-0">
                          <b className="block font-semibold text-ink">
                            {c.qty} × {p ? p.n : `Jersey #${c.id}`}
                            {Boolean(c.pre) && (
                              <span className="ml-2 inline-block rounded-full bg-accent px-2 py-[1px] align-middle text-[9.5px] font-bold uppercase tracking-[0.04em] text-white">
                                Pre-order
                              </span>
                            )}
                          </b>
                          <span className="text-[12px] text-mut">
                            Size {c.size}
                            {c.x ? ` · Print: ${c.x}` : ''}
                            {c.customImg ? ' · Uploaded photo' : ''}
                          </span>
                        </div>
                        {p && (
                          <b className="whitespace-nowrap font-semibold text-ink">
                            {money(prodAmt + custEach * c.qty)}
                          </b>
                        )}
                      </li>
                    );
                  })}
                </ul>

                {order.total != null && (
                  <div className="mt-3 space-y-1 border-t-2 border-dashed border-line pt-3 text-[14px]">
                    {order.productTotal != null && (
                      <div className="flex justify-between text-mut">
                        <span>Products</span>
                        <b className="text-ink">{money(order.productTotal)}</b>
                      </div>
                    )}
                    {order.customTotal ? (
                      <div className="flex justify-between text-mut">
                        <span>Customization</span>
                        <b className="text-ink">{money(order.customTotal)}</b>
                      </div>
                    ) : null}
                    {order.deliveryFee != null && (
                      <div className="flex justify-between text-mut">
                        <span>{order.mode || 'Delivery'}</span>
                        <b className="text-ink">{money(order.deliveryFee)}</b>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-line pt-2 text-[17px] font-bold text-ink">
                      <span>Total</span>
                      <b className="text-accent">{money(order.total)}</b>
                    </div>
                  </div>
                )}
              </div>
            )}

            <details className="rounded-[14px] border border-line bg-white p-3">
              <summary className="cursor-pointer text-[13px] font-semibold text-mut">
                Raw WhatsApp order message
              </summary>
              <pre className="mt-2 whitespace-pre-wrap break-words rounded-[10px] bg-bg p-3 font-sans text-[13px] text-ink">
                {order.text}
              </pre>
            </details>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyText}
                className="flex-1 bg-white text-[14px] font-medium"
              >
                Copy summary
              </button>
              <button
                type="button"
                onClick={() => setViewMode('supplier')}
                className="btn-arrow inline-flex flex-1 items-center justify-center gap-1.5 border-ink bg-ink text-[14px] font-medium text-white hover:border-accent hover:bg-accent"
              >
                Send to suppliers (No price) <Icon name="r" size={15} />
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

function ProductEditor({
  initial,
  isNew,
  onBack,
  onSave,
  onToast,
}: {
  initial: Product;
  isNew: boolean;
  onBack: () => void;
  onSave: (p: Product) => void;
  onToast: (m: string) => void;
}) {
  const [name, setName] = useState(initial.n);
  const [cat, setCat] = useState(initial.cat);
  const [league, setLeague] = useState(initial.league);
  const [season, setSeason] = useState(initial.season);
  const [price, setPrice] = useState(String(initial.price));
  const [lb, setLb] = useState(String(initial.lb));
  const [pb, setPb] = useState(String(initial.pb));
  const [ls, setLs] = useState(initial.ls);
  const [ps, setPs] = useState(initial.ps);
  const [pub, setPub] = useState(initial.pub);
  const [feat, setFeat] = useState(initial.feat);
  const [img, setImg] = useState<string[]>([...initial.img]);

  const base = Number(lb) || Number(pb) || 0;
  const computedMargin = base ? ((Number(price) / base - 1) * 100).toFixed(1) : '';
  const [marginOverride, setMarginOverride] = useState<string | null>(null);
  const marginVal = marginOverride !== null ? marginOverride : computedMargin;

  const handleFile = (idx: number, file: File | undefined) => {
    if (!file) return;
    const im = new Image();
    const u = URL.createObjectURL(file);
    im.onload = () => {
      const c = document.createElement('canvas');
      const k = Math.min(1, 700 / im.width);
      c.width = im.width * k;
      c.height = im.height * k;
      c.getContext('2d')?.drawImage(im, 0, 0, c.width, c.height);
      const dataUrl = c.toDataURL('image/jpeg', 0.75);
      setImg((prev) => {
        const next = [...prev];
        next[idx] = dataUrl;
        return next;
      });
      URL.revokeObjectURL(u);
    };
    im.src = u;
  };

  const handleSave = () => {
    if (!name.trim() || !(Number(price) > 0)) {
      onToast('Add a name and a price.');
      return;
    }
    onSave({
      ...initial,
      n: name,
      cat,
      league,
      season,
      price: Number(price),
      lb: Number(lb),
      pb: Number(pb),
      ls,
      ps,
      pub,
      feat,
      img,
    });
    onBack();
  };

  return (
    <div className="mx-auto max-w-[640px] rounded-[16px] border border-line bg-white p-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[42px] items-center gap-[6px] rounded-full border border-line bg-transparent px-[18px] py-0"
      >
        <Icon name="l" size={16} /> Back to products
      </button>
      <h2 className="my-[14px] text-[20px] font-semibold">
        {isNew ? 'New product' : 'Edit product'}
      </h2>

      <label>
        Name
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <div className="grid grid-cols-2 gap-3 max-[520px]:grid-cols-1">
        <label>
          Category
          <select value={cat} onChange={(e) => setCat(e.target.value)}>
            {['Jerseys', 'Football Boots', 'Zoid Specials'].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          League
          <select value={league} onChange={(e) => setLeague(e.target.value)}>
            {[...LEAGUES, 'Other'].map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Season
        <select value={season} onChange={(e) => setSeason(e.target.value)}>
          <option value="">None</option>
          {['New season', 'Old season'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3 max-[520px]:grid-cols-1">
        <label>
          Your price (₦)
          <input
            type="number"
            step="any"
            inputMode="decimal"
            value={price}
            onChange={(e) => {
              setPrice(e.target.value);
              setMarginOverride(null);
            }}
          />
        </label>
        <label>
          Margin % on supplier price
          <input
            type="number"
            step="any"
            inputMode="decimal"
            value={marginVal}
            onChange={(e) => {
              setMarginOverride(e.target.value);
              if (base) {
                setPrice((base * (1 + Number(e.target.value) / 100)).toFixed(2));
              }
            }}
          />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3 max-[520px]:grid-cols-1">
        <label>
          Lagos base price
          <input
            type="number"
            step="any"
            inputMode="decimal"
            value={lb}
            onChange={(e) => {
              setLb(e.target.value);
              setMarginOverride(null);
            }}
          />
        </label>
        <label>
          Port Harcourt base price
          <input
            type="number"
            step="any"
            inputMode="decimal"
            value={pb}
            onChange={(e) => {
              setPb(e.target.value);
              setMarginOverride(null);
            }}
          />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3 max-[520px]:grid-cols-1">
        <label>
          Lagos sizes, e.g. L,XL
          <input value={ls} onChange={(e) => setLs(e.target.value)} />
        </label>
        <label>
          Port Harcourt sizes
          <input value={ps} onChange={(e) => setPs(e.target.value)} />
        </label>
      </div>

      {(['Front', 'Back'] as const).map((label, i) => (
        <label key={label} className="mb-3 flex items-center gap-3">
          <span className="grid h-16 w-16 flex-none place-items-center overflow-hidden rounded-[10px] bg-card">
            {img[i] && <img src={img[i]} alt="" className="h-full w-full object-contain" />}
          </span>
          <span className="flex-1">
            {label} photo
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleFile(i, e.target.files?.[0])}
              className="my-1 p-2"
            />
          </span>
        </label>
      ))}

      <div className="flex flex-wrap gap-6 py-2">
        <label className="mb-0 flex items-center gap-[10px] font-normal">
          <input
            type="checkbox"
            checked={pub}
            onChange={(e) => setPub(e.target.checked)}
            className="m-0 h-[20px] w-[20px] flex-none accent-accent"
          />
          Published
        </label>
        <label className="mb-0 flex items-center gap-[10px] font-normal">
          <input
            type="checkbox"
            checked={feat}
            onChange={(e) => setFeat(e.target.checked)}
            className="m-0 h-[20px] w-[20px] flex-none accent-accent"
          />
          Featured
        </label>
      </div>

      <div className="sticky bottom-0 mt-3 border-t border-line bg-white py-[10px] pb-[calc(10px+env(safe-area-inset-bottom,0px))]">
        <button
          type="button"
          onClick={handleSave}
          className="m-0 inline-flex min-h-[52px] w-full items-center justify-center gap-2 border-ink bg-ink text-[15px] font-semibold text-white hover:border-accent hover:bg-accent"
        >
          Save product
        </button>
      </div>
    </div>
  );
}

export function AdminPage({
  db,
  tab,
  onTabChange,
  onLogout,
  onOrderStatus,
  onMarkSupplierSent,
  onApproveUpdate,
  onRejectUpdate,
  onSaveProduct,
  onSaveSettings,
  onToast,
}: AdminPageProps) {
  const [editing, setEditing] = useState<{ product: Product; isNew: boolean } | null>(null);
  const [selectedOrderIdx, setSelectedOrderIdx] = useState<number | null>(null);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('All');
  const [settingsDraft, setSettingsDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(ALL_SETTING_KEYS.map((k) => [k, String(db.s[k] ?? '')]))
  );

  const pending = pendCount(db.u);

  const settingsDirty = useMemo(
    () => ALL_SETTING_KEYS.some((k) => (settingsDraft[k] ?? '').trim() !== String(db.s[k] ?? '')),
    [settingsDraft, db.s]
  );

  const handleSaveSettings = () => {
    const trimmed = Object.fromEntries(
      ALL_SETTING_KEYS.map((k) => [k, (settingsDraft[k] ?? '').trim()])
    );
    const missingRequired = ALL_SETTING_KEYS.some(
      (k) => !OPTIONAL_SETTING_KEYS.has(k) && !trimmed[k]
    );
    if (missingRequired) {
      onToast('Please fill in every required field.');
      return;
    }
    const next: Settings = { ...db.s, ...trimmed };
    NUMERIC_SETTING_KEYS.forEach((k) => {
      (next as unknown as Record<string, unknown>)[k] = Number(trimmed[k]) || 0;
    });
    onSaveSettings(next);
    onToast('Settings saved.');
  };

  const handleResetSettings = () => {
    setSettingsDraft(Object.fromEntries(ALL_SETTING_KEYS.map((k) => [k, String(db.s[k] ?? '')])));
    onToast('Changes discarded.');
  };

  const profitText = (p: Product, b: number) =>
    b
      ? `${money(b)} (profit ${money((p.price - b).toFixed(2))}, ${Math.round(
          (p.price / b - 1) * 100
        )}%)`
      : '–';

  const oldQtyLabel = (u: StockUpdate, z: string) => {
    const p = u.k === 'update' ? db.p.find((x) => x.id === u.pid) : undefined;
    if (!p) return '';
    const oldVal = p.sq ? p.sq[z] || 0 : rawSizes(p, '').includes(z) ? '✓' : 0;
    return `${oldVal} → `;
  };

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return db.o
      .map((order, idx) => ({ order, idx }))
      .filter(({ order }) => {
        if (orderStatusFilter !== 'All' && order.status !== orderStatusFilter) return false;
        if (!q) return true;
        const itemNames = (order.items || [])
          .map((c) => db.p.find((p) => p.id === c.id)?.n || '')
          .join(' ');
        const hay = `${order.no} ${order.customerName || ''} ${order.destination || ''} ${itemNames} ${order.text}`.toLowerCase();
        return hay.includes(q);
      });
  }, [db.o, db.p, orderSearch, orderStatusFilter]);

  const activeOrder = selectedOrderIdx != null ? db.o[selectedOrderIdx] : null;

  return (
    <div className="mx-auto max-w-[1260px]">
      <div className="mb-[14px] flex items-center justify-between gap-3">
        <div>
          <h1 className="m-0 text-[clamp(28px,4vw,38px)] font-medium leading-[1.15] tracking-[-0.02em]">
            Admin
          </h1>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex min-h-[42px] items-center gap-[6px] rounded-full border border-line bg-white px-[18px] py-0 text-[13px] font-medium"
        >
          Log out
        </button>
      </div>

      {pending > 0 && tab !== 'Updates' && (
        <div
          role="status"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-accent px-4 py-3 text-white shadow-[0_8px_20px_rgba(138,3,3,0.2)]"
        >
          <span>
            <b>{pending}</b> stock update{pending > 1 ? 's' : ''} from your supplier waiting for
            approval
          </span>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              onTabChange('Updates');
            }}
            className="min-h-[38px] rounded-full border-0 bg-white px-5 font-semibold text-ink hover:bg-bg"
          >
            Review
          </button>
        </div>
      )}

      <div className="no-scrollbar mx-[-5%] mb-[22px] flex gap-2 overflow-x-auto px-[5%] py-[2px]">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setEditing(null);
              onTabChange(t);
            }}
            className={`min-h-[44px] flex-none rounded-full px-[22px] py-0 font-medium ${
              t === tab ? 'z-on' : ''
            }`}
          >
            {t}
            {t === 'Updates' && pending > 0 && (
              <i
                className={`ml-2 inline-grid h-[18px] min-w-[18px] place-items-center rounded-full px-[5px] text-[11px] not-italic ${
                  t === tab ? 'bg-white text-ink' : 'bg-accent text-white'
                }`}
              >
                {pending}
              </i>
            )}
          </button>
        ))}
      </div>

      <div>
        {/* ORDERS — Catalog-style grid showing ordered jerseys, click to open details modal */}
        {tab === 'Orders' && (
          <>
            <div className="mb-5 text-center">
              <h2 className="mb-1 text-[clamp(24px,3.8vw,34px)] font-medium tracking-[-0.02em]">
                Orders
              </h2>
              <p className="mx-auto max-w-[34em] text-mut">
                Tap any order card to view customer details, update status, or download the
                supplier dispatch card.
              </p>
            </div>

            <div className="mx-auto mb-4 flex max-w-[680px] flex-col gap-3">
              <div className="flex min-h-[48px] items-center gap-[10px] rounded-[12px] border border-line bg-white py-0 pl-4 pr-[6px] transition-[0.2s] focus-within:shadow-[0_0_0_2px_var(--a)]">
                <Icon name="s" size={18} />
                <input
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search order #, customer, or jersey"
                  aria-label="Search orders"
                  autoComplete="off"
                  className="m-0 border-0 bg-transparent px-0 py-3 focus-visible:outline-none"
                />
                {orderSearch && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setOrderSearch('')}
                    className="z-ib grid min-h-[34px] w-[34px] flex-none place-items-center rounded-full p-0 hover:bg-ink hover:text-white"
                  >
                    <Icon name="x" size={14} />
                  </button>
                )}
              </div>

              <div className="no-scrollbar flex flex-wrap justify-center gap-1.5">
                {(['All', ...ORDER_STATUSES] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderStatusFilter(st)}
                    className={`min-h-[34px] rounded-full px-3.5 py-0 text-[12.5px] font-medium ${
                      orderStatusFilter === st ? 'z-on' : 'bg-white'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {filteredOrders.length ? (
              <>
                <p className="mb-4 text-center text-[13px] text-mut">
                  {filteredOrders.length} order{filteredOrders.length > 1 ? 's' : ''}
                </p>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-x-[18px] gap-y-6 max-[480px]:grid-cols-2">
                  {filteredOrders.map(({ order, idx }) => {
                    const items = order.items || [];
                    const firstProd = items[0]
                      ? db.p.find((p) => p.id === items[0].id)
                      : undefined;
                    const jerseyTitle = firstProd
                      ? items.length > 1
                        ? `${firstProd.n} +${items.length - 1} more`
                        : firstProd.n
                      : order.no || 'Order';
                    const totalQty = items.reduce((a, c) => a + c.qty, 0);

                    return (
                      <button
                        key={order.no || idx}
                        type="button"
                        onClick={() => setSelectedOrderIdx(idx)}
                        className="group flex flex-col rounded-[14px] border border-line bg-white p-2.5 text-left transition-all duration-200 hover:-translate-y-1 hover:border-ink hover:shadow-[0_12px_24px_rgba(28,33,30,0.1)]"
                      >
                        <div className="relative w-full">
                          <OrderJerseyCollage items={items} products={db.p} />
                          <span
                            className={`absolute left-2 top-2 z-[2] rounded-full px-2.5 py-[3px] text-[10px] font-bold uppercase tracking-[0.04em] shadow-sm ${statusBadgeClass(
                              order.status
                            )}`}
                          >
                            {order.status}
                          </span>
                          {Boolean(order.pre) && (
                            <span className="absolute right-2 top-2 z-[2] rounded-full bg-accent px-2 py-[3px] text-[10px] font-bold uppercase tracking-[0.04em] text-white">
                              Pre
                            </span>
                          )}
                        </div>
                        <div className="mt-2.5 flex w-full flex-1 flex-col px-0.5">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-mut">
                            {order.no}
                            {order.customerName ? ` · ${order.customerName}` : ''}
                          </span>
                          <b className="mt-0.5 block truncate text-[14.5px] font-semibold text-ink">
                            {jerseyTitle}
                          </b>
                          {(order.sentToLagosAt || order.sentToPhAt) && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {order.sentToLagosAt && (
                                <span className="rounded-full bg-[#e3f3e6] px-2 py-[1px] text-[10px] font-semibold text-[#1f5a2c]">
                                  Lagos ✓
                                </span>
                              )}
                              {order.sentToPhAt && (
                                <span className="rounded-full bg-[#e3f3e6] px-2 py-[1px] text-[10px] font-semibold text-[#1f5a2c]">
                                  PH ✓
                                </span>
                              )}
                            </div>
                          )}
                          <div className="mt-auto flex items-center justify-between gap-2 pt-2 text-[13px]">
                            <span className="font-semibold text-accent">
                              {order.total != null ? money(order.total) : 'View'}
                            </span>
                            <span className="text-[12px] text-mut">
                              {totalQty ? `${totalQty} item${totalQty > 1 ? 's' : ''}` : 'Details →'}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="rounded-[14px] border border-dashed border-line bg-white p-10 text-center text-mut">
                {db.o.length
                  ? 'No orders match your search or status filter.'
                  : 'No orders yet. Orders placed in the shop will show up here.'}
              </p>
            )}
          </>
        )}

        {/* UPDATES */}
        {tab === 'Updates' &&
          (() => {
            const pn = db.u.filter((u) => u.st === 'Pending');
            const dn = db.u.filter((u) => u.st !== 'Pending').slice(0, 8);
            return (
              <div className="mx-auto max-w-[900px]">
                {pn.length ? (
                  pn.map((u) => (
                    <div
                      key={u.id}
                      className="mb-3 rounded-[14px] border border-line bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-[10px]">
                        <b>{u.name}</b>
                        <span
                          className={`rounded-full px-[10px] py-[2px] text-[12px] ${
                            u.k === 'new' ? 'bg-accent text-white' : 'bg-pill'
                          }`}
                        >
                          {u.k === 'new' ? 'New jersey' : 'Stock update'}
                        </span>
                      </div>
                      <p className="text-mut">From supplier · {ago(u.at)}</p>
                      <div className="my-3 grid grid-cols-5 gap-2">
                        {SZ.map((z) => (
                          <div key={z} className="rounded-[10px] bg-bg px-1 py-2 text-center">
                            <span className="block text-[12px] text-mut">{z}</span>
                            <b className="font-semibold">
                              {oldQtyLabel(u, z)}
                              {u.sizes[z] || 0}
                            </b>
                          </div>
                        ))}
                      </div>
                      <div className="grid grid-cols-[2fr_1fr] gap-[10px]">
                        <button
                          type="button"
                          onClick={() => onApproveUpdate(u)}
                          className="inline-flex min-h-[46px] items-center justify-center gap-2 border-ink bg-ink font-medium text-white hover:border-accent hover:bg-accent"
                        >
                          Approve and push to shop
                        </button>
                        <button
                          type="button"
                          onClick={() => onRejectUpdate(u.id)}
                          className="inline-flex min-h-[46px] items-center justify-center gap-[6px] rounded-full border border-line bg-transparent px-[18px] py-0"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="p-[18px] text-center text-mut">
                    Nothing waiting. Stock updates from your supplier will show up here.
                  </p>
                )}
                {dn.length > 0 && (
                  <>
                    <h2 className="mb-2 mt-[22px] text-[16px] font-semibold">Recently handled</h2>
                    {dn.map((u) => (
                      <div
                        key={u.id}
                        className="mb-3 rounded-[14px] border border-line bg-white p-4"
                      >
                        <div className="flex items-start justify-between gap-[10px]">
                          <b>{u.name}</b>
                          <span className="rounded-full bg-pill px-[10px] py-[2px] text-[12px]">
                            {u.st}
                          </span>
                        </div>
                        <p className="text-mut">{fmtQ(u.sizes)}</p>
                      </div>
                    ))}
                  </>
                )}
              </div>
            );
          })()}

        {/* STOCK — Full width table with generous columns so nothing gets cut off */}
        {tab === 'Stock' && (
          <div className="overflow-x-auto rounded-[16px] border border-line bg-white shadow-sm">
            <table className="stk w-full min-w-[980px] border-collapse bg-white text-[13.5px] tabular-nums">
              <thead>
                <tr>
                  {[
                    ['Item', 'min-w-[230px]'],
                    ['Your price', 'min-w-[115px]'],
                    ['Lagos sizes', 'min-w-[130px]'],
                    ['Lagos base', 'min-w-[240px]'],
                    ['PH sizes', 'min-w-[120px]'],
                    ['PH base', 'min-w-[240px]'],
                  ].map(([h, wCls]) => (
                    <th
                      key={h}
                      className={`whitespace-nowrap border-b border-r border-white/10 bg-ink px-4 py-3 text-left text-[12px] font-semibold uppercase tracking-[0.04em] text-white last:border-r-0 ${wCls}`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {db.p
                  .filter((p) => p.cat !== 'Zoid Specials' && !p.pre)
                  .map((p) => (
                    <tr
                      key={p.id}
                      className="transition-colors even:bg-bg/40 hover:bg-pill/45"
                    >
                      <td
                        data-l="Item"
                        className="whitespace-nowrap border-b border-r border-line px-4 py-3 text-left font-medium text-ink"
                      >
                        {p.n}
                      </td>
                      <td
                        data-l="Your price"
                        className="whitespace-nowrap border-b border-r border-line px-4 py-3 text-left font-semibold text-ink"
                      >
                        {money(p.price)}
                      </td>
                      <td
                        data-l="Lagos sizes"
                        className="whitespace-nowrap border-b border-r border-line px-4 py-3 text-left text-mut"
                      >
                        {p.ls || 'Out'}
                      </td>
                      <td
                        data-l="Lagos base"
                        className="whitespace-nowrap border-b border-r border-line px-4 py-3 text-left text-ink"
                      >
                        {profitText(p, p.lb)}
                      </td>
                      <td
                        data-l="PH sizes"
                        className="whitespace-nowrap border-b border-r border-line px-4 py-3 text-left text-mut"
                      >
                        {p.ps || 'Out'}
                      </td>
                      <td
                        data-l="PH base"
                        className="whitespace-nowrap border-b border-line px-4 py-3 text-left text-ink"
                      >
                        {profitText(p, p.pb)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}

        {/* SETTINGS — Restructured multi-section dashboard grid */}
        {tab === 'Settings' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="m-0 text-[24px] font-medium tracking-[-0.02em]">Shop Settings</h2>
                <p className="mt-1 text-[13.5px] text-mut">
                  Manage WhatsApp contact, customization fees, delivery pricing, and internal
                  dispatch hubs.
                </p>
              </div>
              {settingsDirty && (
                <span className="rounded-full bg-[#fff4e0] px-3 py-1 text-[12px] font-semibold text-[#8a5203]">
                  Unsaved changes
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 max-[860px]:grid-cols-1">
              {SETTING_SECTIONS.map((sec) => (
                <section
                  key={sec.id}
                  className={`rounded-[16px] border border-line bg-white p-5 shadow-sm ${
                    sec.id === 'origins' ? 'col-span-full' : ''
                  }`}
                >
                  <div className="mb-4 flex flex-wrap items-start justify-between gap-2 border-b border-line pb-3">
                    <div>
                      <h3 className="m-0 text-[16px] font-semibold text-ink">{sec.title}</h3>
                      <p className="mt-0.5 text-[12.5px] text-mut">{sec.description}</p>
                    </div>
                    {sec.badge && (
                      <span className="rounded-full bg-pill px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-mut">
                        {sec.badge}
                      </span>
                    )}
                  </div>

                  <div
                    className={`grid gap-3 ${
                      sec.id === 'origins'
                        ? 'grid-cols-4 max-[860px]:grid-cols-2 max-[480px]:grid-cols-1'
                        : 'grid-cols-2 max-[520px]:grid-cols-1'
                    }`}
                  >
                    {sec.fields.map((f) => (
                      <label
                        key={f.key}
                        className={`m-0 text-[13px] font-medium text-ink ${
                          f.fullWidth ? 'col-span-full' : ''
                        }`}
                      >
                        <span>{f.label}</span>
                        <div className="relative mt-1">
                          {f.prefix && (
                            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-mut">
                              {f.prefix}
                            </span>
                          )}
                          <input
                            name={f.key}
                            type={f.type === 'number' ? 'text' : 'text'}
                            inputMode={f.type === 'number' ? 'decimal' : undefined}
                            value={settingsDraft[f.key] ?? ''}
                            onChange={(e) =>
                              setSettingsDraft((prev) => ({
                                ...prev,
                                [f.key]: e.target.value,
                              }))
                            }
                            className={`m-0 ${f.prefix ? 'pl-8' : ''}`}
                          />
                        </div>
                        {f.helper && (
                          <small className="mt-1 block text-[11.5px] font-normal text-mut">
                            {f.helper}
                          </small>
                        )}
                      </label>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            <div className="sticky bottom-3 z-[5] flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-line bg-white/95 p-3.5 shadow-[0_12px_28px_rgba(28,33,30,0.12)] backdrop-blur-[6px]">
              <p className="m-0 text-[13px] text-mut">
                {settingsDirty
                  ? 'You have unsaved changes. Save to apply them across the shop.'
                  : 'All settings are up to date.'}
              </p>
              <div className="flex gap-2">
                {settingsDirty && (
                  <button
                    type="button"
                    onClick={handleResetSettings}
                    className="min-h-[44px] rounded-[10px] px-4 text-[13.5px] font-medium"
                  >
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border-ink bg-ink px-6 text-[14px] font-semibold text-white hover:border-accent hover:bg-accent ${
                    settingsDirty ? 'btn-pulse' : ''
                  }`}
                >
                  <Icon name="ok" size={16} /> Save settings
                </button>
              </div>
            </div>
          </div>
        )}

        {/* PRODUCTS */}
        {tab === 'Products' &&
          (editing ? (
            <ProductEditor
              initial={editing.product}
              isNew={editing.isNew}
              onBack={() => setEditing(null)}
              onSave={onSaveProduct}
              onToast={onToast}
            />
          ) : (
            <>
              <button
                type="button"
                onClick={() =>
                  setEditing({
                    product: {
                      ...makeProduct('', 'Jerseys', 'New season', Date.now()),
                      pub: false,
                      feat: false,
                      stock: false,
                      ls: '',
                      ps: '',
                    },
                    isNew: true,
                  })
                }
                className="mb-[16px] mt-0 inline-flex min-h-[52px] w-full items-center justify-center gap-2 border-ink bg-ink text-[15px] font-semibold text-white hover:border-accent hover:bg-accent"
              >
                Add product or special
              </button>
              <div className="mt-0 grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-4 max-[420px]:grid-cols-2">
                {db.p.map((p) => (
                  <div
                    key={p.id}
                    className="grid min-w-0 content-start gap-1 rounded-[14px] border border-line bg-white p-[10px] transition-all duration-200 hover:-translate-y-0.5 hover:border-ink hover:shadow-md"
                  >
                    <Pic product={p} index={0} className="mb-1" />
                    <b className="break-words font-medium">{p.n}</b>
                    <span className="text-[12.5px] text-mut">
                      {money(p.price)} · {p.pub ? 'Published' : 'Hidden'}
                      {isPre(p) ? ' · Pre-order' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditing({ product: p, isNew: false })}
                      className="mt-[6px] w-full text-[13px] font-medium"
                    >
                      Edit
                    </button>
                  </div>
                ))}
              </div>
            </>
          ))}
      </div>

      {activeOrder && selectedOrderIdx != null && (
        <AdminOrderDetailModal
          order={activeOrder}
          orderIndex={selectedOrderIdx}
          products={db.p}
          settings={db.s}
          onStatusChange={onOrderStatus}
          onMarkSupplierSent={onMarkSupplierSent}
          onGoSettings={() => {
            setSelectedOrderIdx(null);
            setEditing(null);
            onTabChange('Settings');
          }}
          onClose={() => setSelectedOrderIdx(null)}
          onToast={onToast}
        />
      )}
    </div>
  );
}
