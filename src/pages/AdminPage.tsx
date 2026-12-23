import { useState } from 'react';
import { Icon } from '../components/Icons';
import { Pic } from '../components/Pic';
import { LEAGUES, SZ } from '../data/catalog';
import { ago, fmtQ, isPre, makeProduct, money, pendCount, rawSizes } from '../lib/format';
import type { AdminTab, Database, Product, Settings, StockUpdate } from '../types';

interface AdminPageProps {
  db: Database;
  tab: AdminTab;
  onTabChange: (t: AdminTab) => void;
  onLogout: () => void;
  onOrderStatus: (index: number, status: string) => void;
  onApproveUpdate: (u: StockUpdate) => void;
  onRejectUpdate: (id: number) => void;
  onSaveProduct: (product: Product) => void;
  onSaveSettings: (settings: Settings) => void;
  onToast: (message: string) => void;
}

const ORDER_STATUSES = ['New', 'Paid', 'Processing', 'Delivered'] as const;
const TABS: readonly AdminTab[] = ['Orders', 'Updates', 'Products', 'Stock', 'Settings'];

const SETTINGS_FIELDS: ReadonlyArray<[keyof Settings, string]> = [
  ['phone', 'WhatsApp number'],
  ['bank', 'Bank details'],
  ['baseLocal', 'Lagos & PH doorstep base fee (first 3 km, configured in deliveryConfig.ts)'],
  ['stepFee', 'Lagos & PH doorstep extra fee per km (configured in deliveryConfig.ts)'],
  ['stepKm', 'Distance step in km (configured in deliveryConfig.ts)'],
  ['roadF', 'Fallback road factor (when Maps API unavailable)'],
  ['pickLocal', 'GUO terminal pickup fee (flat ₦5,000 nationwide)'],
  ['lagosLat', 'Lagos origin (Balogun, internal only): latitude'],
  ['lagosLng', 'Lagos origin (Balogun, internal only): longitude'],
  ['phLat', 'Port Harcourt origin (Haruk Estate Link Road, internal only): latitude'],
  ['phLng', 'Port Harcourt origin (Haruk Estate Link Road, internal only): longitude'],
  ['doorFar', 'Ogun fixed doorstep fee (non-CU, configured in deliveryConfig.ts)'],
  ['pickFar', '(Matches pickLocal: ₦5,000 nationwide)'],
  ['expressExtra', 'Express delivery fee (flat ₦7,500, configured in deliveryConfig.ts)'],
  ['terms', 'GUO terminals note (edit official list in src/data/terminals.ts)'],
  ['cn', 'Customization fee: name only'],
  ['cb', 'Customization fee: name and number'],
];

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
    <div className="max-w-[640px] rounded-[16px] border border-line bg-white p-[18px]">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[44px] items-center gap-[6px] rounded-full border border-line bg-transparent px-[18px] py-0"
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
      <label>
        Season
        <select value={season} onChange={(e) => setSeason(e.target.value)}>
          <option value="">None</option>
          {['New season', 'Old season'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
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
      <label>
        Lagos sizes, e.g. L,XL
        <input value={ls} onChange={(e) => setLs(e.target.value)} />
      </label>
      <label>
        Port Harcourt sizes
        <input value={ps} onChange={(e) => setPs(e.target.value)} />
      </label>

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

      <label className="mb-[10px] flex items-center gap-[10px] font-normal">
        <input
          type="checkbox"
          checked={pub}
          onChange={(e) => setPub(e.target.checked)}
          className="m-0 h-[22px] w-[22px] flex-none"
        />
        Published
      </label>
      <label className="mb-[10px] flex items-center gap-[10px] font-normal">
        <input
          type="checkbox"
          checked={feat}
          onChange={(e) => setFeat(e.target.checked)}
          className="m-0 h-[22px] w-[22px] flex-none"
        />
        Featured
      </label>

      <div className="sticky bottom-0 mt-2 border-t border-line bg-white py-[10px] pb-[calc(10px+env(safe-area-inset-bottom,0px))]">
        <button
          type="button"
          onClick={handleSave}
          className="m-0 inline-flex min-h-[54px] w-full items-center justify-center gap-2 border-ink bg-ink text-[16px] font-medium text-white hover:bg-black"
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
  onApproveUpdate,
  onRejectUpdate,
  onSaveProduct,
  onSaveSettings,
  onToast,
}: AdminPageProps) {
  const [editing, setEditing] = useState<{ product: Product; isNew: boolean } | null>(null);
  const [settingsDraft, setSettingsDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(SETTINGS_FIELDS.map(([k]) => [k, String(db.s[k] ?? '')]))
  );

  const pending = pendCount(db.u);

  const handleSaveSettings = () => {
    const trimmed = Object.fromEntries(
      SETTINGS_FIELDS.map(([k]) => [k, (settingsDraft[k] ?? '').trim()])
    );
    if (Object.values(trimmed).some((v) => !v)) {
      onToast('Please fill in every field.');
      return;
    }
    const next: Settings = { ...db.s, ...trimmed };
    NUMERIC_SETTING_KEYS.forEach((k) => {
      (next as unknown as Record<string, unknown>)[k] = Number(trimmed[k]) || 0;
    });
    onSaveSettings(next);
    onToast('Settings saved.');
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

  return (
    <div className="mx-auto max-w-[900px]">
      <div className="mb-[14px] flex items-center justify-between gap-3">
        <h1 className="m-0 text-[clamp(28px,4vw,38px)] font-medium leading-[1.15] tracking-[-0.02em]">
          Admin
        </h1>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex min-h-[44px] items-center gap-[6px] rounded-full border border-line bg-transparent px-[18px] py-0"
        >
          Log out
        </button>
      </div>

      {pending > 0 && tab !== 'Updates' && (
        <div
          role="status"
          className="mb-4 flex items-center justify-between gap-3 rounded-[12px] bg-accent px-4 py-3 text-white"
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
            className="min-h-[38px] border-0 bg-white text-ink"
          >
            Review
          </button>
        </div>
      )}

      <div className="no-scrollbar mx-[-5%] mb-[18px] flex gap-2 overflow-x-auto px-[5%] py-[2px]">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setEditing(null);
              onTabChange(t);
            }}
            className={`min-h-[44px] flex-none rounded-full px-[22px] py-0 ${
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
        {tab === 'Orders' &&
          (db.o.length ? (
            db.o.map((o, i) => (
              <div key={o.no || i} className="mb-3 rounded-[12px] border border-line bg-white p-4">
                <div className="mb-2 flex items-center justify-between gap-[10px]">
                  <b>{o.no || 'Order'}</b>
                  <span className="flex items-center gap-[6px]">
                    {Boolean(o.pre) && (
                      <span className="rounded-full bg-accent px-[10px] py-[2px] text-[12px] text-white">
                        Pre-order
                      </span>
                    )}
                    <span className="rounded-full bg-pill px-[10px] py-[2px] text-[12px]">
                      {o.status}
                    </span>
                  </span>
                </div>
                <pre className="mb-[10px] whitespace-pre-wrap break-words rounded-[10px] bg-bg p-[10px] font-sans text-[13px]">
                  {o.text}
                </pre>
                <select
                  aria-label="Status"
                  value={o.status}
                  onChange={(e) => onOrderStatus(i, e.target.value)}
                  className="mb-0"
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
            ))
          ) : (
            <p className="p-[18px] text-center text-mut">
              No orders yet. Orders placed in the shop will show up here.
            </p>
          ))}

        {tab === 'Updates' && (() => {
          const pn = db.u.filter((u) => u.st === 'Pending');
          const dn = db.u.filter((u) => u.st !== 'Pending').slice(0, 8);
          return (
            <>
              {pn.length ? (
                pn.map((u) => (
                  <div
                    key={u.id}
                    className="mb-3 rounded-[12px] border border-line bg-white p-4"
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
                        className="inline-flex min-h-[46px] items-center justify-center gap-2 border-ink bg-ink font-medium text-white hover:bg-black"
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
                      className="mb-3 rounded-[12px] border border-line bg-white p-4"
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
            </>
          );
        })()}

        {tab === 'Stock' && (
          <div className="overflow-x-auto">
            <table className="stk w-full border-collapse bg-white">
              <thead>
                <tr>
                  {[
                    'Item',
                    'Your price',
                    'Lagos sizes',
                    'Lagos base',
                    'PH sizes',
                    'PH base',
                  ].map((h) => (
                    <th
                      key={h}
                      className="whitespace-nowrap border border-line bg-ink p-2 text-left font-medium text-white"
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
                    <tr key={p.id}>
                      <td
                        data-l="Item"
                        className="whitespace-nowrap border border-line p-2 text-left"
                      >
                        {p.n}
                      </td>
                      <td
                        data-l="Your price"
                        className="whitespace-nowrap border border-line p-2 text-left"
                      >
                        {money(p.price)}
                      </td>
                      <td
                        data-l="Lagos sizes"
                        className="whitespace-nowrap border border-line p-2 text-left"
                      >
                        {p.ls || 'Out'}
                      </td>
                      <td
                        data-l="Lagos base"
                        className="whitespace-nowrap border border-line p-2 text-left"
                      >
                        {profitText(p, p.lb)}
                      </td>
                      <td
                        data-l="PH sizes"
                        className="whitespace-nowrap border border-line p-2 text-left"
                      >
                        {p.ps || 'Out'}
                      </td>
                      <td
                        data-l="PH base"
                        className="whitespace-nowrap border border-line p-2 text-left"
                      >
                        {profitText(p, p.pb)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'Settings' && (
          <div className="mb-3 max-w-[520px] rounded-[12px] border border-line bg-white p-4">
            {SETTINGS_FIELDS.map(([key, label]) => (
              <label key={key}>
                {label}
                <input
                  name={key}
                  value={settingsDraft[key] ?? ''}
                  onChange={(e) =>
                    setSettingsDraft((prev) => ({ ...prev, [key]: e.target.value }))
                  }
                />
              </label>
            ))}
            <button
              type="button"
              onClick={handleSaveSettings}
              className="mt-[6px] inline-flex min-h-[54px] w-full items-center justify-center gap-2 border-ink bg-ink text-[16px] font-medium text-white hover:bg-black"
            >
              Save settings
            </button>
          </div>
        )}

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
                className="mb-[14px] mt-0 inline-flex min-h-[54px] w-full items-center justify-center gap-2 border-ink bg-ink text-[16px] font-medium text-white hover:bg-black"
              >
                Add product or special
              </button>
              <div className="mt-0 grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3 max-[420px]:grid-cols-2">
                {db.p.map((p) => (
                  <div
                    key={p.id}
                    className="grid min-w-0 content-start gap-1 rounded-[14px] border border-line bg-white p-[10px]"
                  >
                    <Pic product={p} index={0} className="mb-1" />
                    <b className="break-words font-medium">{p.n}</b>
                    <span className="text-mut">
                      {money(p.price)} · {p.pub ? 'Published' : 'Hidden'}
                      {isPre(p) ? ' · Pre-order' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditing({ product: p, isNew: false })}
                      className="mt-[6px] w-full"
                    >
                      Edit
                    </button>
                  </div>
                ))}
              </div>
            </>
          ))}
      </div>
    </div>
  );
}
