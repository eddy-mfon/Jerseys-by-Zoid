import { useEffect, useMemo, useState } from 'react';
import { Icon, ZoidLogoMark } from './Icons';
import {
  JerseyBackPrint,
  JerseySilhouetteSvg,
  SILHOUETTE_BOUNDS,
} from './JerseyBackPrint';
import { Modal } from './Modal';
import { Pic } from './Pic';
import {
  generateCardBackImg,
  generateDoubleSidedCardImg,
  generateSupplierCardImg,
} from '../lib/cardImg';
import { ago, imgSrc } from '../lib/format';
import { kit } from '../lib/kits';
import {
  buildSupplierWhatsAppText,
  buildWhatsAppUrl,
  canShareFiles,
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
  eager = false,
  forceBack = false,
  children,
}: {
  line: CartLine;
  product?: Product;
  className?: string;
  eager?: boolean;
  forceBack?: boolean;
  children?: React.ReactNode;
}) {
  const [nm, num] = nn(line);
  const custom = Boolean(line.x);
  const backUrl = product ? imgSrc(product, 1) : '';
  const frontUrl = product ? imgSrc(product, 0) : '';
  const imgIndex = custom && backUrl ? 1 : 0;
  const siteUrl = custom && backUrl ? backUrl : forceBack && custom ? '' : frontUrl;
  const canOverlayBackPrint = custom && (Boolean(line.customImg) || Boolean(backUrl));
  const hasUpload = Boolean(line.customImg);
  const useSilhouette = !hasUpload && (!siteUrl || (forceBack && !backUrl)) && custom;
  const printKit = product ? kit(product) : { c: '#ffffff', f: 'Oswald', l: 'club style' };

  if (hasUpload) {
    return (
      <div
        className={`relative grid min-h-0 min-w-0 place-items-center overflow-hidden rounded-[10px] bg-card p-1 ${className}`}
      >
        <img
          src={line.customImg}
          alt={product?.n || line.name || `Jersey #${line.id}`}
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
        className={`relative grid min-h-0 min-w-0 place-items-center overflow-hidden rounded-[10px] bg-card p-1 ${className}`}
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
      <Pic product={product} index={imgIndex} eager={eager} className={`min-h-0 min-w-0 ${className}`}>
        {canOverlayBackPrint && (
          <JerseyBackPrint
            imageUrl={backUrl}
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
      className={`relative grid min-h-0 min-w-0 place-items-center overflow-hidden rounded-[10px] bg-card px-2 text-center text-[11px] font-medium text-mut ${className}`}
    >
      <span className="line-clamp-3">{line.name || `#${line.id}`}</span>
      {children}
    </div>
  );
}

/** Renders a catalog-style image or 2x2 collage for an order's jerseys (back print shown when customized). */
export function OrderJerseyCollage({
  items,
  products,
  className = '',
  eager = false,
}: {
  items: CartLine[];
  products: Product[];
  className?: string;
  eager?: boolean;
}) {
  const safeItems = items.slice(0, 4);
  const extra = items.length - 4;
  const k = safeItems.length;

  if (!k) {
    return (
      <div
        className={`grid aspect-[1/1.05] w-full place-items-center rounded-[10px] bg-card p-3 text-center text-[12px] text-mut ${className}`}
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
    <div
      className={`grid aspect-[1/1.05] w-full gap-1.5 overflow-hidden rounded-[10px] ${gridCls} ${className}`}
    >
      {safeItems.map((c, i) => {
        const p =
          products.find((x) => x.id === c.id) ||
          (c.name
            ? products.find((x) => x.n.toLowerCase() === c.name!.toLowerCase())
            : undefined);
        return (
          <CartLineJerseyPreview
            key={`${c.id}-${c.size}-${i}`}
            line={c}
            product={p}
            eager={eager}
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
  const customItems = items.filter((c) => Boolean(c.x));
  const plainItems = items.filter((c) => !c.x);
  const isPreOrder = Boolean(order.pre) || items.some((c) => Boolean(c.pre));
  const [cardSide, setCardSide] = useState<'front' | 'back'>('front');
  const [pngUrl, setPngUrl] = useState('');
  const [backPngUrl, setBackPngUrl] = useState('');
  const [combinedPngUrl, setCombinedPngUrl] = useState('');

  const supplierText = useMemo(
    () => buildSupplierWhatsAppText(order, products),
    [order, products]
  );

  useEffect(() => {
    let active = true;
    Promise.all([
      generateSupplierCardImg(order.no, items, order.destination || '', products, order.mode),
      generateCardBackImg(order.no, items, order.destination || '', products, order.mode),
    ])
      .then(async ([frontUrl, backUrl]) => {
        if (!active) return;
        setPngUrl(frontUrl);
        setBackPngUrl(backUrl);
        try {
          const combined = await generateDoubleSidedCardImg(frontUrl, backUrl);
          if (active) setCombinedPngUrl(combined);
        } catch {
          // ignore merge error; individual PNGs are still ready
        }
      })
      .catch(() => {
        // ignore canvas error
      });
    return () => {
      active = false;
    };
  }, [order.no, items, order.destination, order.mode, products]);

  const ensureCards = async () => {
    const front =
      pngUrl ||
      (await generateSupplierCardImg(
        order.no,
        items,
        order.destination || '',
        products,
        order.mode
      ));
    if (!pngUrl) setPngUrl(front);
    const back =
      backPngUrl ||
      (await generateCardBackImg(order.no, items, order.destination || '', products, order.mode));
    if (!backPngUrl) setBackPngUrl(back);
    const combined = combinedPngUrl || (await generateDoubleSidedCardImg(front, back));
    if (!combinedPngUrl) setCombinedPngUrl(combined);
    return { front, back, combined };
  };

  const handleDownloadCombined = async () => {
    try {
      const { combined } = await ensureCards();
      downloadPngDataUrl(combined, `zoid-supplier-card-${order.no}.png`);
    } catch {
      onToast('Could not create supplier delivery card image.');
    }
  };

  const handleDownloadFront = async () => {
    try {
      const { front } = await ensureCards();
      downloadPngDataUrl(front, `zoid-supplier-front-${order.no}.png`);
    } catch {
      onToast('Could not create front card image.');
    }
  };

  const handleDownloadBack = async () => {
    try {
      const { back } = await ensureCards();
      downloadPngDataUrl(back, `zoid-supplier-back-custom-${order.no}.png`);
    } catch {
      onToast('Could not create customization card image.');
    }
  };

  const handleShareCards = async () => {
    try {
      const { front, back } = await ensureCards();
      const files = [
        dataUrlToPngFile(front, `zoid-supplier-delivery-${order.no}.png`),
        dataUrlToPngFile(back, `zoid-supplier-customization-${order.no}.png`),
      ].filter((f): f is File => Boolean(f));
      if (canShareFiles(files)) {
        await navigator.share({
          files,
          title: `zoid dispatch ${order.no}`,
          text: supplierText,
        });
        onToast('Shared delivery card, customization back, and details.');
      } else {
        downloadPngDataUrl(await ensureCards().then((c) => c.combined), `zoid-supplier-card-${order.no}.png`);
        onToast('Card image downloaded — attach it in your WhatsApp chat with the supplier.');
      }
    } catch (err) {
      if ((err as { name?: string })?.name !== 'AbortError') {
        onToast('Could not open share sheet. Download the card image to attach it manually.');
      }
    }
  };

  const handleSendToSupplier = (supplier: 'lagos' | 'ph') => {
    adminDispatch?.onMarkSent?.(supplier);
    onToast(
      `Opened ${supplier === 'lagos' ? 'Lagos' : 'Port Harcourt'} WhatsApp chat. Attach the downloaded front + back dispatch card if needed.`
    );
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
      {/* Front / Back (Customization) card switcher */}
      <div className="flex justify-center">
        <div className="inline-flex rounded-full border border-line bg-white p-1">
          <button
            type="button"
            onClick={() => setCardSide('front')}
            className={`min-h-[34px] rounded-full border-0 px-3.5 py-1 text-[12.5px] font-medium ${
              cardSide === 'front'
                ? 'z-on'
                : 'bg-transparent text-mut hover:bg-pill hover:shadow-none'
            }`}
          >
            Front · Delivery
          </button>
          <button
            type="button"
            onClick={() => setCardSide('back')}
            className={`min-h-[34px] rounded-full border-0 px-3.5 py-1 text-[12.5px] font-medium ${
              cardSide === 'back'
                ? 'z-on'
                : 'bg-transparent text-mut hover:bg-pill hover:shadow-none'
            }`}
          >
            Back · Customization
            {customItems.length > 0 && (
              <i
                className={`ml-1.5 inline-grid h-[17px] min-w-[17px] place-items-center rounded-full px-1 text-[10px] not-italic ${
                  cardSide === 'back' ? 'bg-white text-ink' : 'bg-accent text-white'
                }`}
              >
                {customItems.length}
              </i>
            )}
          </button>
        </div>
      </div>

      {cardSide === 'front' ? (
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
                          {p ? p.n : c.name || `Jersey #${c.id}`}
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
      ) : (
        /* REVERSE SIDE (BACK): Customization sampling & details — ZERO prices or customer phone/email */
        <div className="rounded-[16px] border border-line bg-white p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-line pb-3">
            <ZoidLogoMark className="h-[30px] w-auto text-ink" />
            <div className="text-right">
              <span className="block text-[10px] font-bold uppercase tracking-[0.08em] text-mut">
                Back · Customization
              </span>
              <b className="text-[15px] font-bold text-accent">Order {order.no}</b>
            </div>
          </div>

          <div className="mb-3 rounded-[12px] bg-bg px-3.5 py-2.5">
            <span className="block text-[10.5px] font-semibold uppercase tracking-[0.06em] text-mut">
              Deliver to
            </span>
            <b className="block break-words text-[13.5px] font-semibold text-ink">
              {order.destination || 'Confirm location on WhatsApp'}
              {order.mode ? ` · ${order.mode}` : ''}
            </b>
          </div>

          {customItems.length ? (
            <ul className="grid list-none gap-3 p-0">
              {customItems.map((c, idx) => {
                const p = products.find((x) => x.id === c.id);
                const [nm, num] = nn(c);
                const printKit = p ? kit(p) : { c: '#ffffff', f: 'Oswald', l: 'club style' };
                return (
                  <li
                    key={`back-${c.id}-${c.size}-${idx}`}
                    className="grid grid-cols-[128px_1fr] items-center gap-3 rounded-[12px] border border-line p-3 max-[420px]:grid-cols-1"
                  >
                    <CartLineJerseyPreview
                      line={c}
                      product={p}
                      forceBack
                      className="!aspect-square !w-full !rounded-[10px] !p-1"
                    />
                    <div className="min-w-0">
                      <b className="block break-words text-[15px] font-semibold text-ink">
                        {p ? p.n : c.name || `Jersey #${c.id}`}
                      </b>
                      <p className="mt-0.5 text-[12.5px] font-medium text-mut">
                        Size {c.size} · Qty {c.qty}
                      </p>
                      <div className="mt-2 rounded-[10px] bg-[#fff3f3] px-3 py-2">
                        <span className="block text-[10px] font-bold uppercase tracking-[0.06em] text-accent">
                          Custom print sampling
                        </span>
                        <b className="block break-words text-[16px] font-bold text-ink">
                          {[nm && nm.toUpperCase(), num && `#${num}`].filter(Boolean).join(' ') ||
                            c.x}
                        </b>
                        <span className="block text-[11.5px] text-mut">
                          Style: {printKit.l} · {printKit.f}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="rounded-[12px] bg-bg px-4 py-6 text-center text-[13.5px] text-mut">
              No custom print requested for this order.
            </div>
          )}

          {plainItems.length > 0 && (
            <div className="mt-3 border-t border-dashed border-line pt-2.5 text-[12px] text-mut">
              <b className="block text-[10.5px] uppercase tracking-[0.05em]">No custom print on:</b>
              {plainItems.map((c, idx) => {
                const p = products.find((x) => x.id === c.id);
                return (
                  <span key={`plain-${c.id}-${idx}`} className="block text-ink">
                    • {p ? p.n : c.name || `Jersey #${c.id}`} — Size {c.size}, Qty {c.qty}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Admin-only WhatsApp dispatch panel for Lagos & Port Harcourt suppliers */}
      {adminDispatch && (
        <div className="rounded-[16px] border border-line bg-white p-4">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="m-0 text-[15px] font-semibold text-ink">
                Send to suppliers on WhatsApp
              </h3>
              <p className="mt-0.5 text-[12px] text-mut">
                Sends this price-free delivery card, customization back, &amp; written details
                (jersey, size, qty, print &amp; destination — no price or billing info).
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
              const directHref = buildWhatsAppUrl(phone, supplierText);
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
                  <a
                    href={directHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => handleSendToSupplier(key)}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-[10px] border border-[#1f7a3a] bg-[#1f7a3a] px-3 text-[13px] font-semibold text-white no-underline hover:border-[#18612e] hover:bg-[#18612e]"
                  >
                    <Icon name="wa" size={16} />
                    {sentAt ? 'Resend on WhatsApp' : 'Send on WhatsApp'}
                  </a>
                  {sentAt && (
                    <span className="mt-1 text-center text-[10.5px] text-[#1f5a2c]">
                      Last sent {ago(sentAt)}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2 max-[480px]:grid-cols-1">
            <button
              type="button"
              onClick={handleShareCards}
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[10px] border-ink bg-white text-[12.5px] font-semibold text-ink"
            >
              <Icon name="wa" size={15} /> Share card + text
            </button>
            <button
              type="button"
              onClick={handleCopyText}
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[10px] bg-bg text-[12.5px] font-medium text-ink"
            >
              Copy message (no prices)
            </button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <button
          type="button"
          onClick={handleDownloadCombined}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 border-ink bg-ink text-[14px] font-semibold text-white hover:border-accent hover:bg-accent"
        >
          <Icon name="dn" size={17} /> Download dispatch card (front + back)
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleDownloadFront}
            className="min-h-[38px] rounded-[10px] bg-white text-[12px] font-medium text-ink"
          >
            Front only (delivery)
          </button>
          <button
            type="button"
            onClick={handleDownloadBack}
            className="min-h-[38px] rounded-[10px] bg-white text-[12px] font-medium text-ink"
          >
            Back only (customization)
          </button>
        </div>
      </div>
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
