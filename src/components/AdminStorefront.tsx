import { useMemo, useState } from 'react';
import { KNOWN, LEAGUES } from '../data/catalog';
import { money, ok } from '../lib/format';
import { core } from '../lib/search';
import {
  cloneStorefront,
  makeSectionId,
  sectionScheduleLabel,
} from '../lib/storefront';
import type {
  CarouselSlide,
  KnownClub,
  Product,
  SectionLayout,
  SlideArt,
  SlideKind,
  SlideLinkType,
  SlideTheme,
  StorefrontConfig,
  StorefrontSection,
} from '../types';
import { ConfirmModal } from './ConfirmModal';
import { Icon } from './Icons';
import { Pic } from './Pic';

interface AdminStorefrontProps {
  draft: StorefrontConfig;
  live: StorefrontConfig;
  products: Product[];
  clubs: KnownClub[];
  onUpdateDraft: (next: StorefrontConfig) => void;
  onPublish: () => void;
  onDiscardDraft: () => void;
  onPreview: () => void;
  onSaveClubs: (clubs: KnownClub[]) => void;
  onToast: (message: string) => void;
}

type StorefrontSubTab = 'sections' | 'carousel' | 'clubs';

const SLIDE_THEMES: ReadonlyArray<{ value: SlideTheme; label: string; cls: string }> = [
  { value: 's1', label: 'Charcoal & red', cls: 'zhs-s1' },
  { value: 's2', label: 'Dark glow', cls: 'zhs-s2' },
  { value: 's3', label: 'Sky & navy', cls: 'zhs-s3' },
  { value: 's4', label: 'Midnight', cls: 'zhs-s4' },
  { value: 's5', label: 'Blood red', cls: 'zhs-s5' },
];

const SLIDE_ARTS: ReadonlyArray<{ value: SlideArt; label: string }> = [
  { value: 'none', label: 'Text only' },
  { value: 'newest', label: '3 newest jerseys' },
  { value: 'custom', label: 'Back print demo' },
  { value: 'homeaway', label: 'Home & away kits' },
  { value: 'delivery', label: 'Delivery truck icon' },
];

function moveItem<T>(arr: T[], from: number, to: number): T[] {
  if (to < 0 || to >= arr.length || from === to) return arr;
  const copy = [...arr];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

/** Reads an uploaded banner image into a data URL, keeping PNG crisp and avoiding cropping/stretching. */
function readBannerFile(
  file: File,
  maxWidth: number,
  onDone: (dataUrl: string, w: number, h: number) => void,
  onError: (msg: string) => void
): void {
  const validMime = ['image/png', 'image/jpeg', 'image/webp'];
  const validExt = /\.(png|jpe?g|webp)$/i.test(file.name);
  if (!validMime.includes(file.type) && !validExt) {
    onError('Please choose a PNG, JPG, or WebP image.');
    return;
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    const scale = Math.min(1, maxWidth / Math.max(1, natW));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(natW * scale));
    canvas.height = Math.max(1, Math.round(natH * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      URL.revokeObjectURL(url);
      onError('Could not process that image.');
      return;
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const outMime =
      file.type === 'image/png' || /\.png$/i.test(file.name)
        ? 'image/png'
        : file.type === 'image/webp' || /\.webp$/i.test(file.name)
          ? 'image/webp'
          : 'image/jpeg';
    const dataUrl =
      outMime === 'image/png'
        ? canvas.toDataURL('image/png')
        : canvas.toDataURL(outMime, 0.88);
    URL.revokeObjectURL(url);
    onDone(dataUrl, natW, natH);
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    onError('Could not read that image file.');
  };
  img.src = url;
}

function scheduleBadgeClass(label: string): string {
  if (label === 'Hidden') return 'bg-pill text-mut';
  if (label.startsWith('Ended')) return 'bg-[#fdecec] text-accent';
  if (label.startsWith('Scheduled')) return 'bg-[#fff4e0] text-[#8a5203]';
  return 'bg-[#e3f3e6] text-[#1f5a2c]';
}

function fingerprint(cfg: StorefrontConfig): string {
  return JSON.stringify({ slides: cfg.slides, sections: cfg.sections });
}

export function AdminStorefront({
  draft,
  live,
  products,
  clubs,
  onUpdateDraft,
  onPublish,
  onDiscardDraft,
  onPreview,
  onSaveClubs,
  onToast,
}: AdminStorefrontProps) {
  const [subTab, setSubTab] = useState<StorefrontSubTab>('sections');
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editingSlideId, setEditingSlideId] = useState<string | null>(null);
  const [dragSecIdx, setDragSecIdx] = useState<number | null>(null);
  const [dragSlideIdx, setDragSlideIdx] = useState<number | null>(null);
  const [dragProdIdx, setDragProdIdx] = useState<number | null>(null);
  const [productSearch, setProductSearch] = useState('');
  const [productCatFilter, setProductCatFilter] = useState('');
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  // Clubs tab state
  const [clubName, setClubName] = useState('');
  const [clubLeague, setClubLeague] = useState('Premier League');
  const [clubSearch, setClubSearch] = useState('');
  const [clubLeagueFilter, setClubLeagueFilter] = useState('');

  const isDirty = useMemo(
    () => fingerprint(draft) !== fingerprint(live),
    [draft, live]
  );

  const editingSection = useMemo(
    () => draft.sections.find((s) => s.id === editingSectionId) || null,
    [draft.sections, editingSectionId]
  );

  const editingSlide = useMemo(
    () => draft.slides.find((s) => s.id === editingSlideId) || null,
    [draft.slides, editingSlideId]
  );

  const updateSections = (sections: StorefrontSection[]) => {
    onUpdateDraft({ ...cloneStorefront(draft), sections, updatedAt: Date.now() });
  };

  const updateSlides = (slides: CarouselSlide[]) => {
    onUpdateDraft({ ...cloneStorefront(draft), slides, updatedAt: Date.now() });
  };

  const patchSection = (id: string, patch: Partial<StorefrontSection>) => {
    updateSections(
      draft.sections.map((s) => (s.id === id ? { ...s, ...patch } : s))
    );
  };

  const patchSlide = (id: string, patch: Partial<CarouselSlide>) => {
    updateSlides(draft.slides.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const handleAddSection = () => {
    const title = 'New section';
    const next: StorefrontSection = {
      id: makeSectionId(title),
      title,
      subtitle: '',
      layout: 'grid',
      visible: true,
      productIds: [],
      sectionPrices: {},
    };
    updateSections([next, ...draft.sections]);
    setEditingSectionId(next.id);
    setProductSearch('');
    setProductCatFilter('');
    onToast('Section added to draft. Rename it and pick products.');
  };

  const handleAddSlide = (kind: SlideKind) => {
    const next: CarouselSlide =
      kind === 'image'
        ? {
            id: `slide-${Date.now().toString(36)}`,
            kind: 'image',
            visible: true,
            desktopImg: '',
            mobileImg: '',
            alt: '',
            linkType: '',
            linkTarget: '',
          }
        : {
            id: `slide-${Date.now().toString(36)}`,
            kind: 'card',
            visible: true,
            theme: 's1',
            eyebrow: 'Featured',
            heading: 'New headline',
            body: 'Short description for customers.',
            buttonText: '',
            art: 'none',
            linkType: '',
            linkTarget: '',
          };
    updateSlides([...draft.slides, next]);
    setEditingSlideId(next.id);
    onToast(kind === 'image' ? 'Image banner added to draft.' : 'Card slide added to draft.');
  };

  const pickerProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products
      .filter((p) => {
        if (!p.pub) return false;
        if (productCatFilter && p.cat !== productCatFilter) return false;
        if (!q) return true;
        return `${p.n} ${p.league} ${p.cat} ${p.club || ''}`.toLowerCase().includes(q);
      })
      .sort((a, b) => Number(ok(b)) - Number(ok(a)) || a.n.localeCompare(b.n));
  }, [products, productSearch, productCatFilter]);

  const filteredClubs = useMemo(() => {
    const q = clubSearch.trim().toLowerCase();
    return clubs
      .map((entry, idx) => ({ entry, idx }))
      .filter(({ entry: [name, lg] }) => {
        if (clubLeagueFilter && lg !== clubLeagueFilter) return false;
        if (!q) return true;
        return `${name} ${lg}`.toLowerCase().includes(q);
      })
      .sort((a, b) => a.entry[0].localeCompare(b.entry[0]));
  }, [clubs, clubSearch, clubLeagueFilter]);

  const allClubLeagues = useMemo(() => {
    const s = new Set<string>([...LEAGUES, 'Other']);
    clubs.forEach(([, lg]) => {
      if (lg) s.add(lg);
    });
    return [...s];
  }, [clubs]);

  const handleAddClub = () => {
    const name = clubName.trim().replace(/\s+/g, ' ');
    if (!name) {
      onToast('Enter a club name first.');
      return;
    }
    if (clubs.some(([n]) => core(n) === core(name))) {
      onToast('That club is already in the list.');
      return;
    }
    onSaveClubs([...clubs, [name, clubLeague]]);
    setClubName('');
    onToast(`Added ${name} (${clubLeague}).`);
  };

  return (
    <div className="space-y-5">
      {/* Header & Preview/Publish Bar */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="m-0 text-[24px] font-medium tracking-[-0.02em]">Storefront</h2>
          <p className="mt-1 max-w-[44em] text-[13.5px] text-mut">
            Arrange your homepage carousel, sections, special prices, schedules, and allowed clubs.
            Changes stay hidden from customers until you click <b>Publish</b>.
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-[12px] font-semibold ${
            isDirty ? 'bg-[#fff4e0] text-[#8a5203]' : 'bg-[#e3f3e6] text-[#1f5a2c]'
          }`}
        >
          {isDirty ? 'Unpublished draft changes' : 'All changes published'}
        </span>
      </div>

      {/* Sub-navigation */}
      <div className="no-scrollbar flex flex-wrap items-center gap-2">
        {(
          [
            ['sections', `Sections (${draft.sections.length})`],
            ['carousel', `Carousel (${draft.slides.length})`],
            ['clubs', `Allowed clubs (${clubs.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setSubTab(key);
              setEditingSectionId(null);
              setEditingSlideId(null);
            }}
            className={`min-h-[42px] rounded-full px-5 text-[13.5px] font-medium ${
              subTab === key ? 'z-on' : 'bg-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ================= SECTIONS TAB ================= */}
      {subTab === 'sections' && (
        <div className="space-y-4">
          {editingSection ? (
            <div className="rounded-[16px] border border-line bg-white p-5 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
                <button
                  type="button"
                  onClick={() => setEditingSectionId(null)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-bg px-4 text-[13px] font-medium"
                >
                  <Icon name="l" size={15} /> Back to all sections
                </button>
                <span
                  className={`rounded-full px-3 py-1 text-[12px] font-semibold ${scheduleBadgeClass(
                    sectionScheduleLabel(editingSection)
                  )}`}
                >
                  {sectionScheduleLabel(editingSection)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 max-[640px]:grid-cols-1">
                <label className="m-0 text-[13px] font-medium">
                  Section title
                  <input
                    value={editingSection.title}
                    onChange={(e) => patchSection(editingSection.id, { title: e.target.value })}
                    placeholder="e.g. Valentine’s Special"
                    className="mb-0 mt-1"
                  />
                </label>
                <label className="m-0 text-[13px] font-medium">
                  Subtitle <span className="font-normal text-mut">(optional)</span>
                  <input
                    value={editingSection.subtitle || ''}
                    onChange={(e) => patchSection(editingSection.id, { subtitle: e.target.value })}
                    placeholder="Short line shown under the heading"
                    className="mb-0 mt-1"
                  />
                </label>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3 max-[760px]:grid-cols-1">
                <div>
                  <span className="mb-1.5 block text-[13px] font-medium">Layout</span>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        ['grid', 'Grid'],
                        ['horizontal', 'Horizontal scroll'],
                      ] as ReadonlyArray<[SectionLayout, string]>
                    ).map(([val, lbl]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => patchSection(editingSection.id, { layout: val })}
                        className={`min-h-[42px] rounded-[10px] px-2 text-[13px] font-medium ${
                          editingSection.layout === val ? 'z-on' : 'bg-bg'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="m-0 text-[13px] font-medium">
                  Start date <span className="font-normal text-mut">(optional)</span>
                  <div className="mt-1 flex gap-1.5">
                    <input
                      type="date"
                      value={editingSection.startDate || ''}
                      onChange={(e) =>
                        patchSection(editingSection.id, { startDate: e.target.value || undefined })
                      }
                      className="m-0 flex-1"
                    />
                    {editingSection.startDate && (
                      <button
                        type="button"
                        aria-label="Clear start date"
                        onClick={() => patchSection(editingSection.id, { startDate: undefined })}
                        className="min-h-[42px] w-[42px] flex-none p-0 text-mut"
                      >
                        <Icon name="x" size={14} />
                      </button>
                    )}
                  </div>
                </label>

                <label className="m-0 text-[13px] font-medium">
                  End date <span className="font-normal text-mut">(optional)</span>
                  <div className="mt-1 flex gap-1.5">
                    <input
                      type="date"
                      value={editingSection.endDate || ''}
                      onChange={(e) =>
                        patchSection(editingSection.id, { endDate: e.target.value || undefined })
                      }
                      className="m-0 flex-1"
                    />
                    {editingSection.endDate && (
                      <button
                        type="button"
                        aria-label="Clear end date"
                        onClick={() => patchSection(editingSection.id, { endDate: undefined })}
                        className="min-h-[42px] w-[42px] flex-none p-0 text-mut"
                      >
                        <Icon name="x" size={14} />
                      </button>
                    )}
                  </div>
                </label>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-4 border-y border-line py-3">
                <label className="m-0 flex cursor-pointer items-center gap-2.5 text-[14px] font-medium">
                  <input
                    type="checkbox"
                    checked={editingSection.visible}
                    onChange={(e) => patchSection(editingSection.id, { visible: e.target.checked })}
                    className="m-0 h-5 w-5 flex-none accent-accent"
                  />
                  Show this section on the homepage
                </label>
                <span className="text-[12.5px] text-mut">
                  If you set a start or end date, it appears and disappears automatically.
                </span>
              </div>

              {/* Chosen products + order + section offer prices */}
              <div className="mt-5">
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="m-0 text-[16px] font-semibold text-ink">
                    Products in this section ({editingSection.productIds.length})
                  </h3>
                  <span className="text-[12px] text-mut">
                    Drag or use arrows to reorder. Section price applies only inside this section
                    while it is active.
                  </span>
                </div>

                {editingSection.isDefaultAllOther && (
                  <p className="mb-3 rounded-[10px] bg-bg px-3.5 py-2.5 text-[12.5px] text-mut">
                    This default section automatically shows all published in-stock jerseys in a
                    scattered order, including jerseys showcased in sections above. You can also
                    pin specific items first below.
                  </p>
                )}

                {editingSection.productIds.length === 0 ? (
                  <p className="rounded-[12px] border border-dashed border-line bg-bg/50 px-4 py-6 text-center text-[13.5px] text-mut">
                    No products selected yet. Tick products from the list below to add them.
                  </p>
                ) : (
                  <ul className="grid list-none gap-2 p-0">
                    {editingSection.productIds.map((pid, idx) => {
                      const p = products.find((x) => x.id === pid);
                      if (!p) return null;
                      const offerVal = editingSection.sectionPrices?.[pid];
                      return (
                        <li
                          key={pid}
                          draggable
                          onDragStart={() => setDragProdIdx(idx)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => {
                            if (dragProdIdx != null && dragProdIdx !== idx) {
                              patchSection(editingSection.id, {
                                productIds: moveItem(editingSection.productIds, dragProdIdx, idx),
                              });
                            }
                            setDragProdIdx(null);
                          }}
                          onDragEnd={() => setDragProdIdx(null)}
                          className={`flex flex-wrap items-center gap-3 rounded-[12px] border bg-bg/40 p-2.5 ${
                            dragProdIdx === idx ? 'border-accent opacity-70' : 'border-line'
                          }`}
                        >
                          <Pic
                            product={p}
                            index={0}
                            className="!aspect-square !w-[48px] flex-none !rounded-[8px]"
                          />
                          <div className="min-w-[140px] flex-1">
                            <b className="block truncate text-[13.5px] font-semibold text-ink">
                              {p.n}
                            </b>
                            <span className="text-[12px] text-mut">
                              Regular price: {money(p.price)}
                            </span>
                          </div>

                          <label className="m-0 flex items-center gap-1.5 text-[12px] font-medium text-mut">
                            <span className="whitespace-nowrap">Offer (₦)</span>
                            <input
                              type="number"
                              min={0}
                              step="any"
                              inputMode="decimal"
                              placeholder="Regular"
                              value={offerVal != null ? String(offerVal) : ''}
                              onChange={(e) => {
                                const raw = e.target.value;
                                const nextPrices = { ...(editingSection.sectionPrices || {}) };
                                if (!raw || Number(raw) <= 0) {
                                  delete nextPrices[pid];
                                } else {
                                  nextPrices[pid] = Number(raw);
                                }
                                patchSection(editingSection.id, { sectionPrices: nextPrices });
                              }}
                              className="m-0 w-[112px] px-2.5 py-1.5 text-[13px] font-semibold text-ink"
                            />
                          </label>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`Move ${p.n} up`}
                              disabled={idx === 0}
                              onClick={() =>
                                patchSection(editingSection.id, {
                                  productIds: moveItem(editingSection.productIds, idx, idx - 1),
                                })
                              }
                              className="grid min-h-[36px] w-[36px] place-items-center rounded-[8px] p-0 disabled:opacity-35"
                            >
                              <Icon name="up" size={15} />
                            </button>
                            <button
                              type="button"
                              aria-label={`Move ${p.n} down`}
                              disabled={idx === editingSection.productIds.length - 1}
                              onClick={() =>
                                patchSection(editingSection.id, {
                                  productIds: moveItem(editingSection.productIds, idx, idx + 1),
                                })
                              }
                              className="grid min-h-[36px] w-[36px] place-items-center rounded-[8px] p-0 disabled:opacity-35"
                            >
                              <Icon name="d" size={15} />
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove ${p.n} from section`}
                              onClick={() => {
                                const nextPrices = { ...(editingSection.sectionPrices || {}) };
                                delete nextPrices[pid];
                                patchSection(editingSection.id, {
                                  productIds: editingSection.productIds.filter((x) => x !== pid),
                                  sectionPrices: nextPrices,
                                });
                              }}
                              className="grid min-h-[36px] w-[36px] place-items-center rounded-[8px] p-0 text-mut hover:border-accent hover:text-accent"
                            >
                              <Icon name="x" size={14} />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Add products picker */}
              <div className="mt-6 border-t border-line pt-5">
                <h3 className="m-0 mb-2 text-[15px] font-semibold text-ink">Add products</h3>
                <div className="mb-3 flex flex-wrap gap-2">
                  <input
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search jerseys, kits, or leagues"
                    aria-label="Search products to add"
                    className="m-0 min-w-[200px] flex-1"
                  />
                  <select
                    value={productCatFilter}
                    onChange={(e) => setProductCatFilter(e.target.value)}
                    aria-label="Filter products by category"
                    className="m-0 w-[190px] max-[520px]:w-full"
                  >
                    <option value="">All categories</option>
                    {['Jerseys', 'Football kits', 'Birthday packages', 'Football Boots', 'Zoid Specials'].map(
                      (c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div className="sr-scroll grid max-h-[340px] grid-cols-2 gap-2 overflow-y-auto pr-1 max-[640px]:grid-cols-1">
                  {pickerProducts.slice(0, 60).map((p) => {
                    const checked = editingSection.productIds.includes(p.id);
                    return (
                      <label
                        key={p.id}
                        className={`m-0 flex cursor-pointer items-center gap-2.5 rounded-[10px] border p-2 font-normal transition-colors ${
                          checked ? 'border-ink bg-[#f8f7f3]' : 'border-line bg-white hover:bg-bg/50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            if (checked) {
                              const nextPrices = { ...(editingSection.sectionPrices || {}) };
                              delete nextPrices[p.id];
                              patchSection(editingSection.id, {
                                productIds: editingSection.productIds.filter((x) => x !== p.id),
                                sectionPrices: nextPrices,
                              });
                            } else {
                              patchSection(editingSection.id, {
                                productIds: [...editingSection.productIds, p.id],
                              });
                            }
                          }}
                          className="m-0 h-5 w-5 flex-none accent-accent"
                        />
                        <Pic
                          product={p}
                          index={0}
                          className="!aspect-square !w-[40px] flex-none !rounded-[6px]"
                        />
                        <span className="min-w-0 flex-1">
                          <b className="block truncate text-[13px] font-medium text-ink">{p.n}</b>
                          <span className="block truncate text-[11.5px] text-mut">
                            {money(p.price)} · {p.cat}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                  {pickerProducts.length === 0 && (
                    <p className="col-span-full py-6 text-center text-[13px] text-mut">
                      No published products match your search.
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-line bg-white px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-pill text-[13px] font-bold text-ink">
                    1
                  </span>
                  <div>
                    <b className="block text-[14px] font-semibold text-ink">Hero Carousel</b>
                    <span className="text-[12.5px] text-mut">
                      Always appears at the top · {draft.slides.filter((s) => s.visible).length}{' '}
                      visible slide{draft.slides.filter((s) => s.visible).length === 1 ? '' : 's'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSubTab('carousel')}
                  className="min-h-[38px] rounded-full px-4 text-[13px] font-medium"
                >
                  Edit carousel
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddSection}
                className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 border-ink bg-ink text-[14.5px] font-semibold text-white hover:border-accent hover:bg-accent"
              >
                + Add new section (e.g. Valentine’s Special)
              </button>

              <p className="m-0 text-[12.5px] text-mut">
                Tip: Drag sections on desktop or use the up and down arrows on phones/tablets to
                change homepage order.
              </p>

              <div className="space-y-2.5">
                {draft.sections.map((sec, idx) => {
                  const statusLabel = sectionScheduleLabel(sec);
                  const offerCount = Object.keys(sec.sectionPrices || {}).length;
                  return (
                    <div
                      key={sec.id}
                      draggable
                      onDragStart={() => setDragSecIdx(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragSecIdx != null && dragSecIdx !== idx) {
                          updateSections(moveItem(draft.sections, dragSecIdx, idx));
                        }
                        setDragSecIdx(null);
                      }}
                      onDragEnd={() => setDragSecIdx(null)}
                      className={`flex flex-wrap items-center gap-3 rounded-[14px] border bg-white p-3.5 transition-colors ${
                        dragSecIdx === idx ? 'border-accent opacity-70' : 'border-line'
                      } ${!sec.visible ? 'opacity-75' : ''}`}
                    >
                      <span
                        className="grid h-8 w-8 flex-none place-items-center rounded-full bg-bg text-[12.5px] font-bold text-ink"
                        title="Order on homepage"
                      >
                        {idx + 2}
                      </span>

                      <div className="min-w-[180px] flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <b className="text-[15px] font-semibold text-ink">{sec.title}</b>
                          <span
                            className={`rounded-full px-2.5 py-[2px] text-[11px] font-semibold ${scheduleBadgeClass(
                              statusLabel
                            )}`}
                          >
                            {statusLabel}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[12.5px] text-mut">
                          {sec.layout === 'horizontal' ? 'Horizontal scroll' : 'Grid'} ·{' '}
                          {sec.isDefaultAllOther
                            ? 'Shows all jerseys (scattered)'
                            : `${sec.productIds.length} product${sec.productIds.length === 1 ? '' : 's'}`}
                          {offerCount > 0 ? ` · ${offerCount} offer price${offerCount === 1 ? '' : 's'}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Move ${sec.title} up`}
                          disabled={idx === 0}
                          onClick={() => updateSections(moveItem(draft.sections, idx, idx - 1))}
                          className="grid min-h-[38px] w-[38px] place-items-center rounded-[9px] p-0 disabled:opacity-35"
                        >
                          <Icon name="up" size={16} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Move ${sec.title} down`}
                          disabled={idx === draft.sections.length - 1}
                          onClick={() => updateSections(moveItem(draft.sections, idx, idx + 1))}
                          className="grid min-h-[38px] w-[38px] place-items-center rounded-[9px] p-0 disabled:opacity-35"
                        >
                          <Icon name="d" size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => patchSection(sec.id, { visible: !sec.visible })}
                          className="min-h-[38px] rounded-[9px] px-3 text-[12.5px] font-medium"
                        >
                          {sec.visible ? 'Hide' : 'Show'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSectionId(sec.id);
                            setProductSearch('');
                            setProductCatFilter('');
                          }}
                          className="min-h-[38px] rounded-[9px] border-ink bg-ink px-3.5 text-[12.5px] font-semibold text-white hover:bg-accent hover:border-accent"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${sec.title}`}
                          onClick={() =>
                            setConfirmState({
                              title: `Delete “${sec.title}”?`,
                              message:
                                'This removes the section from your draft homepage. Customers will still see it until you click Publish.',
                              confirmLabel: 'Delete section',
                              onConfirm: () => {
                                updateSections(draft.sections.filter((s) => s.id !== sec.id));
                                setConfirmState(null);
                                onToast(`Removed “${sec.title}” from draft.`);
                              },
                            })
                          }
                          className="grid min-h-[38px] w-[38px] place-items-center rounded-[9px] p-0 text-mut hover:border-accent hover:text-accent"
                        >
                          <Icon name="n" size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* ================= CAROUSEL TAB ================= */}
      {subTab === 'carousel' && (
        <div className="space-y-4">
          {editingSlide ? (
            <div className="rounded-[16px] border border-line bg-white p-5 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                <button
                  type="button"
                  onClick={() => setEditingSlideId(null)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-bg px-4 text-[13px] font-medium"
                >
                  <Icon name="l" size={15} /> Back to all slides
                </button>
                <label className="m-0 flex cursor-pointer items-center gap-2 text-[13.5px] font-medium">
                  <input
                    type="checkbox"
                    checked={editingSlide.visible}
                    onChange={(e) => patchSlide(editingSlide.id, { visible: e.target.checked })}
                    className="m-0 h-5 w-5 accent-accent"
                  />
                  Visible
                </label>
              </div>

              <div className="mb-4">
                <span className="mb-1.5 block text-[13px] font-medium">Slide type</span>
                <div className="grid grid-cols-2 gap-2 max-[520px]:grid-cols-1">
                  <button
                    type="button"
                    onClick={() => patchSlide(editingSlide.id, { kind: 'card' })}
                    className={`min-h-[44px] rounded-[10px] text-[13.5px] font-medium ${
                      editingSlide.kind === 'card' ? 'z-on' : 'bg-bg'
                    }`}
                  >
                    Editable card slide
                  </button>
                  <button
                    type="button"
                    onClick={() => patchSlide(editingSlide.id, { kind: 'image' })}
                    className={`min-h-[44px] rounded-[10px] text-[13.5px] font-medium ${
                      editingSlide.kind === 'image' ? 'z-on' : 'bg-bg'
                    }`}
                  >
                    Uploaded PNG banner
                  </button>
                </div>
              </div>

              {editingSlide.kind === 'image' ? (
                <div className="space-y-4">
                  {/* Desktop / Tablet PNG */}
                  <div className="rounded-[14px] border border-dashed border-ink/30 bg-bg/40 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <b className="block text-[14px] font-semibold text-ink">
                          Desktop &amp; tablet banner
                        </b>
                        <span className="text-[12.5px] text-mut">
                          Recommended size: <b className="text-ink">1920 × 720 px</b> (PNG)
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="m-0 inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-full bg-ink px-4 text-[13px] font-semibold text-white hover:bg-accent">
                          {editingSlide.desktopImg ? 'Replace banner' : 'Upload PNG'}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="sr-only"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              if (!file) return;
                              readBannerFile(
                                file,
                                1920,
                                (dataUrl, w, h) => {
                                  patchSlide(editingSlide.id, { desktopImg: dataUrl });
                                  onToast(`Desktop banner uploaded (${w} × ${h} px).`);
                                },
                                (err) => onToast(err)
                              );
                            }}
                          />
                        </label>
                        {editingSlide.desktopImg && (
                          <button
                            type="button"
                            onClick={() => patchSlide(editingSlide.id, { desktopImg: '' })}
                            className="min-h-[40px] rounded-full px-3 text-[12.5px] text-mut hover:text-accent"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                    {editingSlide.desktopImg ? (
                      <div className="mt-3 overflow-hidden rounded-[10px] border border-line bg-ink">
                        <img
                          src={editingSlide.desktopImg}
                          alt={editingSlide.alt || 'Desktop banner preview'}
                          className="block max-h-[240px] w-full object-contain"
                        />
                      </div>
                    ) : (
                      <p className="mt-3 text-[12.5px] text-mut">
                        No image uploaded yet. The banner will show in full without cropping or
                        stretching.
                      </p>
                    )}
                  </div>

                  {/* Optional Phone PNG */}
                  <div className="rounded-[14px] border border-dashed border-ink/30 bg-bg/40 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <b className="block text-[14px] font-semibold text-ink">
                          Phone banner <span className="font-normal text-mut">(optional)</span>
                        </b>
                        <span className="text-[12.5px] text-mut">
                          Recommended size: <b className="text-ink">1080 × 1350 px</b> (PNG). If
                          empty, the full desktop image is shown on phones.
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="m-0 inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-full bg-white px-4 text-[13px] font-semibold text-ink shadow-[inset_0_0_0_1px_var(--ink)] hover:bg-ink hover:text-white">
                          {editingSlide.mobileImg ? 'Replace phone image' : 'Upload phone PNG'}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="sr-only"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              if (!file) return;
                              readBannerFile(
                                file,
                                1080,
                                (dataUrl, w, h) => {
                                  patchSlide(editingSlide.id, { mobileImg: dataUrl });
                                  onToast(`Phone banner uploaded (${w} × ${h} px).`);
                                },
                                (err) => onToast(err)
                              );
                            }}
                          />
                        </label>
                        {editingSlide.mobileImg && (
                          <button
                            type="button"
                            onClick={() => patchSlide(editingSlide.id, { mobileImg: '' })}
                            className="min-h-[40px] rounded-full px-3 text-[12.5px] text-mut hover:text-accent"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                    {editingSlide.mobileImg && (
                      <div className="mt-3 flex justify-center overflow-hidden rounded-[10px] border border-line bg-ink p-2">
                        <img
                          src={editingSlide.mobileImg}
                          alt={editingSlide.alt || 'Phone banner preview'}
                          className="block max-h-[260px] w-auto object-contain"
                        />
                      </div>
                    )}
                  </div>

                  <label className="m-0 block text-[13px] font-medium">
                    Description (for screen readers)
                    <input
                      value={editingSlide.alt || ''}
                      onChange={(e) => patchSlide(editingSlide.id, { alt: e.target.value })}
                      placeholder="e.g. Valentine’s Special — 20% off selected jerseys"
                      className="mb-0 mt-1"
                    />
                  </label>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <span className="mb-1.5 block text-[13px] font-medium">Background colour</span>
                    <div className="flex flex-wrap gap-2">
                      {SLIDE_THEMES.map((t) => (
                        <button
                          key={t.value}
                          type="button"
                          onClick={() => patchSlide(editingSlide.id, { theme: t.value })}
                          className={`inline-flex min-h-[40px] items-center gap-2 rounded-full px-3 text-[12.5px] font-medium ${
                            (editingSlide.theme || 's1') === t.value
                              ? 'border-2 border-ink font-semibold'
                              : ''
                          }`}
                        >
                          <span className={`h-4 w-4 rounded-full ${t.cls}`} />
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 max-[600px]:grid-cols-1">
                    <label className="m-0 text-[13px] font-medium">
                      Small label above heading
                      <input
                        value={editingSlide.eyebrow || ''}
                        onChange={(e) => patchSlide(editingSlide.id, { eyebrow: e.target.value })}
                        placeholder="e.g. Just landed"
                        className="mb-0 mt-1"
                      />
                    </label>
                    <label className="m-0 text-[13px] font-medium">
                      Side artwork
                      <select
                        value={editingSlide.art || 'none'}
                        onChange={(e) =>
                          patchSlide(editingSlide.id, { art: e.target.value as SlideArt })
                        }
                        className="mb-0 mt-1"
                      >
                        {SLIDE_ARTS.map((a) => (
                          <option key={a.value} value={a.value}>
                            {a.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label className="m-0 block text-[13px] font-medium">
                    Heading
                    <input
                      value={editingSlide.heading || ''}
                      onChange={(e) => patchSlide(editingSlide.id, { heading: e.target.value })}
                      className="mb-0 mt-1"
                    />
                  </label>
                  <label className="m-0 block text-[13px] font-medium">
                    Message
                    <input
                      value={editingSlide.body || ''}
                      onChange={(e) => patchSlide(editingSlide.id, { body: e.target.value })}
                      className="mb-0 mt-1"
                    />
                  </label>
                  <label className="m-0 block text-[13px] font-medium">
                    Button text <span className="font-normal text-mut">(optional)</span>
                    <input
                      value={editingSlide.buttonText || ''}
                      onChange={(e) => patchSlide(editingSlide.id, { buttonText: e.target.value })}
                      placeholder="e.g. Shop now"
                      className="mb-0 mt-1"
                    />
                  </label>
                </div>
              )}

              {/* Optional slide link */}
              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 max-[600px]:grid-cols-1">
                <label className="m-0 text-[13px] font-medium">
                  When a customer taps this slide
                  <select
                    value={editingSlide.linkType || ''}
                    onChange={(e) =>
                      patchSlide(editingSlide.id, {
                        linkType: e.target.value as SlideLinkType,
                        linkTarget: '',
                      })
                    }
                    className="mb-0 mt-1"
                  >
                    <option value="">No link</option>
                    <option value="section">Open a homepage section</option>
                    <option value="product">Open a product</option>
                    <option value="search">Search a keyword (e.g. away)</option>
                  </select>
                </label>

                {editingSlide.linkType === 'section' && (
                  <label className="m-0 text-[13px] font-medium">
                    Choose section
                    <select
                      value={editingSlide.linkTarget || ''}
                      onChange={(e) => patchSlide(editingSlide.id, { linkTarget: e.target.value })}
                      className="mb-0 mt-1"
                    >
                      <option value="">Select a section</option>
                      {draft.sections.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {editingSlide.linkType === 'product' && (
                  <label className="m-0 text-[13px] font-medium">
                    Choose product
                    <select
                      value={editingSlide.linkTarget || ''}
                      onChange={(e) => patchSlide(editingSlide.id, { linkTarget: e.target.value })}
                      className="mb-0 mt-1"
                    >
                      <option value="">Select a product</option>
                      {products
                        .filter((p) => p.pub)
                        .map((p) => (
                          <option key={p.id} value={String(p.id)}>
                            {p.n}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
                {editingSlide.linkType === 'search' && (
                  <label className="m-0 text-[13px] font-medium">
                    Search word
                    <input
                      value={editingSlide.linkTarget || ''}
                      onChange={(e) => patchSlide(editingSlide.id, { linkTarget: e.target.value })}
                      placeholder="e.g. away or Arsenal"
                      className="mb-0 mt-1"
                    />
                  </label>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2.5 max-[520px]:grid-cols-1">
                <button
                  type="button"
                  onClick={() => handleAddSlide('image')}
                  className="inline-flex min-h-[50px] items-center justify-center gap-2 border-ink bg-ink text-[14px] font-semibold text-white hover:border-accent hover:bg-accent"
                >
                  + Add PNG banner slide
                </button>
                <button
                  type="button"
                  onClick={() => handleAddSlide('card')}
                  className="inline-flex min-h-[50px] items-center justify-center gap-2 bg-white text-[14px] font-semibold text-ink"
                >
                  + Add text card slide
                </button>
              </div>
              <p className="m-0 text-[12.5px] text-mut">
                PNG banner sizes: <b>1920 × 720 px</b> for desktop &amp; tablet, optional{' '}
                <b>1080 × 1350 px</b> for phones.
              </p>

              <div className="space-y-2.5">
                {draft.slides.map((slide, idx) => (
                  <div
                    key={slide.id}
                    draggable
                    onDragStart={() => setDragSlideIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragSlideIdx != null && dragSlideIdx !== idx) {
                        updateSlides(moveItem(draft.slides, dragSlideIdx, idx));
                      }
                      setDragSlideIdx(null);
                    }}
                    onDragEnd={() => setDragSlideIdx(null)}
                    className={`flex flex-wrap items-center gap-3 rounded-[14px] border bg-white p-3.5 ${
                      dragSlideIdx === idx ? 'border-accent opacity-70' : 'border-line'
                    } ${!slide.visible ? 'opacity-70' : ''}`}
                  >
                    <div
                      className={`grid h-14 w-24 flex-none place-items-center overflow-hidden rounded-[8px] border border-line text-[11px] font-semibold text-white ${
                        slide.kind === 'image' ? 'bg-ink' : `zhs-${slide.theme || 's1'}`
                      }`}
                    >
                      {slide.kind === 'image' && (slide.desktopImg || slide.mobileImg) ? (
                        <img
                          src={slide.desktopImg || slide.mobileImg}
                          alt=""
                          className="h-full w-full object-contain"
                        />
                      ) : slide.kind === 'image' ? (
                        <span className="text-[10px] text-white/75">No PNG yet</span>
                      ) : (
                        <span>Card</span>
                      )}
                    </div>

                    <div className="min-w-[170px] flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <b className="text-[14.5px] font-semibold text-ink">
                          {slide.kind === 'image'
                            ? slide.alt || `PNG banner ${idx + 1}`
                            : slide.heading || `Card slide ${idx + 1}`}
                        </b>
                        <span
                          className={`rounded-full px-2.5 py-[2px] text-[10.5px] font-semibold ${
                            slide.visible ? 'bg-[#e3f3e6] text-[#1f5a2c]' : 'bg-pill text-mut'
                          }`}
                        >
                          {slide.visible ? 'Visible' : 'Hidden'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12px] text-mut">
                        {slide.kind === 'image'
                          ? `PNG banner${slide.mobileImg ? ' · phone version included' : ' · desktop image used on all screens'}`
                          : `Editable card · ${slide.eyebrow || 'No label'}`}
                        {slide.linkType && slide.linkTarget ? ` · Linked (${slide.linkType})` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Move slide ${idx + 1} up`}
                        disabled={idx === 0}
                        onClick={() => updateSlides(moveItem(draft.slides, idx, idx - 1))}
                        className="grid min-h-[38px] w-[38px] place-items-center rounded-[9px] p-0 disabled:opacity-35"
                      >
                        <Icon name="up" size={16} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move slide ${idx + 1} down`}
                        disabled={idx === draft.slides.length - 1}
                        onClick={() => updateSlides(moveItem(draft.slides, idx, idx + 1))}
                        className="grid min-h-[38px] w-[38px] place-items-center rounded-[9px] p-0 disabled:opacity-35"
                      >
                        <Icon name="d" size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => patchSlide(slide.id, { visible: !slide.visible })}
                        className="min-h-[38px] rounded-[9px] px-3 text-[12.5px] font-medium"
                      >
                        {slide.visible ? 'Hide' : 'Show'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingSlideId(slide.id)}
                        className="min-h-[38px] rounded-[9px] border-ink bg-ink px-3.5 text-[12.5px] font-semibold text-white hover:bg-accent hover:border-accent"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete slide ${idx + 1}`}
                        onClick={() =>
                          setConfirmState({
                            title: 'Delete this slide?',
                            message:
                              'This removes the slide from your draft carousel. Customers will still see the live carousel until you click Publish.',
                            confirmLabel: 'Delete slide',
                            onConfirm: () => {
                              updateSlides(draft.slides.filter((s) => s.id !== slide.id));
                              setConfirmState(null);
                              onToast('Slide removed from draft.');
                            },
                          })
                        }
                        className="grid min-h-[38px] w-[38px] place-items-center rounded-[9px] p-0 text-mut hover:border-accent hover:text-accent"
                      >
                        <Icon name="n" size={15} />
                      </button>
                    </div>
                  </div>
                ))}
                {draft.slides.length === 0 && (
                  <p className="rounded-[12px] border border-dashed border-line bg-white px-4 py-8 text-center text-mut">
                    No slides yet. The homepage carousel will stay hidden until you add one.
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* ================= CLUBS TAB ================= */}
      {subTab === 'clubs' && (
        <div className="space-y-4">
          <div className="rounded-[16px] border border-line bg-white p-5 shadow-sm">
            <h3 className="m-0 text-[16px] font-semibold text-ink">Allowed clubs &amp; teams</h3>
            <p className="mt-1 text-[13px] text-mut">
              Search and pre-orders only accept clubs in this list (plus any club or national team
              already in your catalog). Made-up names like “Head FC” are automatically rejected.
            </p>

            <div className="mt-4 flex flex-wrap items-end gap-2.5">
              <label className="m-0 min-w-[200px] flex-1 text-[13px] font-medium">
                Add a promoted or extra club
                <input
                  value={clubName}
                  onChange={(e) => setClubName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddClub();
                  }}
                  placeholder="e.g. Coventry City"
                  className="mb-0 mt-1"
                />
              </label>
              <label className="m-0 w-[200px] text-[13px] font-medium max-[560px]:w-full">
                League
                <select
                  value={clubLeague}
                  onChange={(e) => setClubLeague(e.target.value)}
                  className="mb-0 mt-1"
                >
                  {allClubLeagues.map((lg) => (
                    <option key={lg} value={lg}>
                      {lg}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={handleAddClub}
                className="min-h-[46px] rounded-[10px] border-ink bg-ink px-5 text-[14px] font-semibold text-white hover:border-accent hover:bg-accent"
              >
                Add club
              </button>
            </div>
          </div>

          <div className="rounded-[16px] border border-line bg-white p-5 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-1 flex-wrap gap-2">
                <input
                  value={clubSearch}
                  onChange={(e) => setClubSearch(e.target.value)}
                  placeholder="Filter clubs..."
                  aria-label="Filter clubs"
                  className="m-0 min-w-[180px] flex-1"
                />
                <select
                  value={clubLeagueFilter}
                  onChange={(e) => setClubLeagueFilter(e.target.value)}
                  aria-label="Filter clubs by league"
                  className="m-0 w-[190px] max-[520px]:w-full"
                >
                  <option value="">All leagues ({clubs.length})</option>
                  {allClubLeagues.map((lg) => (
                    <option key={lg} value={lg}>
                      {lg}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() =>
                  setConfirmState({
                    title: 'Reset club list to defaults?',
                    message:
                      'This restores the default Premier League, La Liga, Serie A, Bundesliga, Ligue 1, and national team list. Any custom clubs you added will be removed.',
                    confirmLabel: 'Reset list',
                    onConfirm: () => {
                      onSaveClubs(KNOWN.map(([n, l]) => [n, l]));
                      setConfirmState(null);
                      onToast('Club list reset to defaults.');
                    },
                  })
                }
                className="min-h-[42px] rounded-[10px] bg-bg px-3.5 text-[12.5px] font-medium text-mut"
              >
                Reset defaults
              </button>
            </div>

            <div className="sr-scroll grid max-h-[420px] grid-cols-3 gap-2 overflow-y-auto pr-1 max-[820px]:grid-cols-2 max-[520px]:grid-cols-1">
              {filteredClubs.map(({ entry: [name, lg], idx }) => (
                <div
                  key={`${name}-${lg}`}
                  className="flex items-center justify-between gap-2 rounded-[10px] border border-line bg-bg/40 px-3 py-2"
                >
                  <div className="min-w-0">
                    <b className="block truncate text-[13.5px] font-medium text-ink">{name}</b>
                    <span className="block truncate text-[11.5px] text-mut">{lg}</span>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${name}`}
                    onClick={() =>
                      setConfirmState({
                        title: `Remove ${name}?`,
                        message:
                          'Customers will no longer be able to pre-order this club unless it still has a published product in the catalog.',
                        confirmLabel: 'Remove',
                        onConfirm: () => {
                          onSaveClubs(clubs.filter((_, i) => i !== idx));
                          setConfirmState(null);
                          onToast(`Removed ${name}.`);
                        },
                      })
                    }
                    className="grid min-h-[34px] w-[34px] flex-none place-items-center rounded-[8px] p-0 text-mut hover:border-accent hover:text-accent"
                  >
                    <Icon name="x" size={14} />
                  </button>
                </div>
              ))}
              {filteredClubs.length === 0 && (
                <p className="col-span-full py-6 text-center text-[13px] text-mut">
                  No clubs match your filter.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sticky Preview / Publish Bar (shown for Sections & Carousel) */}
      {subTab !== 'clubs' && (
        <div className="sticky bottom-3 z-[5] flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-line bg-white/95 p-3.5 shadow-[0_12px_28px_rgba(28,33,30,0.12)] backdrop-blur-[6px]">
          <p className="m-0 text-[13px] text-mut">
            {isDirty
              ? 'You have unpublished draft changes. Preview them safely, then click Publish.'
              : 'Live storefront matches your draft.'}
          </p>
          <div className="flex flex-wrap gap-2">
            {isDirty && (
              <button
                type="button"
                onClick={() =>
                  setConfirmState({
                    title: 'Discard draft changes?',
                    message:
                      'This reverts your draft back to what customers currently see on the live storefront.',
                    confirmLabel: 'Discard draft',
                    onConfirm: () => {
                      onDiscardDraft();
                      setEditingSectionId(null);
                      setEditingSlideId(null);
                      setConfirmState(null);
                      onToast('Draft reverted to live version.');
                    },
                  })
                }
                className="min-h-[44px] rounded-[10px] px-4 text-[13.5px] font-medium text-mut"
              >
                Discard
              </button>
            )}
            <button
              type="button"
              onClick={onPreview}
              className="min-h-[44px] rounded-[10px] bg-bg px-5 text-[13.5px] font-semibold text-ink hover:border-ink"
            >
              Preview
            </button>
            <button
              type="button"
              onClick={onPublish}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border-accent bg-accent px-6 text-[14px] font-semibold text-white hover:bg-ink hover:border-ink ${
                isDirty ? 'btn-pulse' : ''
              }`}
            >
              <Icon name="ok" size={16} /> Publish
            </button>
          </div>
        </div>
      )}

      {confirmState && (
        <ConfirmModal
          title={confirmState.title}
          message={confirmState.message}
          confirmLabel={confirmState.confirmLabel}
          onConfirm={confirmState.onConfirm}
          onCancel={() => setConfirmState(null)}
        />
      )}
    </div>
  );
}
