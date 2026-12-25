import { useEffect, useMemo, useRef, useState } from 'react';
import { navigateHash } from '../hooks/useHashRoute';
import { money } from '../lib/format';
import { findProducts, splitHighlightParts } from '../lib/search';
import type { KnownClub, Product } from '../types';
import { Icon } from './Icons';
import { Pic } from './Pic';

interface SearchBarProps {
  products: Product[];
  clubs?: KnownClub[];
  query: string;
  onQueryChange: (q: string) => void;
  className?: string;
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

export function SearchBar({
  products,
  clubs,
  query,
  onQueryChange,
  className = '',
}: SearchBarProps) {
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const trimmed = query.trim();
  const tokens = useMemo(() => trimmed.toLowerCase().split(/\s+/).filter(Boolean), [trimmed]);
  const results = useMemo(
    () => findProducts(products, query, '', clubs),
    [products, query, clubs]
  );

  const flatRows: Array<{ href: string; product: Product; pre?: boolean }> = useMemo(() => {
    if (!trimmed) return [];
    return [
      ...results.have.map((product) => ({ href: `#p${product.id}`, product })),
      ...results.pre.map((product) => ({
        href: product.href || `#p${product.id}`,
        product,
        pre: true,
      })),
    ];
  }, [trimmed, results]);

  useEffect(() => {
    setHi(-1);
    if (listRef.current) listRef.current.scrollTop = 0;
  }, [query]);

  useEffect(() => {
    if (hi >= 0) {
      const rows = listRef.current?.querySelectorAll<HTMLElement>('.hs-row');
      rows?.[hi]?.scrollIntoView({ block: 'nearest' });
    }
  }, [hi]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const chooseHref = (href: string) => {
    setOpen(false);
    inputRef.current?.blur();
    navigateHash(href);
  };

  return (
    <div ref={wrapRef} className={`relative w-full ${className}`}>
      <div className="flex min-h-[48px] w-full items-center gap-2.5 rounded-[12px] border border-line bg-white pl-3.5 pr-1.5 shadow-[0_1px_2px_rgba(28,33,30,0.04)] transition-shadow focus-within:border-ink focus-within:shadow-[0_0_0_2px_var(--a)] sm:min-h-[52px] sm:pl-4">
        <Icon name="s" size={18} className="flex-none text-mut" />
        <input
          ref={inputRef}
          id="catalog-search"
          type="search"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onQueryChange(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setOpen(false);
              inputRef.current?.blur();
            } else if (e.key === 'ArrowDown' && flatRows.length) {
              e.preventDefault();
              setOpen(true);
              setHi((prev) => Math.min(flatRows.length - 1, prev + 1));
            } else if (e.key === 'ArrowUp' && flatRows.length) {
              e.preventDefault();
              setHi((prev) => Math.max(0, prev - 1));
            } else if (e.key === 'Enter') {
              if (flatRows.length) {
                e.preventDefault();
                const pick = flatRows[hi] || flatRows[0];
                if (pick) chooseHref(pick.href);
              } else if (trimmed) {
                setOpen(true);
              }
            }
          }}
          placeholder="Search club or national team (e.g. Arsenal)"
          aria-label="Search clubs and jerseys"
          aria-expanded={open && Boolean(trimmed)}
          aria-controls="catalog-search-results"
          autoComplete="off"
          enterKeyHint="search"
          className="m-0 w-full min-w-0 flex-1 border-0 bg-transparent px-0 py-2.5 text-[15px] text-ink focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              onQueryChange('');
              setHi(-1);
              inputRef.current?.focus();
            }}
            className="z-ib grid min-h-[38px] w-[38px] flex-none place-items-center rounded-full border-0 bg-transparent p-0 text-ink hover:bg-pill hover:shadow-none"
          >
            <Icon name="x" size={16} />
          </button>
        )}
      </div>

      {open && trimmed && (
        <div
          ref={listRef}
          id="catalog-search-results"
          role="listbox"
          aria-label="Search suggestions"
          className="sr-scroll anim-ddin absolute left-0 right-0 top-[calc(100%+6px)] z-[20] max-h-[min(62vh,440px)] overflow-y-auto rounded-[16px] border border-line bg-white p-2 shadow-[0_20px_50px_rgba(28,33,30,0.18)]"
        >
          {results.have.length > 0 && (
            <>
              <div className="px-3 pb-1 pt-2 text-[11.5px] font-semibold uppercase tracking-[0.04em] text-mut">
                In stock ({results.have.length})
              </div>
              {results.have.map((p, i) => (
                <a
                  key={`h-${p.id}`}
                  role="option"
                  aria-selected={hi === i}
                  href={`#p${p.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    chooseHref(`#p${p.id}`);
                  }}
                  className={`hs-row flex min-h-[58px] items-center gap-3 rounded-[10px] px-2.5 py-2 text-inherit no-underline transition-colors hover:bg-bg ${
                    hi === i ? 'bg-bg' : ''
                  }`}
                >
                  <Pic
                    product={p}
                    index={0}
                    className="!aspect-square !w-[48px] flex-none !rounded-[8px]"
                  />
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-[14px] font-medium text-ink">
                      <Highlighted text={p.n} tokens={tokens} />
                    </b>
                    <em className="block truncate text-[12px] not-italic text-mut">
                      {[p.league, p.season].filter(Boolean).join(' · ')}
                    </em>
                  </span>
                  <span className="whitespace-nowrap text-[13.5px] font-semibold text-ink">
                    {money(p.price)}
                  </span>
                </a>
              ))}
            </>
          )}

          {results.pre.length > 0 && (
            <>
              <div className="px-3 pb-1 pt-2.5 text-[11.5px] font-semibold uppercase tracking-[0.04em] text-mut">
                {results.have.length ? 'Also available to pre-order' : 'Available to pre-order'}
              </div>
              {results.pre.map((p, i) => {
                const rowIdx = results.have.length + i;
                const href = p.href || `#p${p.id}`;
                return (
                  <a
                    key={`p-${href}`}
                    role="option"
                    aria-selected={hi === rowIdx}
                    href={href}
                    onClick={(e) => {
                      e.preventDefault();
                      chooseHref(href);
                    }}
                    className={`hs-row flex min-h-[58px] items-center gap-3 rounded-[10px] px-2.5 py-2 text-inherit no-underline transition-colors hover:bg-bg ${
                      hi === rowIdx ? 'bg-bg' : ''
                    }`}
                  >
                    <Pic
                      product={p}
                      index={0}
                      className="!aspect-square !w-[48px] flex-none !rounded-[8px]"
                    />
                    <span className="min-w-0 flex-1">
                      <b className="block truncate text-[14px] font-medium text-ink">{p.n}</b>
                      <em className="block truncate text-[12px] not-italic text-mut">
                        <i className="mr-1.5 rounded-full bg-accent px-2 py-[1px] text-[9.5px] font-bold uppercase not-italic text-white">
                          Pre-order
                        </i>
                        {p.league || 'Out of stock'}
                      </em>
                    </span>
                    <span className="whitespace-nowrap text-[13.5px] font-semibold text-ink">
                      {money(p.price)}
                    </span>
                  </a>
                );
              })}
            </>
          )}

          {!results.have.length && !results.pre.length && (
            <div className="px-4 py-6 text-center" role="status">
              <b className="block text-[15px] font-semibold text-ink">No club found</b>
              <span className="mt-1 block text-[13px] text-mut">
                We only carry and accept pre-orders for real clubs in the top 5 leagues or our catalog.
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
