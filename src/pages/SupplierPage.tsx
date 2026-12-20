import { useState } from 'react';
import { LEAGUES, SZ } from '../data/catalog';
import { ago, fmtQ, isPre } from '../lib/format';
import { core, norm, score } from '../lib/search';
import type { Database, Product, SupplierTab } from '../types';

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

const TABS: readonly SupplierTab[] = ['Your jerseys', 'Add new jersey', 'History'];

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

function SupplierRowCard({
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

  const statusInfo: [string, boolean] = pending
    ? ['Awaiting approval', true]
    : product.pre
      ? ['Customers want this', true]
      : isPre(product)
        ? ['Out of stock', false]
        : product.sq
          ? [`In stock: ${SZ.reduce((a, z) => a + (product.sq?.[z] || 0), 0)}`, false]
          : ['In shop', false];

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
    <div className="mb-3 rounded-[12px] border border-line bg-white p-4">
      <div className="flex items-start justify-between gap-[10px]">
        <div>
          <b className="block font-semibold">{product.n}</b>
          <span className="text-mut">{product.league || ''}</span>
        </div>
        <span
          className={`rounded-full px-[10px] py-[2px] text-[12px] ${
            statusInfo[1] ? 'bg-accent text-white' : 'bg-pill'
          }`}
        >
          {statusInfo[0]}
        </span>
      </div>
      <div className="mb-1 mt-3 grid grid-cols-5 gap-2">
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
              value={inputs[z] ?? ''}
              onChange={(e) => setInputs((prev) => ({ ...prev, [z]: e.target.value }))}
              className={`mb-0 mt-1 px-[2px] py-[10px] text-center text-[16px] font-medium text-ink ${
                bad.has(z) ? 'border-accent bg-[#fff3f3]' : ''
              }`}
            />
          </label>
        ))}
      </div>
      <button
        type="button"
        onClick={handleUpdate}
        className="mt-[10px] inline-flex min-h-[46px] w-full items-center justify-center gap-2 border-ink bg-ink text-[15px] font-medium text-white hover:bg-black"
      >
        Update
      </button>
    </div>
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
  const [newName, setNewName] = useState('');
  const [newLeague, setNewLeague] = useState('Other');
  const [newSizes, setNewSizes] = useState<Record<string, string>>({});
  const [newBad, setNewBad] = useState<Set<string>>(new Set());

  const list = db.p
    .filter((p) => p.cat !== 'Zoid Specials')
    .sort((a, b) => Number(!!b.pre) - Number(!!a.pre));
  const t = norm(search);
  const filtered = t
    ? list.filter((p) => score(t, norm(p.n + ' ' + p.league), '') != null)
    : list;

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
    <div className="mx-auto max-w-[900px]">
      <div className="mb-[14px] flex items-center justify-between gap-3">
        <h1 className="m-0 text-[clamp(28px,4vw,38px)] font-medium leading-[1.15] tracking-[-0.02em]">
          Supplier
        </h1>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex min-h-[44px] items-center gap-[6px] rounded-full border border-line bg-transparent px-[18px] py-0"
        >
          Log out
        </button>
      </div>
      <p className="mb-[14px] text-mut">
        Enter how many of each size you have, then press Update. Your admin reviews it before it
        goes live in the shop.
      </p>

      <div className="no-scrollbar mx-[-5%] mb-[18px] flex gap-2 overflow-x-auto px-[5%] py-[2px]">
        {TABS.map((tb) => (
          <button
            key={tb}
            type="button"
            onClick={() => onTabChange(tb)}
            className={`min-h-[44px] flex-none rounded-full px-[22px] py-0 ${
              tb === tab ? 'z-on' : ''
            }`}
          >
            {tb}
          </button>
        ))}
      </div>

      {tab === 'Your jerseys' && (
        <>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your jerseys"
            aria-label="Search your jerseys"
            autoComplete="off"
          />
          {filtered.length ? (
            filtered.map((p) => (
              <SupplierRowCard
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
            ))
          ) : (
            <p className="p-[18px] text-center text-mut">
              No jerseys yet. Add one in “Add new jersey”.
            </p>
          )}
        </>
      )}

      {tab === 'Add new jersey' && (
        <div className="mb-3 rounded-[12px] border border-line bg-white p-4">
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
          <div className="mb-1 mt-3 grid grid-cols-5 gap-2">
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
            Add jersey
          </button>
        </div>
      )}

      {tab === 'History' &&
        (db.u.length ? (
          db.u.slice(0, 40).map((u) => (
            <div key={u.id} className="mb-3 rounded-[12px] border border-line bg-white p-4">
              <div className="flex items-start justify-between gap-[10px]">
                <b>{u.name}</b>
                <span
                  className={`rounded-full px-[10px] py-[2px] text-[12px] ${
                    u.st === 'Pending' ? 'bg-accent text-white' : 'bg-pill'
                  }`}
                >
                  {u.st === 'Pending' ? 'Awaiting approval' : u.st}
                </span>
              </div>
              <p className="text-mut">
                {u.k === 'new' ? 'New jersey' : 'Stock update'} · {fmtQ(u.sizes)}
                <br />
                {ago(u.at)}
              </p>
            </div>
          ))
        ) : (
          <p className="p-[18px] text-center text-mut">Nothing sent yet.</p>
        ))}
    </div>
  );
}
