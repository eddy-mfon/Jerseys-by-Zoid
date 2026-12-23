import { useEffect, useMemo, useState } from 'react';
import { Icon, ZoidLogoMark } from './Icons';
import {
  JerseyBackPrint,
  JerseySilhouetteSvg,
  SILHOUETTE_BOUNDS,
} from './JerseyBackPrint';
import { Modal } from './Modal';
import { Pic } from './Pic';
import { generateSupplierCardImg } from '../lib/cardImg';
import { ago, imgSrc } from '../lib/format';
import { kit } from '../lib/kits';
import {
  buildSupplierWhatsAppText,
  cleanWaPhone,
  dataUrlToPngFile,
  downloadPngDataUrl,
} from '../lib/order';
import { nn } from '../lib/pricing';
import type { CartLine, Order, Product } from '../types';

export interface AdminSupplierDispatchProps {
  lagosPhone?: string;
  phPhone?: string;
  sentToLagosAt?: number;
  sentToPhAt?: number;
  onMarkSent?: (supplier: 'lagos' | 'ph') => void;
  onGoSettings?: () => void;
}

/** Renders a clean jersey preview slot (uploaded photo, dark custom silhouette, or catalog Pic). */
export function CartLineJerseyPreview({
  line,
  product,
  className = '',
  children,
}: {
  line: CartLine;
  product?: Product;
  className?: string;
  children?: React.ReactNode;
}) {
  const [nm, num] = nn(line);
  const custom = Boolean(line.x);
  const imgIndex = custom ? 1 : 0;
  const siteUrl = product ? imgSrc(product, imgIndex) : '';
  const hasUpload = Boolean(line.customImg);
  const useSilhouette = !hasUpload && !siteUrl && custom;
  const printKit = product ? kit(product) : { c: '#ffffff', f: 'Oswald', l: 'club style' };

  if (hasUpload) {
    return (
      <div
        className={`relative grid place-items-center overflow-hidden rounded-[10px] bg-card p-1 ${className}`}
      >
        <img
          src={line.customImg}
          alt={product?.n || `Jersey #${line.id}`}
          className="h-full w-full object-contain"
        />
        {custom && (
          <JerseyBackPrint
            imageUrl={line.customImg}
            name={nm}
            number={num}
            kit={printKit}
            isLightShirt={Boolean(product?.lt)}
          />
        )}
        {children}
      </div>
    );
  }

  if (useSilhouette) {
    return (
      <div
        className={`relative grid place-items-center overflow-hidden rounded-[10px] bg-card p-1 ${className}`}
      >
        <JerseySilhouetteSvg />
        <JerseyBackPrint
          name={nm}
          number={num}
          kit={printKit}
          isLightShirt={false}
          bounds={SILHOUETTE_BOUNDS}
        />
        {children}
      </div>
    );
  }

  if (product) {
    return (
      <Pic product={product} index={imgIndex} className={className}>
        {custom && (
          <JerseyBackPrint
            imageUrl={siteUrl}
            name={nm}
            number={num}
            kit={printKit}
            isLightShirt={Boolean(product.lt)}
          />
        )}
        {children}
      </Pic>
    );
  }

  return (
    <div
      className={`relative grid place-items-center overflow-hidden rounded-[10px] bg-card text-[11px] text-mut ${className}`}
    >
      #{line.id}
      {children}
    </div>
  );
}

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
        return (
          <CartLineJerseyPreview
            key={`${c.id}-${c.size}-${i}`}
            line={c}
            product={p}
            className={`!aspect-auto !h-full !w-full !rounded-[8px] !p-1 ${
              k === 3 && i === 0 ? 'row-span-2' : ''
            }`}
          >
            <span className="absolute bottom-1.5 left-1.5 z-[2] rounded-full bg-ink/90 px-2 py-[1px] text-[10px] font-semibold text-white">
              {c.size} × {c.qty}
            </span>
            {i === 3 && extra > 0 && (
              <span className="absolute inset-0 z-[3] grid place-items-center bg-[#1c211ecc] text-[20px] font-bold text-white">
                +{extra}
              </span>
            )}
          </CartLineJerseyPreview>
        );
      })}
    </div>
  );
}

/**
 * Limited-detail Supplier Delivery Card preview, PNG download, and (for admin only)
 * WhatsApp dispatch to Lagos & Port Harcourt suppliers.
 * Strictly shows ONLY: jersey photo(s) with customization preview, jersey name,
 * size/qty, customization name & number, and destination location.
 * NEVER includes prices, billing, naira symbols, totals, or customer contact details.
 */
export function SupplierDeliveryCardContent({
  order,
  products,
  onToast,
  adminDispatch,
}: {
  order: Order;
  products: Product[];
  onToast: (msg: string) => void;
  adminDispatch?: AdminSupplierDispatchProps;
}) {
  const items = order.items || [];
  const isPreOrder = Boolean(order.pre) || items.some((c) => Boolean(c.pre));
  const [pngUrl, setPngUrl] = useState('');
  const [pngFile, setPngFile] = useState<File | null>(null);

  const supplierText = useMemo(
    () => buildSupplierWhatsAppText(order, products),
    [order, products]
  );

  useEffect(() => {
    let active = true;
    generateSupplierCardImg(order.no, items, order.destination || '', products, order.mode)
      .then((url) => {
        if (!active) return;
        setPngUrl(url);
        setPngFile(dataUrlToPngFile(url, `zoid-supplier-card-${order.no}.png`));
      })
      .catch(() => {
        // ignore canvas error
      });
    return () => {
      active = false;
    };
  }, [order.no, items, order.destination, order.mode, products]);

  const ensureCard = async () => {
    if (pngUrl) return { url: pngUrl, file: pngFile || dataUrlToPngFile(pngUrl, `zoid-supplier-card-${order.no}.png`) };
    const url = await generateSupplierCardImg(
      order.no,
      items,
      order.destination || '',
      products,
      order.mode
    );
    const file = dataUrlToPngFile(url, `zoid-supplier-card-${order.no}.png`);
    setPngUrl(url);
    setPngFile(file);
    return { url, file };
  };

  const handleDownload = async () => {
    try {
      const { url } = await ensureCard();
      downloadPngDataUrl(url, `zoid-supplier-card-${order.no}.png`);
    } catch {
      onToast('Could not create supplier delivery card image.');
    }
  };

  const navWithShare = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
  };
  const canShareFile = Boolean(
    pngFile &&
      typeof navWithShare.canShare === 'function' &&
      navWithShare.canShare({ files: [pngFile] })
  );

  const handleSendToSupplier = (supplier: 'lagos' | 'ph', rawPhone?: string) => {
    const label = supplier === 'lagos' ? 'Lagos supplier' : 'Port Harcourt supplier';
    const cleanPhone = cleanWaPhone(rawPhone);
    const waUrl = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(supplierText)}`
      : `https://wa.me/?text=${encodeURIComponent(supplierText)}`;

    const fallbackOpen = () => {
      window.open(waUrl, '_blank', 'noopener');
      if (pngUrl) {
        downloadPngDataUrl(pngUrl, `zoid-supplier-card-${order.no}.png`);
      }
      onToast(
        cleanPhone
          ? `Opened ${label} chat and saved card PNG — attach the card image in WhatsApp.`
          : `Opened WhatsApp and saved card PNG — pick your ${label} and attach the card.`
      );
      adminDispatch?.onMarkSent?.(supplier);
    };

    if (pngFile && canShareFile) {
      navigator
        .share({
          files: [pngFile],
          text: supplierText,
        })
        .then(() => {
          adminDispatch?.onMarkSent?.(supplier);
          onToast(`Supplier dispatch card ready for ${label}.`);
        })
        .catch((e: unknown) => {
          const err = e as { name?: string };
          if (!err || err.name !== 'AbortError') fallbackOpen();
        });
      return;
    }

    fallbackOpen();
  };

  const handleCopyText = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(supplierText)
        .then(() => onToast('Supplier message copied (no prices included).'))
        .catch(() => onToast('Could not copy message.'));
    } else {
      onToast('Clipboard unavailable.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-[16px] border border-line bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-line pb-3">
          <ZoidLogoMark className="h-[30px] w-auto text-ink" />
          <div className="text-right">
            <div className="flex items-center justify-end gap-1.5">
              {isPreOrder && (
                <span className="rounded-full bg-accent px-2 py-[1px] text-[9.5px] font-bold uppercase tracking-[0.06em] text-white">
                  Pre-order
                </span>
              )}
              <span className="block text-[10px] font-bold uppercase tracking-[0.08em] text-mut">
                Supplier Dispatch Card
              </span>
            </div>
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

        {/* Jersey list with limited details — ZERO prices or billing */}
        {items.length ? (
          <ul className="grid list-none gap-3 p-0">
            {items.map((c, idx) => {
              const p = products.find((x) => x.id === c.id);
              const [nm, num] = nn(c);
              const custom = Boolean(c.x);
              return (
                <li
                  key={`${c.id}-${c.size}-${idx}`}
                  className="grid grid-cols-[96px_1fr] items-center gap-3 rounded-[12px] border border-line p-2.5 max-[420px]:grid-cols-[80px_1fr]"
                >
                  <CartLineJerseyPreview
                    line={c}
                    product={p}
                    className="!aspect-square !w-full !rounded-[9px] !p-1"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <b className="block break-words text-[15px] font-semibold text-ink">
                        {p ? p.n : `Jersey #${c.id}`}
                      </b>
                      {Boolean(c.pre) && (
                        <span className="rounded-full bg-accent px-2 py-[1px] text-[9.5px] font-bold uppercase tracking-[0.05em] text-white">
                          Pre-order
                        </span>
                      )}
                    </div>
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
                      <span className="mt-1.5 inline-block text-[12px] text-mut">
                        No custom print
                      </span>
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

      {/* Admin-only WhatsApp dispatch panel for Lagos & Port Harcourt suppliers */}
      {adminDispatch && (
        <div className="rounded-[16px] border border-line bg-white p-4">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="m-0 text-[15px] font-semibold text-ink">
                Send to suppliers on WhatsApp
              </h3>
              <p className="mt-0.5 text-[12px] text-mut">
                Sends this price-free card &amp; text only (jersey, size, qty &amp; delivery
                location — no price or billing info).
              </p>
            </div>
            {(!cleanWaPhone(adminDispatch.lagosPhone) ||
              !cleanWaPhone(adminDispatch.phPhone)) &&
              adminDispatch.onGoSettings && (
                <button
                  type="button"
                  onClick={adminDispatch.onGoSettings}
                  className="min-h-[32px] rounded-full border-line bg-bg px-3 py-1 text-[11.5px] font-semibold text-accent hover:border-accent"
                >
                  Add supplier numbers
                </button>
              )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 max-[480px]:grid-cols-1">
            {(
              [
                ['lagos', 'Lagos Supplier', adminDispatch.lagosPhone, adminDispatch.sentToLagosAt],
                ['ph', 'Port Harcourt Supplier', adminDispatch.phPhone, adminDispatch.sentToPhAt],
              ] as const
            ).map(([key, title, phone, sentAt]) => {
              const clean = cleanWaPhone(phone);
              const directHref = clean
                ? `https://wa.me/${clean}?text=${encodeURIComponent(supplierText)}`
                : '';
              return (
                <div
                  key={key}
                  className={`flex flex-col rounded-[12px] border p-3 ${
                    sentAt ? 'border-[#b9d9bf] bg-[#f4faf5]' : 'border-line bg-bg/50'
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <b className="text-[13.5px] font-semibold text-ink">{title}</b>
                    {sentAt && (
                      <span className="rounded-full bg-[#1f5a2c] px-2 py-[1px] text-[10px] font-bold uppercase text-white">
                        Sent ✓
                      </span>
                    )}
                  </div>
                  <span className="mb-2.5 text-[11.5px] text-mut">
                    {clean ? `+${clean}` : 'Number not set in Settings'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSendToSupplier(key, phone)}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-[10px] border-[#1f7a3a] bg-[#1f7a3a] px-3 text-[13px] font-semibold text-white hover:border-[#18612e] hover:bg-[#18612e]"
                  >
                    <Icon name="wa" size={16} />
                    {sentAt ? 'Resend on WhatsApp' : 'Send card + text'}
                  </button>
                  {directHref && (
                    <a
                      href={directHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 text-center text-[11px] font-medium text-mut underline hover:text-ink"
                    >
                      Open chat directly (text only)
                    </a>
                  )}
                  {sentAt && (
                    <span className="mt-1 text-center text-[10.5px] text-[#1f5a2c]">
                      Last sent {ago(sentAt)}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleCopyText}
            className="mt-2.5 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[10px] bg-bg text-[12.5px] font-medium text-ink"
          >
            Copy supplier message (no prices)
          </button>
        </div>
      )}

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
