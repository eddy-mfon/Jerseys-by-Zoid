import { useMemo, useState } from 'react';
import { Dropdown } from '../components/Dropdown';
import { Icon } from '../components/Icons';
import { Pic } from '../components/Pic';
import {
  OrderJerseyCollage,
  SupplierDeliveryCardModal,
} from '../components/SupplierDeliveryCardModal';
import { LEAGUES, SZ } from '../data/catalog';
import { ago, fmtQ, isPre } from '../lib/format';
import { resolveOrderDisplayItems } from '../lib/order';
import { core, norm, score } from '../lib/search';
import type { Database, Order, Product, SupplierTab } from '../types';

interface SupplierPageProps {
  db: Database;
  tab: SupplierTab;
  onTabChange: (t: SupplierTab) => void;
  onLogout: () => void;
  onSubmitUpdate: (args: {
    kind: 'update' | 'new';
    pid?: number;
    name: string;
    league: string;
    sizes: Record<string, number>;
  }) => void;
  onToast: (message: string) => void;
}

const TABS: readonly SupplierTab[] = ['Your jerseys', 'Orders', 'Add new jersey', 'History'];

function parseSizeMap(raw: Record<string, string>): {
  sizes: Record<string, number> | null;
  invalid: Set<string>;
} {
  const out: Record<string, number> = {};
  const invalid = new Set<string>();
  for (const z of SZ) {
    const val = (raw[z] ?? '').trim();
    const num = val === '' ? 0 : Number(val);
    if (!Number.isInteger(num) || num < 0) {
      invalid.add(z);
    } else {
      out[z] = num;
    }
  }
  return { sizes: invalid.size ? null : out, invalid };
}

/** Catalog-style jersey card with embedded supplier size stock controls. */
function SupplierCatalogCard({
  product,
  pending,
  onSubmit,
  onToast,
}: {
  product: Product;
  pending: boolean;
  onSubmit: (sizes: Record<string, number>) => void;
  onToast: (msg: string) => void;
}) {
  const [inputs, setInputs] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      SZ.map((z) => [z, product.sq && product.sq[z] != null ? String(product.sq[z]) : ''])
    )
  );
  const [bad, setBad] = useState<Set<string>>(new Set());

  const totalQty = product.sq ? SZ.reduce((a, z) => a + (product.sq?.[z] || 0), 0) : null;
  const statusInfo: [string, 'accent' | 'ink' | 'pill'] = pending
    ? ['Awaiting approval', 'accent']
    : product.pre
      ? ['Requested', 'accent']
      : isPre(product)
        ? ['Out of stock', 'pill']
        : totalQty != null
          ? [`In stock · ${totalQty}`, 'ink']
          : ['In shop', 'pill'];

  const badgeCls =
    statusInfo[1] === 'accent'
      ? 'bg-accent text-white shadow-[0_3px_10px_rgba(138,3,3,0.35)]'
      : statusInfo[1] === 'ink'
        ? 'bg-ink text-white'
        : 'bg-white/95 text-ink shadow-sm';

  const handleUpdate = () => {
    const { sizes, invalid } = parseSizeMap(inputs);
    setBad(invalid);
    if (!sizes) {
      onToast('Use whole numbers, 0 or more.');
      return;
    }
    onSubmit(sizes);
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-[14px] border border-line bg-white p-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink hover:shadow-[0_10px_22px_rgba(28,33,30,0.08)]">
      <div className="relative">
        <Pic product={product} index={0} className="!rounded-[10px]">
          <span
            className={`absolute left-2 top-2 z-[2] rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.05em] ${badgeCls}`}
          >
            {statusInfo[0]}
          </span>
        </Pic>
      </div>

      <div className="mt-2.5 flex flex-1 flex-col px-0.5">
        <b className="block truncate text-[14px] font-semibold leading-snug text-ink">
          {product.n}
        </b>
        <em className="mb-2.5 block truncate text-[12px] not-italic text-mut">
          {product.league || 'Jersey'}
        </em>

        <div className="mt-auto grid grid-cols-4 gap-1 sm:grid-cols-7">
          {SZ.map((z) => (
            <label
              key={z}
              className="m-0 text-center text-[10px] font-semibold text-mut"
            >
              {z}
              <input
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                placeholder="0"
                aria-label={`${product.n} size ${z}`}
                value={inputs[z] ?? ''}
                onChange={(e) => setInputs((prev) => ({ ...prev, [z]: e.target.value }))}
                className={`mb-0 mt-0.5 min-h-[36px] rounded-[7px] px-0.5 py-1 text-center text-[13px] font-semibold text-ink ${
                  bad.has(z) ? 'border-accent bg-[#fff3f3]' : ''
                }`}
              />
            </label>
          ))}
        </div>

        <button
          type="button"
          onClick={handleUpdate}
          className="mt-2.5 inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-[9px] border-ink bg-ink px-3 py-1.5 text-[13px] font-medium text-white hover:bg-accent hover:border-accent"
        >
          <Icon name="ok" size={14} /> Update stock
        </button>
      </div>
    </article>
  );
}

export function SupplierPage({
  db,
  tab,
  onTabChange,
  onLogout,
  onSubmitUpdate,
  onToast,
}: SupplierPageProps) {
  const [search, setSearch] = useState('');
  const [leagueFilter, setLeagueFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [newName, setNewName] = useState('');
  const [newLeague, setNewLeague] = useState('Other');
  const [newSizes, setNewSizes] = useState<Record<string, string>>({});
  const [newBad, setNewBad] = useState<Set<string>>(new Set());

  const list = useMemo(
    () =>
      db.p
        .filter((p) => p.cat !== 'Zoid Specials')
        .sort((a, b) => Number(!!b.pre) - Number(!!a.pre)),
    [db.p]
  );

  const leagues = useMemo(
    () => Array.from(new Set(list.map((p) => p.league).filter(Boolean))).sort(),
    [list]
  );

  const filtered = useMemo(() => {
    const t = norm(search);
    return list.filter((p) => {
      if (leagueFilter && p.league !== leagueFilter) return false;
      if (!t) return true;
      return score(t, norm(p.n + ' ' + p.league), '') != null;
    });
  }, [list, search, leagueFilter]);

  const handleAddNew = () => {
    const cleanName = newName.trim().replace(/\s+/g, ' ');
    if (!cleanName) {
      onToast('Write the jersey name first.');
      return;
    }
    const { sizes, invalid } = parseSizeMap(newSizes);
    setNewBad(invalid);
    if (!sizes) {
      onToast('Use whole numbers, 0 or more.');
      return;
    }
    if (!SZ.some((z) => sizes[z] > 0)) {
      onToast('Enter the stock for at least one size.');
      return;
    }
    const existing = db.p.find((x) => x.cat !== 'Zoid Specials' && core(x.n) === core(cleanName));
    if (existing) {
      onSubmitUpdate({
        kind: 'update',
        pid: existing.id,
        name: existing.n,
        league: existing.league,
        sizes,
      });
      onToast('That jersey already exists, so we sent a stock update to the admin.');
    } else {
      onSubmitUpdate({
        kind: 'new',
        name: cleanName,
        league: newLeague,
        sizes,
      });
      onToast('New jersey sent to admin for approval.');
    }
    setNewName('');
    setNewSizes({});
    setNewBad(new Set());
  };

  return (
    <div className="mx-auto max-w-[1140px]">
      <div className="mb-2 flex items-center justify-between gap-3">
        <div />
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex min-h-[40px] items-center gap-[6px] rounded-full border border-line bg-white px-[18px] py-0 text-[13px] font-medium"
        >
          Log out
        </button>
      </div>

      {/* Catalog-style centered header */}
      <div className="mb-[26px] text-center">
        <h1 className="mb-[8px] text-[clamp(32px,5.5vw,46px)] font-medium leading-[1.12] tracking-[-0.02em]">
          Supplier Catalog
        </h1>
        <p className="mx-auto max-w-[34em] text-mut">
          Update stock counts per size right on each jersey card. Your admin approves updates before
          they go live.
        </p>
      </div>

      {/* Centered pill tabs */}
      <div className="no-scrollbar mb-6 flex justify-center gap-2 overflow-x-auto py-1 max-[520px]:justify-start">
        {TABS.map((tb) => (
          <button
            key={tb}
            type="button"
            onClick={() => onTabChange(tb)}
            className={`min-h-[42px] flex-none rounded-full px-[22px] py-0 font-medium ${
              tb === tab ? 'z-on' : ''
            }`}
          >
            {tb}
          </button>
        ))}
      </div>

      {tab === 'Your jerseys' && (
        <>
          {/* Matching catalog search + league filter bar */}
          <div className="mx-auto mb-7 flex max-w-[680px] items-stretch gap-3 max-[560px]:flex-col">
            <div className="flex min-h-[48px] flex-1 items-center gap-[10px] rounded-[12px] border border-line bg-white py-0 pl-4 pr-[6px] transition-[0.2s] focus-within:shadow-[0_0_0_2px_var(--a)]">
              <Icon name="s" size={18} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search your jerseys, e.g. Arsenal"
                aria-label="Search your jerseys"
                autoComplete="off"
                className="m-0 border-0 bg-transparent px-0 py-3 focus-visible:outline-none"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch('')}
                  className="z-ib grid min-h-[34px] w-[34px] flex-none place-items-center rounded-full p-0 hover:bg-ink hover:text-white"
                >
                  <Icon name="x" size={14} />
                </button>
              )}
            </div>
            <Dropdown
              name="slg"
              placeholder="League"
              options={leagues}
              value={leagueFilter}
              allLabel="All leagues"
              onChange={setLeagueFilter}
              className="flex-[0_0_200px] max-[560px]:flex-none"
            />
          </div>

          {filtered.length ? (
            <>
              <p className="mb-4 mt-[-10px] text-center text-mut">
                {filtered.length} jersey{filtered.length > 1 ? 's' : ''}
              </p>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-x-[18px] gap-y-6 max-[480px]:grid-cols-1">
                {filtered.map((p) => (
                  <SupplierCatalogCard
                    key={p.id}
                    product={p}
                    pending={db.u.some((u) => u.st === 'Pending' && u.pid === p.id)}
                    onToast={onToast}
                    onSubmit={(sizes) => {
                      onSubmitUpdate({
                        kind: 'update',
                        pid: p.id,
                        name: p.n,
                        league: p.league,
                        sizes,
                      });
                      onToast('Sent to admin for approval.');
                    }}
                  />
                ))}
              </div>
            </>
          ) : (
            <p className="p-[24px] text-center text-mut">
              No jerseys match. Try another search or add one in “Add new jersey”.
            </p>
          )}
        </>
      )}

      {tab === 'Orders' && (
        <>
          <div className="mb-5 text-center">
            <h2 className="mb-1 text-[clamp(22px,3.5vw,30px)] font-medium tracking-[-0.02em]">
              Dispatch Orders
            </h2>
            <p className="mx-auto max-w-[34em] text-[13.5px] text-mut">
              Limited supplier view: tap an order to view jersey photos, custom name &amp; number
              print, and destination location.
            </p>
          </div>
          {db.o.length ? (
            <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 md:grid-cols-4 sm:gap-x-[18px] sm:gap-y-6">
              {db.o.map((order, idx) => {
                const resolved = resolveOrderDisplayItems(order, db.p);
                const items = resolved.map((r) => r.line);
                const firstLabel = resolved[0]?.label;
                const title = firstLabel
                  ? resolved.length > 1
                    ? `${firstLabel} +${resolved.length - 1} more`
                    : firstLabel
                  : order.no || 'Order';
                const customCount = items.filter((c) => Boolean(c.x)).length;
                return (
                  <button
                    key={order.no || idx}
                    type="button"
                    onClick={() => setSelectedOrder(order)}
                    className="group flex h-full min-w-0 flex-col rounded-[14px] border border-line bg-white p-2 text-left transition-all duration-200 hover:-translate-y-1 hover:border-ink hover:shadow-[0_12px_24px_rgba(28,33,30,0.1)] sm:p-2.5"
                  >
                    <div className="relative w-full">
                      <OrderJerseyCollage items={items} products={db.p} eager />
                      <span className="absolute left-2 top-2 z-[2] rounded-full bg-ink px-2.5 py-[3px] text-[10px] font-bold uppercase tracking-[0.04em] text-white">
                        {order.status}
                      </span>
                      {customCount > 0 && (
                        <span className="absolute right-2 top-2 z-[2] rounded-full bg-accent px-2 py-[3px] text-[10px] font-bold uppercase tracking-[0.04em] text-white">
                          Custom
                        </span>
                      )}
                    </div>
                    <div className="mt-2.5 flex w-full flex-1 flex-col px-0.5">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-mut">
                        Order {order.no}
                      </span>
                      <b className="mt-0.5 block truncate text-[14.5px] font-semibold text-ink">
                        {title}
                      </b>
                      <p className="mt-1 line-clamp-2 text-[12px] text-mut">
                        {order.destination || 'Destination confirmed on WhatsApp'}
                      </p>
                      <span className="mt-auto pt-2 text-[12px] font-semibold text-accent">
                        View dispatch card →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="rounded-[14px] border border-dashed border-line bg-white p-10 text-center text-mut">
              No dispatch orders yet. Incoming orders will show up here with jersey photos, custom
              prints, and delivery destination.
            </p>
          )}
        </>
      )}

      {tab === 'Add new jersey' && (
        <div className="mx-auto mb-3 max-w-[560px] rounded-[16px] border border-line bg-white p-6">
          <h2 className="mb-1 text-[20px] font-semibold">Add a new jersey</h2>
          <p className="mb-4 text-[13px] text-mut">
            Send a jersey that isn&apos;t in the catalog yet with its starting stock per size.
          </p>
          <label>
            Jersey name
            <input
              maxLength={60}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddNew();
              }}
              placeholder="e.g. Inter Miami Home 2026/27"
              autoComplete="off"
            />
          </label>
          <label>
            League
            <select value={newLeague} onChange={(e) => setNewLeague(e.target.value)}>
              {[...LEAGUES, 'Other'].map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <label>Stock for each size</label>
          <div className="mb-2 mt-2 grid grid-cols-4 gap-2 sm:grid-cols-7">
            {SZ.map((z) => (
              <label
                key={z}
                className="m-0 text-center text-[12px] font-semibold text-mut"
              >
                {z}
                <input
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  placeholder="0"
                  value={newSizes[z] ?? ''}
                  onChange={(e) =>
                    setNewSizes((prev) => ({ ...prev, [z]: e.target.value }))
                  }
                  className={`mb-0 mt-1 px-[2px] py-[10px] text-center text-[16px] font-medium text-ink ${
                    newBad.has(z) ? 'border-accent bg-[#fff3f3]' : ''
                  }`}
                />
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={handleAddNew}
            className="mt-4 inline-flex min-h-[54px] w-full items-center justify-center gap-2 border-ink bg-ink text-[16px] font-medium text-white hover:bg-black"
          >
            <Icon name="ok" size={18} /> Add jersey
          </button>
        </div>
      )}

      {tab === 'History' &&
        (db.u.length ? (
          <div className="mx-auto grid max-w-[900px] grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3">
            {db.u.slice(0, 40).map((u) => (
              <div key={u.id} className="rounded-[14px] border border-line bg-white p-4">
                <div className="mb-1 flex items-start justify-between gap-[10px]">
                  <b className="font-semibold">{u.name}</b>
                  <span
                    className={`flex-none rounded-full px-[10px] py-[2px] text-[11px] font-semibold ${
                      u.st === 'Pending' ? 'bg-accent text-white' : 'bg-pill'
                    }`}
                  >
                    {u.st === 'Pending' ? 'Awaiting approval' : u.st}
                  </span>
                </div>
                <p className="text-[13px] text-mut">
                  {u.k === 'new' ? 'New jersey' : 'Stock update'} · {fmtQ(u.sizes)}
                  <br />
                  {ago(u.at)}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="p-[18px] text-center text-mut">Nothing sent yet.</p>
        ))}
      {selectedOrder && (
        <SupplierDeliveryCardModal
          order={selectedOrder}
          products={db.p}
          onClose={() => setSelectedOrder(null)}
          onToast={onToast}
        />
      )}
    </div>
  );
}
