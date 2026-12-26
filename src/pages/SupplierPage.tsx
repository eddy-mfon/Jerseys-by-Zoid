import { useMemo, useState } from 'react';
import { Dropdown } from '../components/Dropdown';
import { Icon } from '../components/Icons';
import { Pic } from '../components/Pic';
import {
  OrderJerseyCollage,
  SupplierDeliveryCardModal,
} from '../components/SupplierDeliveryCardModal';
import { KNOWN, LEAGUES, SZ } from '../data/catalog';
import { ago, fmtQ, isPre } from '../lib/format';
import { resolveOrderDisplayItems } from '../lib/order';
import { core, norm, score } from '../lib/search';
import type { Database, KnownClub, Order, Product, SupplierTab } from '../types';

export interface SupplierUpdatePayload {
  kind: 'update' | 'new';
  pid?: number;
  name: string;
  league: string;
  sizes: Record<string, number>;
}

interface SupplierPageProps {
  db: Database;
  clubs?: KnownClub[];
  tab: SupplierTab;
  onTabChange: (t: SupplierTab) => void;
  onLogout: () => void;
  onSubmitUpdate: (args: SupplierUpdatePayload) => void;
  onSubmitUpdatesBatch?: (entries: SupplierUpdatePayload[]) => void;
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

const KIT_SUFFIX_PRESETS = ['Home 2026/27', 'Away 2026/27', 'Third 2026/27', 'Retro'] as const;

interface BulkTeamDraft {
  key: string;
  club: string;
  name: string;
  league: string;
  sizes: Record<string, string>;
  invalid: Set<string>;
  noStockErr?: boolean;
}

function findMatchingProduct(products: Product[], fullName: string): Product | undefined {
  const n = norm(fullName);
  if (!n) return undefined;
  return products.find((x) => x.cat !== 'Zoid Specials' && norm(x.n) === n);
}

function BulkAddTeamsPanel({
  products,
  clubs,
  onSubmitBatch,
  onDone,
  onToast,
}: {
  products: Product[];
  clubs: KnownClub[];
  onSubmitBatch: (entries: SupplierUpdatePayload[]) => void;
  onDone: () => void;
  onToast: (msg: string) => void;
}) {
  const [leagueFilter, setLeagueFilter] = useState<string>('Premier League');
  const [teamQuery, setTeamQuery] = useState('');
  const [kitSuffix, setKitSuffix] = useState('Home 2026/27');
  const [customTeam, setCustomTeam] = useState('');
  const [selected, setSelected] = useState<BulkTeamDraft[]>([]);
  const [templateSizes, setTemplateSizes] = useState<Record<string, string>>({});
  const [reviewing, setReviewing] = useState(false);

  const availableLeagues = useMemo(() => {
    const set = new Set<string>([...LEAGUES, ...clubs.map(([, lg]) => lg), 'Other']);
    return [...set].filter(Boolean);
  }, [clubs]);

  const filteredTeams = useMemo(() => {
    const q = norm(teamQuery);
    return clubs.filter(([club, lg]) => {
      if (leagueFilter && leagueFilter !== 'All leagues' && lg !== leagueFilter) return false;
      if (!q) return true;
      return score(q, norm(`${club} ${lg}`), '') != null;
    });
  }, [clubs, leagueFilter, teamQuery]);

  const selectedKeys = useMemo(() => new Set(selected.map((item) => item.key)), [selected]);

  const buildJerseyName = (club: string, suffix: string) => {
    const s = suffix.trim().replace(/\s+/g, ' ');
    return s ? `${club} ${s}` : club;
  };

  const makeDraft = (club: string, league: string): BulkTeamDraft => {
    const key = norm(club);
    const defaultSizes = Object.fromEntries(SZ.map((z) => [z, templateSizes[z] ?? '']));
    return {
      key,
      club,
      name: buildJerseyName(club, kitSuffix),
      league: league || 'Other',
      sizes: defaultSizes,
      invalid: new Set(),
    };
  };

  const toggleTeam = (club: string, league: string) => {
    const key = norm(club);
    setSelected((prev) =>
      prev.some((item) => item.key === key)
        ? prev.filter((item) => item.key !== key)
        : [...prev, makeDraft(club, league)]
    );
  };

  const handleSelectAllVisible = () => {
    setSelected((prev) => {
      const existing = new Set(prev.map((x) => x.key));
      const additions = filteredTeams
        .filter(([club]) => !existing.has(norm(club)))
        .map(([club, lg]) => makeDraft(club, lg));
      return additions.length ? [...prev, ...additions] : prev;
    });
  };

  const handleAddCustomTeam = () => {
    const clean = customTeam.trim().replace(/\s+/g, ' ');
    if (!clean) {
      onToast('Enter a team name first.');
      return;
    }
    const key = norm(clean);
    if (selectedKeys.has(key)) {
      onToast(`${clean} is already selected.`);
      return;
    }
    const lg = leagueFilter && leagueFilter !== 'All leagues' ? leagueFilter : 'Other';
    setSelected((prev) => [...prev, makeDraft(clean, lg)]);
    setCustomTeam('');
  };

  const handleSuffixChange = (nextSuffix: string) => {
    const prevSuffix = kitSuffix;
    setKitSuffix(nextSuffix);
    // Keep auto-generated names in sync without overwriting manual edits
    setSelected((prev) =>
      prev.map((item) => {
        const expectedPrev = buildJerseyName(item.club, prevSuffix);
        return item.name === expectedPrev
          ? { ...item, name: buildJerseyName(item.club, nextSuffix) }
          : item;
      })
    );
  };

  const handleApplyTemplateSizes = () => {
    const { sizes, invalid } = parseSizeMap(templateSizes);
    if (!sizes || invalid.size) {
      onToast('Use whole numbers, 0 or more.');
      return;
    }
    if (!selected.length) {
      onToast('Select at least one team first.');
      return;
    }
    setSelected((prev) =>
      prev.map((item) => ({
        ...item,
        sizes: Object.fromEntries(SZ.map((z) => [z, templateSizes[z] ?? ''])),
        invalid: new Set(),
        noStockErr: false,
      }))
    );
    onToast(`Applied sizes to ${selected.length} team${selected.length === 1 ? '' : 's'}.`);
  };

  const updateItem = (key: string, patch: Partial<BulkTeamDraft>) => {
    setSelected((prev) => prev.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  };

  const updateItemSize = (key: string, size: string, value: string) => {
    setSelected((prev) =>
      prev.map((item) =>
        item.key === key
          ? {
              ...item,
              sizes: { ...item.sizes, [size]: value },
              invalid: new Set([...item.invalid].filter((z) => z !== size)),
              noStockErr: false,
            }
          : item
      )
    );
  };

  const removeItem = (key: string) => {
    setSelected((prev) => prev.filter((item) => item.key !== key));
  };

  const validateSelections = (): SupplierUpdatePayload[] | null => {
    if (!selected.length) {
      onToast('Select at least one team first.');
      return null;
    }
    let hasError = false;
    let firstErrorMsg = '';
    const payloads: SupplierUpdatePayload[] = [];

    const nextSelected = selected.map((item) => {
      const cleanName = item.name.trim().replace(/\s+/g, ' ');
      const { sizes, invalid } = parseSizeMap(item.sizes);
      const missingStock = Boolean(sizes && !SZ.some((z) => sizes[z] > 0));
      if (!cleanName && !firstErrorMsg) {
        firstErrorMsg = 'Every selected team needs a jersey name.';
      }
      if (invalid.size && !firstErrorMsg) {
        firstErrorMsg = `Use whole numbers (0 or more) for ${item.club}.`;
      }
      if (missingStock && !firstErrorMsg) {
        firstErrorMsg = `Enter stock for at least one size for ${cleanName || item.club}.`;
      }
      if (!cleanName || !sizes || missingStock) {
        hasError = true;
        return { ...item, invalid, noStockErr: missingStock };
      }
      const existing = findMatchingProduct(products, cleanName);
      payloads.push(
        existing
          ? {
              kind: 'update',
              pid: existing.id,
              name: existing.n,
              league: existing.league || item.league,
              sizes,
            }
          : {
              kind: 'new',
              name: cleanName,
              league: item.league || 'Other',
              sizes,
            }
      );
      return { ...item, invalid: new Set<string>(), noStockErr: false };
    });

    setSelected(nextSelected);
    if (hasError) {
      onToast(firstErrorMsg || 'Check the highlighted teams before reviewing.');
      return null;
    }
    return payloads;
  };

  const handleGoReview = () => {
    if (validateSelections()) {
      setReviewing(true);
    }
  };

  const handleSubmitAll = () => {
    const payloads = validateSelections();
    if (!payloads) {
      setReviewing(false);
      return;
    }
    onSubmitBatch(payloads);
    const newCount = payloads.filter((p) => p.kind === 'new').length;
    const updCount = payloads.length - newCount;
    const parts: string[] = [];
    if (newCount) parts.push(`${newCount} new`);
    if (updCount) parts.push(`${updCount} stock update${updCount === 1 ? '' : 's'}`);
    onToast(
      `Sent ${payloads.length} jersey${payloads.length === 1 ? '' : 's'} to admin (${parts.join(', ')}).`
    );
    setSelected([]);
    setTemplateSizes({});
    setReviewing(false);
    onDone();
  };

  const reviewItems = useMemo(() => {
    if (!reviewing) return [];
    return selected.map((item) => {
      const cleanName = item.name.trim().replace(/\s+/g, ' ');
      const { sizes } = parseSizeMap(item.sizes);
      const safeSizes = sizes || {};
      const existing = findMatchingProduct(products, cleanName);
      const totalUnits = SZ.reduce((a, z) => a + (safeSizes[z] || 0), 0);
      return {
        key: item.key,
        name: existing ? existing.n : cleanName,
        league: existing ? existing.league || item.league : item.league,
        kind: existing ? ('update' as const) : ('new' as const),
        sizes: safeSizes,
        totalUnits,
      };
    });
  }, [reviewing, selected, products]);

  const totalUnits = useMemo(
    () => reviewItems.reduce((sum, item) => sum + item.totalUnits, 0),
    [reviewItems]
  );

  if (reviewing) {
    const newCount = reviewItems.filter((r) => r.kind === 'new').length;
    const updateCount = reviewItems.length - newCount;

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b-2 border-dashed border-line pb-3">
          <div>
            <h2 className="mb-1 text-[20px] font-semibold">Review bulk submission</h2>
            <p className="m-0 text-[13px] text-mut">
              Confirm every team and its sizes below before sending everything to the admin.
            </p>
          </div>
          <span className="rounded-full bg-pill px-3 py-1 text-[12px] font-semibold text-ink">
            {reviewItems.length} team{reviewItems.length === 1 ? '' : 's'} · {totalUnits} unit
            {totalUnits === 1 ? '' : 's'}
          </span>
        </div>

        <div className="flex flex-wrap gap-2 text-[12px]">
          {newCount > 0 && (
            <span className="rounded-full bg-accent px-2.5 py-0.5 font-semibold text-white">
              {newCount} new jersey{newCount === 1 ? '' : 's'}
            </span>
          )}
          {updateCount > 0 && (
            <span className="rounded-full bg-pill px-2.5 py-0.5 font-semibold text-ink">
              {updateCount} stock update{updateCount === 1 ? '' : 's'}
            </span>
          )}
        </div>

        <ul className="grid list-none gap-2.5 p-0">
          {reviewItems.map((item) => (
            <li
              key={item.key}
              className="rounded-[12px] border border-line bg-bg/50 px-3.5 py-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <b className="block break-words text-[14.5px] font-semibold text-ink">
                    {item.name}
                  </b>
                  <span className="text-[12px] text-mut">{item.league}</span>
                </div>
                <span
                  className={`flex-none rounded-full px-2.5 py-[2px] text-[11px] font-semibold ${
                    item.kind === 'new' ? 'bg-accent text-white' : 'bg-pill text-ink'
                  }`}
                >
                  {item.kind === 'new' ? 'New jersey' : 'Stock update'}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                <span className="font-medium text-ink">{fmtQ(item.sizes)}</span>
                <span className="text-mut">{item.totalUnits} total</span>
              </div>
            </li>
          ))}
        </ul>

        <div className="grid grid-cols-[1fr_2fr] gap-2.5 max-[480px]:grid-cols-1">
          <button
            type="button"
            onClick={() => setReviewing(false)}
            className="inline-flex min-h-[50px] items-center justify-center gap-1.5 rounded-[10px] border-line bg-white text-[14px] font-medium text-ink"
          >
            <Icon name="l" size={16} /> Back to edit
          </button>
          <button
            type="button"
            onClick={handleSubmitAll}
            className="inline-flex min-h-[50px] items-center justify-center gap-2 border-ink bg-ink text-[15px] font-medium text-white hover:border-accent hover:bg-accent"
          >
            <Icon name="ok" size={18} /> Submit all {reviewItems.length} jersey
            {reviewItems.length === 1 ? '' : 's'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="mb-1 text-[20px] font-semibold">Bulk add jerseys by team</h2>
        <p className="m-0 text-[13px] text-mut">
          Select multiple teams at once, set available sizes for each team, review, and send them
          all together.
        </p>
      </div>

      {/* Step 1: League + kit name suffix */}
      <div className="grid grid-cols-2 gap-3 max-[580px]:grid-cols-1">
        <label className="m-0">
          League
          <select
            value={leagueFilter}
            onChange={(e) => setLeagueFilter(e.target.value)}
            className="mb-0 mt-1"
          >
            <option value="All leagues">All leagues</option>
            {availableLeagues.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="m-0">
          Kit type / season suffix
          <input
            value={kitSuffix}
            onChange={(e) => handleSuffixChange(e.target.value)}
            placeholder="e.g. Home 2026/27"
            maxLength={40}
            className="mb-0 mt-1"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {KIT_SUFFIX_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => handleSuffixChange(preset)}
            className={`min-h-[32px] rounded-full px-3 py-0 text-[12px] font-medium ${
              kitSuffix === preset ? 'z-on' : 'bg-bg/70'
            }`}
          >
            {preset}
          </button>
        ))}
      </div>

      {/* Step 2: Multi-select teams */}
      <div className="rounded-[12px] border border-line bg-bg/40 p-3.5">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <b className="text-[13.5px] font-semibold text-ink">
            1. Select teams ({selected.length} selected)
          </b>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={handleSelectAllVisible}
              className="min-h-[32px] rounded-full px-3 py-0 text-[12px] font-medium"
            >
              Select all visible
            </button>
            {selected.length > 0 && (
              <button
                type="button"
                onClick={() => setSelected([])}
                className="min-h-[32px] rounded-full px-3 py-0 text-[12px] font-medium text-mut"
              >
                Clear ({selected.length})
              </button>
            )}
          </div>
        </div>

        <input
          value={teamQuery}
          onChange={(e) => setTeamQuery(e.target.value)}
          placeholder={`Search ${leagueFilter === 'All leagues' ? 'all' : leagueFilter} teams, e.g. Arsenal`}
          aria-label="Filter teams"
          autoComplete="off"
          className="mb-2.5 mt-0"
        />

        <div className="grid max-h-[260px] grid-cols-2 gap-2 overflow-y-auto pr-0.5 sm:grid-cols-3">
          {filteredTeams.map(([club, lg]) => {
            const key = norm(club);
            const checked = selectedKeys.has(key);
            const candidateName = buildJerseyName(club, kitSuffix);
            const exists = Boolean(findMatchingProduct(products, candidateName));
            return (
              <label
                key={`${lg}-${club}`}
                className={`m-0 flex cursor-pointer items-start gap-2 rounded-[10px] border px-2.5 py-2 text-[13px] font-normal transition-colors ${
                  checked
                    ? 'border-ink bg-white shadow-[0_0_0_1px_var(--ink)]'
                    : 'border-line bg-white/80 hover:border-ink/40'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleTeam(club, lg)}
                  className="m-0 mt-0.5 h-4 w-4 flex-none accent-accent"
                />
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-[13px] font-semibold text-ink">{club}</b>
                  <span className="block truncate text-[11px] text-mut">
                    {exists ? 'In catalog · update' : lg}
                  </span>
                </span>
              </label>
            );
          })}
          {!filteredTeams.length && (
            <p className="col-span-full py-4 text-center text-[13px] text-mut">
              No matching teams. Add a custom team below.
            </p>
          )}
        </div>

        <div className="mt-3 flex gap-2 max-[480px]:flex-col">
          <input
            value={customTeam}
            onChange={(e) => setCustomTeam(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustomTeam();
              }
            }}
            placeholder="Or add another team name..."
            aria-label="Add custom team name"
            className="m-0 flex-1"
          />
          <button
            type="button"
            onClick={handleAddCustomTeam}
            className="min-h-[44px] flex-none rounded-[10px] px-4 text-[13px] font-medium"
          >
            + Add team
          </button>
        </div>
      </div>

      {/* Step 3: Per-team sizes & optional quick-fill */}
      {selected.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <b className="text-[13.5px] font-semibold text-ink">
              2. Set available sizes for each team
            </b>
            <span className="text-[12px] text-mut">
              Each team keeps its own sizes and jersey details.
            </span>
          </div>

          <div className="rounded-[12px] border border-dashed border-line bg-bg/40 p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-mut">
                Quick fill: copy sizes to all {selected.length} selected teams
              </span>
              <button
                type="button"
                onClick={handleApplyTemplateSizes}
                className="min-h-[32px] rounded-full px-3 py-0 text-[12px] font-semibold text-ink"
              >
                Apply to all
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
              {SZ.map((z) => (
                <label key={z} className="m-0 text-center text-[11px] font-semibold text-mut">
                  {z}
                  <input
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    placeholder="0"
                    aria-label={`Quick fill size ${z}`}
                    value={templateSizes[z] ?? ''}
                    onChange={(e) =>
                      setTemplateSizes((prev) => ({ ...prev, [z]: e.target.value }))
                    }
                    className="mb-0 mt-0.5 min-h-[36px] rounded-[7px] px-0.5 py-1 text-center text-[13px] font-medium text-ink"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {selected.map((item) => {
              const existing = findMatchingProduct(products, item.name);
              return (
                <div
                  key={item.key}
                  className={`rounded-[12px] border bg-white p-3.5 ${
                    item.noStockErr || item.invalid.size ? 'border-accent' : 'border-line'
                  }`}
                >
                  <div className="mb-2.5 flex items-start justify-between gap-2">
                    <div className="grid flex-1 grid-cols-[1.5fr_1fr] gap-2 max-[520px]:grid-cols-1">
                      <input
                        value={item.name}
                        onChange={(e) => updateItem(item.key, { name: e.target.value })}
                        placeholder="Jersey name"
                        maxLength={60}
                        aria-label={`${item.club} jersey name`}
                        className="m-0 py-2 text-[13.5px] font-semibold"
                      />
                      <select
                        value={item.league}
                        onChange={(e) => updateItem(item.key, { league: e.target.value })}
                        aria-label={`${item.club} league`}
                        className="m-0 py-2 text-[13px]"
                      >
                        {availableLeagues.map((l) => (
                          <option key={l} value={l}>
                            {l}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.key)}
                      aria-label={`Remove ${item.club}`}
                      className="z-ib grid min-h-[36px] w-[36px] flex-none place-items-center rounded-full p-0 hover:bg-ink hover:text-white"
                    >
                      <Icon name="x" size={14} />
                    </button>
                  </div>

                  <div className="mb-2 flex items-center justify-between gap-2 text-[11.5px]">
                    <span
                      className={`rounded-full px-2 py-[1px] font-semibold ${
                        existing ? 'bg-pill text-ink' : 'bg-accent text-white'
                      }`}
                    >
                      {existing ? 'Stock update' : 'New jersey'}
                    </span>
                    {item.noStockErr && (
                      <span className="font-medium text-accent">
                        Enter stock for at least one size
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
                    {SZ.map((z) => (
                      <label key={z} className="m-0 text-center text-[11px] font-semibold text-mut">
                        {z}
                        <input
                          type="number"
                          min={0}
                          step={1}
                          inputMode="numeric"
                          placeholder="0"
                          aria-label={`${item.name || item.club} size ${z}`}
                          value={item.sizes[z] ?? ''}
                          onChange={(e) => updateItemSize(item.key, z, e.target.value)}
                          className={`mb-0 mt-0.5 min-h-[38px] rounded-[7px] px-0.5 py-1 text-center text-[13.5px] font-medium text-ink ${
                            item.invalid.has(z) ? 'border-accent bg-[#fff3f3]' : ''
                          }`}
                        />
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handleGoReview}
        disabled={!selected.length}
        className="mt-2 inline-flex min-h-[52px] w-full items-center justify-center gap-2 border-ink bg-ink text-[15px] font-medium text-white hover:border-accent hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
      >
        Review {selected.length ? `${selected.length} selected team${selected.length === 1 ? '' : 's'}` : 'selections'}{' '}
        <Icon name="r" size={16} />
      </button>
    </div>
  );
}

export function SupplierPage({
  db,
  clubs,
  tab,
  onTabChange,
  onLogout,
  onSubmitUpdate,
  onSubmitUpdatesBatch,
  onToast,
}: SupplierPageProps) {
  const [search, setSearch] = useState('');
  const [leagueFilter, setLeagueFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [addMode, setAddMode] = useState<'single' | 'bulk'>('single');
  const [newName, setNewName] = useState('');
  const [newLeague, setNewLeague] = useState('Other');
  const [newSizes, setNewSizes] = useState<Record<string, string>>({});
  const [newBad, setNewBad] = useState<Set<string>>(new Set());

  const knownClubs = useMemo<KnownClub[]>(
    () => (clubs && clubs.length ? clubs : db.clubs && db.clubs.length ? db.clubs : KNOWN),
    [clubs, db.clubs]
  );

  const handleBatchSubmit = (entries: SupplierUpdatePayload[]) => {
    if (onSubmitUpdatesBatch) {
      onSubmitUpdatesBatch(entries);
    } else {
      entries.forEach((e) => onSubmitUpdate(e));
    }
  };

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
        <div
          className={`mx-auto mb-3 rounded-[16px] border border-line bg-white p-6 max-[520px]:p-4 ${
            addMode === 'bulk' ? 'max-w-[780px]' : 'max-w-[560px]'
          }`}
        >
          <div className="mb-4 flex justify-center">
            <div className="inline-flex rounded-full border border-line bg-bg p-1">
              <button
                type="button"
                onClick={() => setAddMode('single')}
                className={`min-h-[36px] rounded-full border-0 px-4 py-1 text-[13px] font-medium ${
                  addMode === 'single'
                    ? 'z-on'
                    : 'bg-transparent text-mut hover:bg-pill hover:shadow-none'
                }`}
              >
                Single jersey
              </button>
              <button
                type="button"
                onClick={() => setAddMode('bulk')}
                className={`min-h-[36px] rounded-full border-0 px-4 py-1 text-[13px] font-medium ${
                  addMode === 'bulk'
                    ? 'z-on'
                    : 'bg-transparent text-mut hover:bg-pill hover:shadow-none'
                }`}
              >
                Bulk add teams
              </button>
            </div>
          </div>

          {addMode === 'bulk' ? (
            <BulkAddTeamsPanel
              products={db.p}
              clubs={knownClubs}
              onSubmitBatch={handleBatchSubmit}
              onDone={() => onTabChange('History')}
              onToast={onToast}
            />
          ) : (
            <>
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
            </>
          )}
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
