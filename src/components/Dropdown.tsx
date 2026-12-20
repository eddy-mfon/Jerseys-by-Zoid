import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icons';

interface DropdownProps {
  name: string;
  placeholder: string;
  options: string[];
  value: string;
  allLabel?: string;
  error?: boolean;
  onChange: (value: string) => void;
  className?: string;
}

export function Dropdown({
  name,
  placeholder,
  options,
  value,
  allLabel,
  error = false,
  onChange,
  className = '',
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const items: Array<[string, string]> = allLabel
    ? [['', allLabel], ...options.map((x): [string, string] => [x, x])]
    : options.map((x): [string, string] => [x, x]);

  const current = items.find((i) => i[0] === value);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setHi(-1);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setHi(-1);
        return;
      }
      if (!['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) return;
      if (e.key === 'Enter' || e.key === ' ') {
        if (hi >= 0 && items[hi]) {
          e.preventDefault();
          onChange(items[hi][0]);
          setOpen(false);
          setHi(-1);
          btnRef.current?.focus();
        }
        return;
      }
      e.preventDefault();
      setHi((prev) => {
        const next = Math.max(0, Math.min(items.length - 1, prev + (e.key === 'ArrowDown' ? 1 : -1)));
        const li = listRef.current?.children[next] as HTMLElement | undefined;
        li?.scrollIntoView({ block: 'nearest' });
        return next;
      });
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, hi, items, onChange]);

  useEffect(() => {
    if (open) {
      const sel = listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
      sel?.scrollIntoView({ block: 'nearest' });
    }
  }, [open]);

  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
    setHi(-1);
    btnRef.current?.focus();
  };

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <input type="hidden" name={name} id={name} value={value} />
      <button
        ref={btnRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={placeholder}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => {
            if (!o) setHi(-1);
            return !o;
          });
        }}
        className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-[12px] border bg-white py-0 pl-4 pr-[14px] text-left hover:!transform-none hover:border-ink hover:!shadow-none active:!transform-none active:!shadow-none ${
          error ? 'border-accent' : open ? 'border-ink' : 'border-line'
        }`}
      >
        <span>{current ? current[1] : placeholder}</span>
        <span
          className={`grid flex-none place-items-center transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        >
          <Icon name="d" size={16} />
        </span>
      </button>
      {open && (
        <ul
          ref={listRef}
          role="listbox"
          className="anim-ddin absolute left-0 right-0 top-[calc(100%+6px)] z-[12] m-0 max-h-[280px] origin-top list-none overflow-auto rounded-[14px] border border-line bg-white p-[6px] shadow-[0_18px_40px_#1c211e26]"
        >
          {items.map(([v, label], idx) => {
            const selected = v === value;
            return (
              <li
                key={v || '__all'}
                role="option"
                data-v={v}
                aria-selected={selected}
                onClick={() => pick(v)}
                className={`flex cursor-pointer items-center justify-between gap-[10px] rounded-[9px] px-3 py-[11px] hover:bg-bg ${
                  hi === idx ? 'bg-bg' : ''
                } ${selected ? 'font-semibold' : ''}`}
              >
                {label}
                {selected && <Icon name="ok" size={15} className="flex-none text-accent" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
