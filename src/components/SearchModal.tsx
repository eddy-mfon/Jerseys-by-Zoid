import { useEffect, useMemo, useRef, useState } from 'react';
import { liveLG, money, ok } from '../lib/format';
import { findProducts, splitHighlightParts } from '../lib/search';
import { navigateHash } from '../hooks/useHashRoute';
import { Icon } from './Icons';
import { Modal } from './Modal';
import { Pic } from './Pic';
import type { Product } from '../types';

interface SearchModalProps {
  products: Product[];
  onClose: () => void;
  onSelectLeague: (league: string) => void;
}

function Highlighted({ text, tokens }: { text: string; tokens: string[] }) {
  const parts = splitHighlightParts(text, tokens);
  return (
    <>
      {parts.map((p, i) =>
        p.match ? (
          <mark key={i} className="rounded-[3px] bg-[#8a030318] px-[1px] text-inherit">
            {p.text}
          </mark>
        ) : (
          <span key={i}>{p.text}</span>
        )
      )}
    </>
  );
}

export function SearchModal({ products, onClose, onSelectLeague }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [hi, setHi] = useState(-1);
  const listRef = useRef<HTMLDivElement>(null);

  const trimmed = query.trim();
  const tokens = useMemo(() => trimmed.toLowerCase().split(/\s+/).filter(Boolean), [trimmed]);
  const leagues = useMemo(() => liveLG(products), [products]);
  const popular = useMemo(
    () => products.filter((p) => ok(p) && p.feat).slice(0, 4),
    [products]
  );
  const results = useMemo(() => findProducts(products, query), [products, query]);

  const flatRows: Array<{ href: string; product: Product; pre?: boolean }> = useMemo(() => {
    if (!trimmed) return popular.map((product) => ({ href: `#p${product.id}`, product }));
    return [
      ...results.have.map((product) => ({ href: `#p${product.id}`, product })),
      ...results.pre.map((product) => ({ href: product.href || `#p${product.id}`, product, pre: true })),
    ];
  }, [trimmed, popular, results]);

  useEffect(() => {
    setHi(-1);
    if (listRef.current) listRef.current.scrollTop = 0;
  }, [query]);

  useEffect(() => {
    if (hi >= 0) {
      const rows = listRef.current?.querySelectorAll<HTMLElement>('.srow-item');
      rows?.[hi]?.scrollIntoView({ block: 'nearest' });
    }
  }, [hi]);

  const renderStockRow = (p: Product, idx: number, ts: string[]) => (
    <a
      key={`h-${p.id}`}
      role="option"
      aria-selected={hi === idx}
      href={`#p${p.id}`}
      onClick={() => onClose()}
      className={`srow-item flex items-center gap-[14px] rounded-[10px] px-[10px] py-2 text-inherit no-underline transition-[0.15s] hover:bg-bg ${
        hi === idx ? 'bg-bg' : ''
      }`}
    >
      <Pic product={p} index={1} className="!aspect-square !w-[60px] flex-none !rounded-[8px]" />
      <span className="min-w-0 flex-1">
        <b className="block overflow-hidden text-ellipsis whitespace-nowrap font-medium">
          <Highlighted text={p.n} tokens={ts} />
        </b>
        <em className="block overflow-hidden text-ellipsis whitespace-nowrap text-[13px] not-italic text-mut">
          {[p.league, p.season].filter(Boolean).join(', ')}
        </em>
      </span>
      <span className="whitespace-nowrap font-semibold">{money(p.price)}</span>
    </a>
  );

  const renderPreRow = (p: Product, idx: number) => (
    <a
      key={`p-${p.href || p.id}`}
      role="option"
      aria-selected={hi === idx}
      href={p.href || `#p${p.id}`}
      onClick={() => onClose()}
      className={`srow-item flex items-center gap-[14px] rounded-[10px] px-[10px] py-2 text-inherit no-underline transition-[0.15s] hover:bg-bg ${
        hi === idx ? 'bg-bg' : ''
      }`}
    >
      <Pic product={p} index={1} className="!aspect-square !w-[60px] flex-none !rounded-[8px]" />
      <span className="min-w-0 flex-1">
        <b className="block overflow-hidden text-ellipsis whitespace-nowrap font-medium">{p.n}</b>
        <em className="block overflow-hidden text-ellipsis whitespace-nowrap text-[13px] not-italic text-mut">
          <i className="mr-[6px] whitespace-nowrap rounded-full bg-accent px-2 py-[2px] text-[10px] font-bold uppercase not-italic tracking-[0.05em] text-white">
            Pre-order
          </i>
          {p.cust ? 'Not listed yet' : 'Out of stock'}
        </em>
      </span>
      <span className="whitespace-nowrap font-semibold">{money(p.price)}</span>
    </a>
  );

  return (
    <Modal onClose={onClose} top>
      <div
        className="anim-rise w-[min(640px,100%)]"
        role="dialog"
        aria-modal="true"
        aria-label="Search jerseys"
      >
        <div className="overflow-hidden rounded-[18px] bg-white shadow-[0_30px_70px_#0006]">
          <div className="flex items-center gap-3 border-b border-line py-1 pl-5 pr-[10px] text-mut">
            <Icon name="s" size={20} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setHi((prev) => Math.min(flatRows.length - 1, prev + 1));
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setHi((prev) => Math.max(0, prev - 1));
                } else if (e.key === 'Enter') {
                  const pick = flatRows[hi] || flatRows[0];
                  if (pick) {
                    navigateHash(pick.href);
                    onClose();
                  }
                }
              }}
              placeholder="Search jerseys, e.g. Liverpool"
              aria-label="Search jerseys"
              autoComplete="off"
              enterKeyHint="search"
              className="m-0 border-0 bg-transparent px-0 py-[18px] text-[18px] text-ink focus-visible:outline-none"
            />
            <button
              type="button"
              className="z-ib grid min-h-[38px] w-[38px] flex-none place-items-center rounded-full p-0 hover:bg-ink hover:text-white"
              onClick={onClose}
              aria-label="Close search"
            >
              <Icon name="x" size={16} />
            </button>
          </div>

          <div
            ref={listRef}
            id="sr"
            role="listbox"
            className="sr-scroll m-0 max-h-[min(52vh,440px)] overflow-y-auto px-2 pb-2 pt-[6px]"
          >
            {!trimmed ? (
              <>
                <div className="px-3 pb-[6px] pt-3 text-[12px] font-medium text-mut">
                  Browse by league
                </div>
                <div className="flex flex-wrap gap-2 px-3 pb-[6px] pt-[2px]">
                  {leagues.map((l) => (
                    <button
                      key={l}
                      type="button"
                      className="min-h-[36px] rounded-full px-4 py-[6px] text-[13px]"
                      onClick={() => {
                        onSelectLeague(l);
                        onClose();
                      }}
                    >
                      {l}
                    </button>
                  ))}
                </div>
                {popular.length > 0 && (
                  <>
                    <div className="px-3 pb-[6px] pt-3 text-[12px] font-medium text-mut">
                      Popular
                    </div>
                    {popular.map((p, i) => renderStockRow(p, i, []))}
                  </>
                )}
              </>
            ) : (
              <>
                {results.have.length > 0 && (
                  <>
                    <div className="px-3 pb-[6px] pt-3 text-[12px] font-medium text-mut">
                      {results.have.length} in stock
                    </div>
                    {results.have.map((p, i) => renderStockRow(p, i, tokens))}
                  </>
                )}
                {results.pre.length > 0 && (
                  <>
                    <div className="px-3 pb-[6px] pt-3 text-[12px] font-medium text-mut">
                      {results.have.length ? 'Also available to pre-order' : 'Out of stock right now'}
                    </div>
                    {results.pre.map((p, i) => renderPreRow(p, results.have.length + i))}
                  </>
                )}
                {!results.have.length && !results.pre.length && (
                  <div className="grid gap-1 px-4 py-[34px] text-center">
                    <b>No jerseys match “{trimmed}”</b>
                    <span className="text-mut">
                      Try a club name like Liverpool, or pick a league.
                    </span>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="sfoot flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-[12px] text-mut">
            <span className="sfoot-kb">Arrow keys to browse, Enter to open</span>
            <a
              href="#catalog"
              className="font-medium text-ink no-underline hover:text-accent"
              onClick={(e) => {
                e.preventDefault();
                onSelectLeague('');
                onClose();
              }}
            >
              View full catalog
            </a>
          </div>
        </div>
      </div>
    </Modal>
  );
}
