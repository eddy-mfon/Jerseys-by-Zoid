import { useRef, useState } from 'react';
import { flyToCart, replayAnimation } from '../lib/effects';
import { money, sizes } from '../lib/format';
import { Icon } from './Icons';
import { Modal } from './Modal';
import { Pic } from './Pic';
import type { Product, Settings } from '../types';

interface QuickViewModalProps {
  product: Product;
  settings: Settings;
  onClose: () => void;
  onAdd: (size: string) => void;
}

export function QuickViewModal({ product, settings, onClose, onAdd }: QuickViewModalProps) {
  const [size, setSize] = useState('');
  const [warn, setWarn] = useState(false);
  const warnRef = useRef<HTMLDivElement>(null);
  const avail = sizes(product, '');

  const handleAdd = (btn: HTMLButtonElement) => {
    if (!size) {
      setWarn(true);
      replayAnimation(warnRef.current, 'shake');
      return;
    }
    onAdd(size);
    flyToCart(btn);
    window.setTimeout(onClose, 250);
  };

  return (
    <Modal onClose={onClose}>
      <div
        className="anim-rise relative w-[min(420px,100%)] rounded-[18px] bg-bg p-[22px] max-[700px]:w-full max-[700px]:rounded-[18px_18px_0_0]"
        role="dialog"
        aria-modal="true"
        aria-label={`Add ${product.n} to cart`}
      >
        <button
          type="button"
          className="z-ib absolute right-3 top-3 grid min-h-[38px] w-[38px] place-items-center rounded-full p-0 hover:bg-ink hover:text-white"
          onClick={onClose}
          aria-label="Close"
        >
          <Icon name="x" size={16} />
        </button>
        <div className="mb-4 flex items-center gap-[14px]">
          <Pic product={product} index={1} className="!aspect-square !w-[72px] flex-none !rounded-[10px]" />
          <div>
            <b>{product.n}</b>
            <div>{money(product.price)}</div>
          </div>
        </div>
        <label>Pick a size</label>
        <div className="flex flex-wrap gap-2">
          {avail.length
            ? avail.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setSize(s);
                    setWarn(false);
                  }}
                  className={`min-w-[54px] rounded-[6px] text-[13px] ${size === s ? 'z-on' : ''}`}
                >
                  {s}
                </button>
              ))
            : 'Sold out'}
        </div>
        <div
          ref={warnRef}
          hidden={!warn}
          role="alert"
          className="my-3 rounded-[10px] bg-accent px-4 py-[14px] text-[16px] font-bold text-white"
        >
          Please pick a size first.
        </div>
        <button
          type="button"
          className="mt-4 inline-flex min-h-[54px] w-full items-center justify-center gap-2 border-ink bg-ink text-[16px] font-medium text-white hover:bg-black"
          onClick={(e) => handleAdd(e.currentTarget)}
        >
          <Icon name="b" size={18} /> Add to cart
        </button>
        <a
          href={`#p${product.id}`}
          onClick={onClose}
          className="mt-[14px] block text-center text-mut"
        >
          Customize with name and number (+{money(+settings.cb)})
        </a>
      </div>
    </Modal>
  );
}
