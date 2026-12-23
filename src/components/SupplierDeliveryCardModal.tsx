import { useEffect, useState } from 'react';
import { Icon, ZoidLogoMark } from './Icons';
import { JerseyBackPrint } from './JerseyBackPrint';
import { Modal } from './Modal';
import { Pic } from './Pic';
import { generateSupplierCardImg } from '../lib/cardImg';
import { imgSrc } from '../lib/format';
import { kit } from '../lib/kits';
import { nn } from '../lib/pricing';
import type { CartLine, Order, Product } from '../types';

/** Renders a catalog-style image or 2x2 collage for an order's jerseys (back print shown when customized). */
export function OrderJerseyCollage({
  items,
  products,
  className = '',
}: {
  items: CartLine[];
  products: Product[];
  className?: string;
}) {
  const safeItems = items.slice(0, 4);
  const extra = items.length - 4;
  const k = safeItems.length;

  if (!k) {
    return (
      <div
        className={`grid aspect-[1/1.05] place-items-center rounded-[10px] bg-card p-3 text-center text-[12px] text-mut ${className}`}
      >
        No preview
      </div>
    );
  }

  const gridCls =
    k === 1
      ? 'grid-cols-1 grid-rows-1'
      : k === 2
        ? 'grid-cols-2 grid-rows-1'
        : 'grid-cols-2 grid-rows-2';

  return (
    <div className={`grid aspect-[1/1.05] gap-1.5 overflow-hidden rounded-[10px] ${gridCls} ${className}`}>
      {safeItems.map((c, i) => {
        const p = products.find((x) => x.id === c.id);
        if (!p) {
          return (
            <div
              key={`${c.id}-${i}`}
              className="grid place-items-center rounded-[8px] bg-card p-2 text-center text-[11px] text-mut"
            >
              #{c.id}
            </div>
          );
        }
        const [nm, num] = nn(c);
        const custom = Boolean(c.x);
        const imgIndex = custom ? 1 : 0;
        const imgUrl = imgSrc(p, imgIndex);
        return (
          <Pic
            key={`${c.id}-${c.size}-${i}`}
            product={p}
            index={imgIndex}
            className={`!aspect-auto !h-full !w-full !rounded-[8px] !p-1 ${
              k === 3 && i === 0 ? 'row-span-2' : ''
            }`}
          >
            {custom && (
              <JerseyBackPrint
                imageUrl={imgUrl}
                name={nm}
                number={num}
                kit={kit(p)}
                isLightShirt={p.lt || !imgUrl}
              />
            )}
            <span className="absolute bottom-1.5 left-1.5 z-[2] rounded-full bg-ink/90 px-2 py-[1px] text-[10px] font-semibold text-white">
              {c.size} × {c.qty}
            </span>
            {i === 3 && extra > 0 && (
              <span className="absolute inset-0 z-[3] grid place-items-center bg-[#1c211ecc] text-[20px] font-bold text-white">
                +{extra}
              </span>
            )}
          </Pic>
        );
      })}
    </div>
  );
}

/**
 * Limited-detail Supplier Delivery Card preview & PNG download.
 * Strictly shows ONLY: jersey photo(s) with customization preview, jersey name,
 * size/qty, customization name & number, and destination location.
 */
export function SupplierDeliveryCardContent({
  order,
  products,
  onToast,
}: {
  order: Order;
  products: Product[];
  onToast: (msg: string) => void;
}) {
  const items = order.items || [];
  const [pngUrl, setPngUrl] = useState('');

  useEffect(() => {
    let active = true;
    generateSupplierCardImg(order.no, items, order.destination || '', products, order.mode)
      .then((url) => {
        if (active) setPngUrl(url);
      })
      .catch(() => {
        // ignore canvas error
      });
    return () => {
      active = false;
    };
  }, [order.no, items, order.destination, order.mode, products]);

  const handleDownload = async () => {
    try {
      const url =
        pngUrl ||
        (await generateSupplierCardImg(order.no, items, order.destination || '', products, order.mode));
      setPngUrl(url);
      const a = document.createElement('a');
      a.href = url;
      a.download = `zoid-supplier-card-${order.no}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch {
      onToast('Could not create supplier delivery card image.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-[16px] border border-line bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-line pb-3">
          <ZoidLogoMark className="h-[30px] w-auto text-ink" />
          <div className="text-right">
            <span className="block text-[10px] font-bold uppercase tracking-[0.08em] text-mut">
              Supplier Dispatch Card
            </span>
            <b className="text-[15px] font-bold text-accent">Order {order.no}</b>
          </div>
        </div>

        {/* Destination location ONLY */}
        <div className="mb-3 rounded-[12px] bg-bg px-3.5 py-3">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-mut">
            Deliver to
          </span>
          <b className="mt-0.5 block break-words text-[15px] font-semibold text-ink">
            {order.destination || 'Confirm location on WhatsApp'}
          </b>
          {order.mode && (
            <span className="mt-1 inline-block rounded-full bg-white px-2.5 py-[2px] text-[11px] font-medium text-accent shadow-[inset_0_0_0_1px_var(--line)]">
              {order.mode}
            </span>
          )}
        </div>

        {/* Jersey list with limited details */}
        {items.length ? (
          <ul className="grid list-none gap-3 p-0">
            {items.map((c, idx) => {
              const p = products.find((x) => x.id === c.id);
              const [nm, num] = nn(c);
              const custom = Boolean(c.x);
              const imgIndex = custom ? 1 : 0;
              const imgUrl = p ? imgSrc(p, imgIndex) : '';
              return (
                <li
                  key={`${c.id}-${c.size}-${idx}`}
                  className="grid grid-cols-[96px_1fr] items-center gap-3 rounded-[12px] border border-line p-2.5 max-[420px]:grid-cols-[80px_1fr]"
                >
                  {p ? (
                    <Pic
                      product={p}
                      index={imgIndex}
                      className="!aspect-square !w-full !rounded-[9px] !p-1"
                    >
                      {custom && (
                        <JerseyBackPrint
                          imageUrl={imgUrl}
                          name={nm}
                          number={num}
                          kit={kit(p)}
                          isLightShirt={p.lt || !imgUrl}
                        />
                      )}
                    </Pic>
                  ) : (
                    <div className="grid aspect-square place-items-center rounded-[9px] bg-card text-[11px] text-mut">
                      #{c.id}
                    </div>
                  )}
                  <div className="min-w-0">
                    <b className="block break-words text-[15px] font-semibold text-ink">
                      {p ? p.n : `Jersey #${c.id}`}
                    </b>
                    <p className="mt-0.5 text-[13px] font-medium text-mut">
                      Size {c.size} · Qty {c.qty}
                    </p>
                    {custom ? (
                      <div className="mt-2 inline-flex flex-wrap items-center gap-1.5 rounded-[8px] bg-[#fff3f3] px-2.5 py-1 text-[12px]">
                        <span className="font-bold uppercase tracking-[0.05em] text-accent">
                          Print:
                        </span>
                        <b className="font-semibold text-ink">
                          {[nm && nm.toUpperCase(), num && `#${num}`].filter(Boolean).join(' ') ||
                            c.x}
                        </b>
                      </div>
                    ) : (
                      <span className="mt-1.5 inline-block text-[12px] text-mut">No custom print</span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rounded-[10px] bg-bg p-3 text-[13px] text-mut">
            This older order does not have saved jersey item previews.
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={handleDownload}
        className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 border-ink bg-ink text-[14px] font-semibold text-white hover:border-accent hover:bg-accent"
      >
        <Icon name="dn" size={17} /> Download supplier delivery card
      </button>
    </div>
  );
}

export function SupplierDeliveryCardModal({
  order,
  products,
  onClose,
  onToast,
}: {
  order: Order;
  products: Product[];
  onClose: () => void;
  onToast: (msg: string) => void;
}) {
  return (
    <Modal onClose={onClose}>
      <div
        className="anim-rise relative max-h-[92vh] w-[min(520px,100%)] overflow-auto rounded-[20px] bg-bg p-5 max-[700px]:w-full max-[700px]:rounded-[20px_20px_0_0]"
        role="dialog"
        aria-modal="true"
        aria-label={`Supplier dispatch card ${order.no}`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="z-ib absolute right-3 top-3 grid min-h-[38px] w-[38px] place-items-center rounded-full p-0 hover:bg-ink hover:text-white"
        >
          <Icon name="x" size={16} />
        </button>
        <h2 className="mb-1 pr-10 text-[20px] font-semibold text-ink">Dispatch details</h2>
        <p className="mb-4 text-[13px] text-mut">
          Limited supplier view: jersey photo, customization print, size, quantity &amp; destination
          only.
        </p>
        <SupplierDeliveryCardContent order={order} products={products} onToast={onToast} />
      </div>
    </Modal>
  );
}
