import { useEffect, useMemo, useRef, useState } from 'react';
import { EmptyState } from '../components/EmptyState';
import { Icon, ZoidLogoMark } from '../components/Icons';
import { Modal } from '../components/Modal';
import { CartLineJerseyPreview } from '../components/SupplierDeliveryCardModal';
import { STATES } from '../data/catalog';
import { DELIVERY_CONFIG } from '../data/deliveryConfig';
import { formatTerminalLabel } from '../data/terminals';
import {
  generateCardBackImg,
  generateCardImg,
  generateDoubleSidedCardImg,
} from '../lib/cardImg';
import {
  areasOf,
  calculateDeliveryFee,
  destOf,
  guoTerminalsFor,
  modeName,
  stZ,
  zCity,
} from '../lib/delivery';
import { money, sizes } from '../lib/format';
import { kit } from '../lib/kits';
import {
  buildCustomizationSummaryLines,
  buildWhatsAppUrl,
  canShareFiles,
  cleanWaPhone,
  dataUrlToPngFile,
  downloadPngDataUrl,
  generateOrderNumber,
} from '../lib/order';
import {
  calculateOrderTotals,
  cfee,
  linePrice,
  lineProductTotal,
  lineText,
  nn,
  unitPriceForLine,
} from '../lib/pricing';
import type {
  CartLine,
  CheckoutDraft,
  DeliveryMode,
  Product,
  Settings,
  StorefrontSection,
} from '../types';

export interface PlacedOrder {
  no: string;
  snap: CartLine[];
  d: CheckoutDraft;
  productTotal: number;
  customTotal: number;
  fee: number;
  total: number;
  distKm?: number | null;
  text: string;
}

interface CartPageProps {
  cart: CartLine[];
  products: Product[];
  settings: Settings;
  sections?: StorefrontSection[];
  draft: CheckoutDraft;
  onDraftChange: (next: CheckoutDraft) => void;
  onUpdateQty: (idx: number, delta: number) => void;
  onRemove: (idx: number) => void;
  onPlaceOrder: (order: PlacedOrder) => void;
  onBrowse: () => void;
  onToast: (message: string) => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function DeliveryCardView({
  order,
  products,
  settings,
  sections,
  onToast,
}: {
  order: PlacedOrder;
  products: Product[];
  settings: Settings;
  sections?: StorefrontSection[];
  onToast: (msg: string) => void;
}) {
  const { no, snap, d, productTotal, customTotal, fee, total, text } = order;
  const num = cleanWaPhone(settings.phone);
  const isPreOrder = snap.some((c) => Boolean(c.pre));
  const customItems = snap.filter((c) => Boolean(c.x));
  const plainItems = snap.filter((c) => !c.x);
  const waMessage = `Hi zoid, I'd like to place this ${isPreOrder ? 'pre-order' : 'order'}:\n\n${text}`;
  // Direct wa.me link (never navigator.share alone) so phones, tablets & desktops open WhatsApp or WhatsApp Web directly.
  const waUrl = buildWhatsAppUrl(settings.phone, waMessage);
  const [cardSide, setCardSide] = useState<'front' | 'back'>('front');
  const [cardUrl, setCardUrl] = useState('');
  const [cardBackUrl, setCardBackUrl] = useState('');
  const [combinedCardUrl, setCombinedCardUrl] = useState('');
  const [showModal, setShowModal] = useState(false);

  const getP = (c: CartLine) => products.find((p) => p.id === c.id)!;

  useEffect(() => {
    let active = true;
    const destination = destOf(d);
    const modeLabel = modeName(d);
    Promise.all([
      generateCardImg(no, snap, d, fee, total, products, settings, sections),
      generateCardBackImg(no, snap, destination, products, modeLabel),
    ])
      .then(async ([front, back]) => {
        if (!active) return;
        setCardUrl(front);
        setCardBackUrl(back);
        try {
          const combined = await generateDoubleSidedCardImg(front, back);
          if (active) setCombinedCardUrl(combined);
        } catch {
          // ignore merge error; front & back PNGs are still ready
        }
      })
      .catch(() => {
        // ignore canvas error
      });
    return () => {
      active = false;
    };
  }, [no, snap, d, fee, total, products, settings, sections]);

  const downloadDataUrl = (u: string, filename = `zoid-delivery-card-${no}.png`) => {
    downloadPngDataUrl(u, filename);
  };

  const ensureCards = async () => {
    const front =
      cardUrl || (await generateCardImg(no, snap, d, fee, total, products, settings, sections));
    if (!cardUrl) setCardUrl(front);
    const back =
      cardBackUrl || (await generateCardBackImg(no, snap, destOf(d), products, modeName(d)));
    if (!cardBackUrl) setCardBackUrl(back);
    const combined = combinedCardUrl || (await generateDoubleSidedCardImg(front, back));
    if (!combinedCardUrl) setCombinedCardUrl(combined);
    return { front, back, combined };
  };

  const handleDownload = async () => {
    try {
      const { front, combined } = await ensureCards();
      downloadDataUrl(
        customItems.length ? combined : front,
        `zoid-delivery-card-${no}.png`
      );
    } catch {
      onToast('Could not create the card image.');
    }
  };

  const handleDownloadFront = async () => {
    try {
      const { front } = await ensureCards();
      downloadDataUrl(front, `zoid-delivery-card-front-${no}.png`);
    } catch {
      onToast('Could not create the front card image.');
    }
  };

  const handleDownloadBack = async () => {
    try {
      const { back } = await ensureCards();
      downloadDataUrl(back, `zoid-customization-back-${no}.png`);
    } catch {
      onToast('Could not create the customization card image.');
    }
  };

  const handleShareCard = async () => {
    try {
      const { front, back, combined } = await ensureCards();
      const files = [
        dataUrlToPngFile(front, `zoid-delivery-card-${no}.png`),
        ...(customItems.length
          ? [dataUrlToPngFile(back, `zoid-customization-back-${no}.png`)]
          : []),
      ].filter((f): f is File => Boolean(f));
      if (canShareFiles(files)) {
        await navigator.share({
          files,
          title: `zoid order ${no}`,
          text: waMessage,
        });
        onToast('Shared your delivery card, customization details, and order message.');
      } else {
        downloadDataUrl(customItems.length ? combined : front);
        onToast('Delivery card downloaded — attach it in your WhatsApp chat with us.');
      }
    } catch (err) {
      if ((err as { name?: string })?.name !== 'AbortError') {
        onToast('Could not open share sheet. Use Continue to WhatsApp and attach the card PNG.');
      }
    }
  };

  const k = Math.min(snap.length, 4);
  const extra = snap.length - 4;
  const gridCls =
    k === 1
      ? 'grid-cols-1 grid-rows-1'
      : k === 2
        ? 'grid-cols-2 grid-rows-1'
        : 'grid-cols-2 grid-rows-2';

  return (
    <div className="mx-auto max-w-[900px] text-center">
      <h1 className="mb-[6px] text-[clamp(28px,4vw,38px)] font-medium leading-[1.15] tracking-[-0.02em]">
        Your order is ready
      </h1>
      <p className="mx-auto max-w-[30em] text-mut">
        Check both sides of your delivery card below, then send your order to us on WhatsApp.
      </p>
      <hr className="my-[26px] border-0 border-t-2 border-dashed border-[#9f9a8c]" />

      {/* Front / Back (Customization) card switcher */}
      <div className="mb-4 flex justify-center">
        <div className="inline-flex rounded-full border border-line bg-white p-1">
          <button
            type="button"
            onClick={() => setCardSide('front')}
            className={`min-h-[38px] rounded-full border-0 px-4 py-1 text-[13px] font-medium ${
              cardSide === 'front'
                ? 'z-on'
                : 'bg-transparent text-mut hover:bg-pill hover:shadow-none'
            }`}
          >
            Front · Delivery card
          </button>
          <button
            type="button"
            onClick={() => setCardSide('back')}
            className={`min-h-[38px] rounded-full border-0 px-4 py-1 text-[13px] font-medium ${
              cardSide === 'back'
                ? 'z-on'
                : 'bg-transparent text-mut hover:bg-pill hover:shadow-none'
            }`}
          >
            Back · Customization
            {customItems.length > 0 && (
              <i
                className={`ml-1.5 inline-grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[10.5px] not-italic ${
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
        /* Delivery card (Front): LOGO ONLY (never paired with "zoid" text) */
        <article className="mx-auto grid max-w-[860px] grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-7 rounded-[20px] border border-line bg-white p-5 text-left max-[700px]:grid-cols-1 max-[700px]:gap-5 max-[420px]:p-4">
        <div
          className={`grid aspect-square gap-2 self-start max-[700px]:aspect-auto max-[700px]:h-[min(80vw,340px)] ${gridCls}`}
        >
          {snap.slice(0, 4).map((c, i) => {
            const p = getP(c);
            return (
              <CartLineJerseyPreview
                key={`${c.id}-${c.size}-${i}`}
                line={c}
                product={p}
                className={`!aspect-auto !h-full !rounded-[10px] border border-line !p-[6px] ${
                  k === 3 && i === 0 ? 'row-span-2' : ''
                }`}
              >
                <span className="absolute bottom-2 left-2 z-[2] rounded-full bg-ink px-[9px] py-[1px] text-[11px] text-white">
                  {c.size} × {c.qty}
                </span>
                {i === 3 && extra > 0 && (
                  <span className="absolute inset-0 z-[3] grid place-items-center bg-[#1c211ecc] text-[24px] font-semibold text-white">
                    +{extra}
                  </span>
                )}
              </CartLineJerseyPreview>
            );
          })}
        </div>

        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <ZoidLogoMark className="h-[34px] w-auto flex-none text-ink" />
            <span className="inline-block rounded-full bg-pill px-3 py-1 text-[12px] font-semibold">
              Order {no}
            </span>
          </div>

          <h2 className="mb-[14px] mt-[6px] break-words text-[24px] font-medium tracking-[-0.02em]">
            {d.n}
          </h2>
          <dl className="mb-[14px] grid gap-[10px]">
            <div className="min-w-0">
              <dt className="text-[12px] text-mut">Phone</dt>
              <dd className="m-0 break-words">{d.ph}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[12px] text-mut">
                {d.m === 'pick' ? 'Pickup at' : 'Deliver to'}
              </dt>
              <dd className="m-0 break-words">{destOf(d)}</dd>
            </div>
          </dl>

          <ul className="mb-2 grid list-none gap-3 border-y-2 border-dashed border-line px-0 py-3">
            {snap.map((c, i) => {
              const p = getP(c);
              const unitAmt = unitPriceForLine(c, products, sections);
              const prodAmt = lineProductTotal(c, products, sections);
              const custEach = cfee(c, settings);
              const custAmt = c.qty * custEach;
              return (
                <li key={i} className="min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <span className="min-w-0 break-words font-medium">
                      {c.qty} × {p.n}
                      {Boolean(c.pre) && (
                        <span className="ml-2 inline-block rounded-full bg-accent px-2 py-[1px] align-middle text-[10px] font-bold uppercase tracking-[0.04em] text-white">
                          Pre-order
                        </span>
                      )}
                      {c.sectionTitle && unitAmt !== p.price && (
                        <span className="ml-2 inline-block rounded-full bg-pill px-2 py-[1px] align-middle text-[10px] font-semibold text-accent">
                          {c.sectionTitle} offer
                        </span>
                      )}
                    </span>
                    <b className="whitespace-nowrap font-semibold text-ink">{money(prodAmt)}</b>
                  </div>
                  <small className="block break-words text-mut">
                    Size {c.size} · {money(unitAmt)} each
                  </small>
                  {c.x && (
                    <div className="mt-1 flex items-start justify-between gap-3 text-[13px]">
                      <span className="min-w-0 break-words text-accent">
                        Customisation: {c.x} ({money(custEach)} each)
                      </span>
                      <span className="whitespace-nowrap font-medium text-ink">
                        +{money(custAmt)}
                      </span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="flex justify-between gap-3 py-[5px] text-[15px] text-mut">
            <span>Product price</span>
            <b className="whitespace-nowrap font-semibold text-ink">{money(productTotal)}</b>
          </div>
          {customTotal > 0 && (
            <div className="flex justify-between gap-3 py-[5px] text-[15px] text-mut">
              <span>Customisation fee</span>
              <b className="whitespace-nowrap font-semibold text-ink">{money(customTotal)}</b>
            </div>
          )}
          <div className="flex justify-between gap-3 py-[5px] text-[15px] text-mut">
            <span>{modeName(d)}</span>
            <b className="whitespace-nowrap font-semibold text-ink">{money(fee)}</b>
          </div>
          <div className="mt-[10px] flex flex-wrap items-baseline justify-between gap-2 border-t-2 border-ink pb-[6px] pt-[18px] text-[20px] font-semibold text-ink">
            <span>Total</span>
            <b className="whitespace-nowrap text-[clamp(26px,4vw,38px)] font-extrabold text-accent">
              {money(total)}
            </b>
          </div>
        </div>
      </article>
      ) : (
        /* Reverse side (Back): Customization sampling & details */
        <article className="mx-auto max-w-[860px] rounded-[20px] border border-line bg-white p-5 text-left max-[420px]:p-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b-2 border-dashed border-line pb-3">
            <ZoidLogoMark className="h-[34px] w-auto flex-none text-ink" />
            <div className="text-right">
              <span className="block text-[10.5px] font-bold uppercase tracking-[0.08em] text-mut">
                Back · Customization
              </span>
              <span className="inline-block rounded-full bg-pill px-3 py-0.5 text-[12px] font-semibold">
                Order {no}
              </span>
            </div>
          </div>

          <div className="mb-4 rounded-[12px] bg-bg px-3.5 py-2.5">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.05em] text-mut">
              {d.m === 'pick' ? 'Pickup at' : 'Deliver to'}
            </span>
            <b className="block break-words text-[14px] font-semibold text-ink">
              {destOf(d)} · {modeName(d)}
            </b>
          </div>

          {customItems.length ? (
            <ul className="grid list-none gap-3 p-0">
              {customItems.map((c, i) => {
                const p = getP(c);
                const [nm, num] = nn(c);
                const printKit = p ? kit(p) : { c: '#ffffff', f: 'Oswald', l: 'club style' };
                return (
                  <li
                    key={`back-${c.id}-${c.size}-${i}`}
                    className="grid grid-cols-[150px_1fr] items-center gap-4 rounded-[14px] border border-line p-3 max-[520px]:grid-cols-1"
                  >
                    <CartLineJerseyPreview
                      line={c}
                      product={p}
                      forceBack
                      className="!aspect-square !w-full !rounded-[10px] border border-line !p-1.5"
                    />
                    <div className="min-w-0">
                      <b className="block break-words text-[17px] font-semibold text-ink">
                        {p ? p.n : c.name || `Jersey #${c.id}`}
                      </b>
                      <p className="mt-0.5 text-[13px] text-mut">
                        Size {c.size} · Qty {c.qty}
                        {Boolean(c.pre) ? ' · Pre-order' : ''}
                      </p>
                      <div className="mt-3 rounded-[10px] bg-[#fff3f3] px-3.5 py-2.5">
                        <span className="block text-[10.5px] font-bold uppercase tracking-[0.06em] text-accent">
                          Custom print sampling
                        </span>
                        <b className="block break-words text-[19px] font-bold text-ink">
                          {[nm && nm.toUpperCase(), num && `#${num}`].filter(Boolean).join(' ') ||
                            c.x}
                        </b>
                        <span className="block text-[12px] text-mut">
                          Style: {printKit.l} · {printKit.f}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="rounded-[12px] bg-bg px-4 py-8 text-center text-[14px] text-mut">
              No custom print requested for this order.
            </div>
          )}

          {plainItems.length > 0 && (
            <div className="mt-4 border-t border-dashed border-line pt-3 text-[13px] text-mut">
              <b className="mb-1 block text-[11px] uppercase tracking-[0.05em]">
                No custom print on:
              </b>
              {plainItems.map((c, i) => {
                const p = getP(c);
                return (
                  <span key={`plain-${c.id}-${i}`} className="block text-ink">
                    • {p ? p.n : c.name || `Jersey #${c.id}`} — Size {c.size}, Qty {c.qty}
                  </span>
                );
              })}
            </div>
          )}
        </article>
      )}

      <hr className="my-[26px] border-0 border-t-2 border-dashed border-[#9f9a8c]" />
      <div className="mt-0 flex flex-wrap items-center justify-center gap-[10px]">
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="wab no-underline"
        >
          <Icon name="wa" size={24} />
          <span>Continue to WhatsApp</span>
          <span className="arr">
            <Icon name="r" size={18} />
          </span>
        </a>
        <button
          type="button"
          onClick={handleShareCard}
          className="inline-flex min-h-[58px] items-center gap-[10px] rounded-[14px] border-ink bg-white px-[20px] font-semibold"
        >
          <Icon name="wa" size={18} /> Share card + text
        </button>
        <button
          type="button"
          onClick={handleDownload}
          className="inline-flex min-h-[58px] items-center gap-[10px] rounded-[14px] px-[22px] font-semibold"
        >
          <Icon name="dn" size={18} />{' '}
          {customItems.length ? 'Download card (front + back)' : 'Download delivery card'}
        </button>
      </div>
      {customItems.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 text-[12px]">
          <button
            type="button"
            onClick={handleDownloadFront}
            className="min-h-[34px] rounded-full bg-white px-3.5 py-0 text-[12px] font-medium"
          >
            Front only (delivery)
          </button>
          <button
            type="button"
            onClick={handleDownloadBack}
            className="min-h-[34px] rounded-full bg-white px-3.5 py-0 text-[12px] font-medium"
          >
            Back only (customization)
          </button>
        </div>
      )}
      <p className="mx-auto mt-[14px] max-w-[44em] text-[13px] text-mut">
        Tapping <b>Continue to WhatsApp</b> opens WhatsApp directly with your written delivery &amp;
        customization details pre-filled. Tap <b>Share card + text</b> on supported phones to
        attach the delivery card &amp; customization back image automatically, or download the card
        above to attach in chat.
      </p>

      {showModal && (
        <Modal onClose={() => setShowModal(false)}>
          <div
            className="anim-rise relative max-h-[92vh] w-[min(420px,100%)] overflow-auto rounded-[18px] bg-bg p-[22px] text-left max-[700px]:w-full max-[700px]:rounded-[18px_18px_0_0]"
            role="dialog"
            aria-modal="true"
            aria-label="Your delivery card"
          >
            <button
              type="button"
              className="z-ib absolute right-3 top-3 grid min-h-[38px] w-[38px] place-items-center rounded-full p-0 hover:bg-ink hover:text-white"
              onClick={() => setShowModal(false)}
              aria-label="Close"
            >
              <Icon name="x" size={16} />
            </button>
            <h2 className="mb-2 mt-0 text-[16px] font-semibold">Your delivery card</h2>
            <p className="text-mut">
              Open WhatsApp with your order details to message <b>+{num}</b>.
            </p>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-[10px] border border-ink bg-ink text-[16px] font-medium text-white no-underline hover:bg-black"
            >
              <Icon name="wa" size={20} /> Open WhatsApp chat
            </a>
            {cardUrl && (
              <>
                <img
                  className="mx-auto my-3 block w-full max-w-[520px] rounded-[12px] border border-line"
                  src={cardUrl}
                  alt="Your delivery card"
                />
                <button
                  type="button"
                  onClick={() => downloadDataUrl(cardUrl)}
                  className="mt-4 inline-flex min-h-[54px] w-full items-center justify-center gap-2 border-ink bg-ink text-[16px] font-medium text-white hover:bg-black"
                >
                  <Icon name="dn" size={18} /> Download delivery card
                </button>
              </>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}

export function CartPage({
  cart,
  products,
  settings,
  sections,
  draft,
  onDraftChange,
  onUpdateQty,
  onRemove,
  onPlaceOrder,
  onBrowse,
  onToast,
}: CartPageProps) {
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const [unavailError, setUnavailError] = useState('');
  const [emailError, setEmailError] = useState('');

  const formRef = useRef<HTMLFormElement>(null);
  const flowRef = useRef<HTMLDivElement>(null);

  const visibleCart = useMemo(
    () => cart.filter((c) => products.some((p) => p.id === c.id && p.pub)),
    [cart, products]
  );

  if (placed) {
    return (
      <DeliveryCardView
        order={placed}
        products={products}
        settings={settings}
        sections={sections}
        onToast={onToast}
      />
    );
  }

  if (!visibleCart.length) {
    return (
      <EmptyState
        icon="b"
        title="Your cart is empty"
        description="Pick a jersey you love and it will show up here."
        onBrowse={onBrowse}
      />
    );
  }

  const getP = (c: CartLine) => products.find((p) => p.id === c.id)!;
  const n = visibleCart.reduce((a, c) => a + c.qty, 0);
  const today = new Date().toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const getDeliveryArgs = (mode: DeliveryMode | '') => ({
    state: draft.st || '',
    mode,
    area: draft.ar,
    university: draft.dt === 'uni' ? draft.un : undefined,
    address: draft.dt === 'addr' ? draft.ad : undefined,
  });

  const feeResult =
    draft.opt && draft.opt !== 'enq' && draft.st
      ? calculateDeliveryFee(getDeliveryArgs(draft.opt))
      : { fee: 0, basis: 'fallback' as const, distanceKm: null };

  const fee = feeResult.fee;
  const totals = calculateOrderTotals(visibleCart, products, settings, fee, sections);
  const zone = draft.st ? stZ(draft.st) : null;
  const destPreview =
    draft.opt && draft.opt !== 'enq' ? destOf({ ...draft, m: draft.opt }) : draft.st || '';

  const update = (patch: Partial<CheckoutDraft>) => {
    onDraftChange({ ...draft, ...patch });
  };

  const focusField = (elOrName: string | HTMLElement | null, msg: string) => {
    onToast(msg);
    const el =
      typeof elOrName === 'string'
        ? document.querySelector<HTMLElement>(`[name="${elOrName}"]`)
        : elOrName;
    if (el) {
      el.focus({ preventScroll: true });
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  };

  const placeOrder = () => {
    setUnavailError('');
    setEmailError('');

    if (draft.opt === 'enq') {
      const msg = `Hi zoid, I would like to ask about delivery to ${draft.st}.\n\nMy order:\n${visibleCart
        .map((c) => lineText(c, products, settings, sections))
        .join('\n')}`;
      window.open(buildWhatsAppUrl(settings.phone, msg), '_blank', 'noopener,noreferrer');
      return;
    }

    const has = (k: keyof CheckoutDraft) => String(draft[k] || '').trim();
    if (!has('n')) return focusField('n', 'Please enter your full name.');
    if (!has('ph')) return focusField('ph', 'Please enter your phone number.');
    const emailVal = has('em');
    if (!emailVal || !EMAIL_RE.test(emailVal)) {
      const msg = !emailVal ? 'Please enter your email address.' : 'Please enter a valid email address.';
      setEmailError(msg);
      return focusField('em', msg);
    }
    if (!draft.st) return focusField('st', 'Please select your state.');
    if (!draft.opt) return focusField(flowRef.current, 'Please choose how you want to receive your order.');
    if (draft.opt !== 'pick') {
      if (!draft.dt) return focusField(flowRef.current, 'Please tick University or Given address.');
      if (draft.dt === 'uni') {
        if (!has('un')) return focusField('un', 'Please enter your university or campus.');
        if (!has('hs')) return focusField('hs', 'Please enter your hall, hostel or faculty building.');
      } else if (!has('ad')) {
        return focusField('ad', 'Please enter your delivery address.');
      }
    } else if (!has('tm')) {
      return focusField('tm', 'Please choose your nearest GUO terminal.');
    }

    const badc = visibleCart.find(
      (c) => !sizes(getP(c), zCity(stZ(draft.st!))).includes(c.size)
    );
    if (badc) {
      setUnavailError(
        `${lineText(badc, products, settings, sections)} is not available in ${draft.st}. Remove it to continue.`
      );
      window.scrollTo(0, 0);
      return;
    }

    const d: CheckoutDraft = {
      ...draft,
      em: emailVal,
      m: draft.opt as DeliveryMode,
      c: draft.st,
      ad: draft.dt === 'uni' ? '' : draft.ad,
    };

    const finalCalc = calculateDeliveryFee(getDeliveryArgs(d.m || ''));
    const finalTotals = calculateOrderTotals(visibleCart, products, settings, finalCalc.fee, sections);
    const no = generateOrderNumber();

    const hasPreOrder = visibleCart.some((c) => Boolean(c.pre));
    const customSummaryLines = buildCustomizationSummaryLines(visibleCart, products);
    const linesSummary = [
      `zoid order ${no}${hasPreOrder ? ' [PRE-ORDER]' : ''}`,
      '',
      'Items:',
      ...visibleCart.map((c) => lineText(c, products, settings, sections)),
      '',
      'Delivery details:',
      `Name: ${d.n}`,
      `Phone: ${d.ph}`,
      `Email: ${d.em}`,
      `State: ${d.st}`,
      `Method: ${modeName(d)}${
        d.m !== 'pick' ? ` (${d.dt === 'uni' ? 'University' : 'Given address'})` : ''
      }`,
      `${d.m === 'pick' ? 'Pickup at' : 'Deliver to'}: ${destOf(d)}`,
      ...(d.nt && d.m === 'pick' ? [`Pickup note: ${d.nt}`] : []),
      '',
      'Customization details (back of card):',
      ...customSummaryLines,
      '',
      'Order totals:',
      `Product price: ${money(finalTotals.productTotal)}`,
      ...(finalTotals.customTotal > 0
        ? [`Customisation fee: ${money(finalTotals.customTotal)}`]
        : []),
      `${d.m === 'pick' ? 'Pickup' : modeName(d)} fee: ${money(finalTotals.deliveryFee)}`,
      `Total: ${money(finalTotals.total)}`,
      '',
      'Delivery card (front) & customization card (back) accompany this order.',
    ];

    const text = linesSummary.join('\n');
    const snap = visibleCart.map((c) => ({ ...c }));
    const order: PlacedOrder = {
      no,
      snap,
      d,
      productTotal: finalTotals.productTotal,
      customTotal: finalTotals.customTotal,
      fee: finalTotals.deliveryFee,
      total: finalTotals.total,
      distKm: finalCalc.distanceKm,
      text,
    };
    setPlaced(order);
    onPlaceOrder(order);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const renderDeliveryBody = (mode: DeliveryMode) => {
    const z = draft.st ? stZ(draft.st) : 'O';
    const areaList = draft.st ? areasOf(z, draft.st) : [];
    const currentCalc = calculateDeliveryFee(getDeliveryArgs(mode));

    const isCapitalZone = mode === 'door' && z === 'O';

    return (
      <div className="border-t border-line px-[14px] pb-4 pt-1">
        <b className="mt-3 block">Where are you delivering to? *</b>
        <p className="mb-0 mt-[2px] text-mut">
          Please pick one of the options below so we know where to drop off your package.
        </p>
        {(
          [
            [
              'uni',
              'University',
              'Deliver to your university campus, hall of residence, hostel or faculty building.',
            ],
            [
              'addr',
              'Given address',
              'Deliver straight to your home, office, estate or any residential address.',
            ],
          ] as const
        ).map(([val, title, subText]) => (
          <label
            key={val}
            className={`m-0 mt-[10px] flex cursor-pointer items-center gap-3 rounded-[12px] border bg-white p-[14px] font-normal ${
              draft.dt === val ? 'border-ink shadow-[0_0_0_1px_var(--ink)]' : 'border-line'
            }`}
          >
            <input
              type="radio"
              name="dt"
              value={val}
              checked={draft.dt === val}
              onChange={() => update({ dt: val })}
              className="m-0 h-5 w-5 flex-none p-0 accent-accent"
            />
            <span className="grid flex-1">
              <b className="font-semibold">{title}</b>
              <small className="text-mut">{subText}</small>
            </span>
          </label>
        ))}

        {draft.dt === 'uni' ? (
          <>
            <label className="mt-3 block">
              University or campus
              <input
                name="un"
                value={draft.un || ''}
                onChange={(e) => update({ un: e.target.value })}
                placeholder="e.g. Covenant University"
                autoComplete="off"
              />
            </label>
            <label className="mt-3 block">
              Hall of residence, hostel or faculty building
              <input
                name="hs"
                value={draft.hs || ''}
                onChange={(e) => update({ hs: e.target.value })}
                placeholder="e.g. Block B, Room 12"
                autoComplete="off"
              />
            </label>
          </>
        ) : draft.dt === 'addr' ? (
          <label className="mt-3 block">
            Street address
            <input
              name="ad"
              value={draft.ad || ''}
              onChange={(e) => update({ ad: e.target.value })}
              placeholder="House number, street, estate"
              autoComplete="off"
            />
          </label>
        ) : (
          <p className="mt-[14px] text-center text-[13px] text-mut">
            Please tick University or Given address above to enter your delivery address.
          </p>
        )}

        {draft.dt && (
          <>
            <label className="mt-3 block">
              {isCapitalZone ? 'City / town' : 'Nearest area'}{' '}
              <span className="text-mut">(optional)</span>
              <input
                name="ar"
                list="arl"
                value={draft.ar || ''}
                onChange={(e) => update({ ar: e.target.value })}
                placeholder={
                  isCapitalZone
                    ? areaList.length >= 2
                      ? `e.g. ${areaList[0]}, ${areaList[1]}`
                      : 'Start typing your town or city'
                    : z === 'G'
                      ? 'e.g. Ota, Abeokuta'
                      : z === 'P'
                        ? 'Start typing, e.g. GRA Phase 2'
                        : 'Start typing, e.g. Yaba'
                }
                autoComplete="off"
              />
              <datalist id="arl">
                {areaList.map((a) => (
                  <option key={a} value={a} />
                ))}
              </datalist>
            </label>
            {mode === 'door' ? (
              <div
                className="mt-1 rounded-[10px] bg-bg px-3 py-2.5 text-[13px] text-mut"
                role="status"
                aria-live="polite"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {currentCalc.matchedLocation
                      ? `Delivery fee (${currentCalc.matchedLocation})`
                      : currentCalc.basis === 'fallback'
                        ? 'Estimated delivery fee'
                        : 'Delivery fee'}
                  </span>
                  <b className="whitespace-nowrap text-[14px] text-ink">
                    {money(currentCalc.fee)}
                  </b>
                </div>
                {currentCalc.basis === 'fallback' && (
                  <small className="mt-0.5 block text-[11.5px] text-mut">
                    Enter your nearest area or street above to update the exact delivery fee for
                    your location.
                  </small>
                )}
                {currentCalc.basis === 'capital' && !currentCalc.matchedTown && (
                  <small className="mt-0.5 block text-[11.5px] text-mut">
                    Standard capital rate shown. Enter your city or town above to check the rate
                    for your destination.
                  </small>
                )}
              </div>
            ) : mode === 'exp' ? (
              <div
                className="mt-1 flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-bg px-3 py-2.5 text-[13px] text-mut"
                role="status"
                aria-live="polite"
              >
                <span>Express delivery fee ({draft.st})</span>
                <b className="whitespace-nowrap text-[14px] text-ink">
                  {money(currentCalc.fee)}
                </b>
              </div>
            ) : null}
          </>
        )}
      </div>
    );
  };

  const renderPickupBody = () => {
    const ps = draft.pt || draft.st || '';
    const guoList = guoTerminalsFor(ps, draft.ar || '');
    const selected = guoList.find((t) => formatTerminalLabel(t) === draft.tm);
    return (
      <div className="border-t border-line px-[14px] pb-4 pt-1">
        <div className="my-3 rounded-[10px] border border-[#b9d9bf] bg-[#eef6ef] px-3 py-[10px] text-[14px] text-[#1f5a2c]">
          <b>Pick up from a GUO terminal near you.</b> Once your order is ready, we will send it to
          your chosen GUO terminal in <b>{ps || draft.st}</b> for {money(DELIVERY_CONFIG.flat.pickupFee)}.
        </div>
        <label className="mt-3 block">
          1. Pickup state
          <select
            name="pt"
            value={ps}
            onChange={(e) => update({ pt: e.target.value, tm: '' })}
          >
            {STATES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="mt-3 block">
          2. Your area <span className="text-mut">(optional, to suggest nearby GUO terminals)</span>
          <input
            name="ar"
            value={draft.ar || ''}
            onChange={(e) => update({ ar: e.target.value })}
            placeholder="e.g. Ikeja, Aba, Utako"
            autoComplete="off"
          />
        </label>
        <label className="mt-3 block">
          3. Choose your nearest GUO terminal in {ps}
          {guoList.length ? (
            <>
              <select
                name="tm"
                value={draft.tm || ''}
                onChange={(e) => update({ tm: e.target.value })}
              >
                <option value="">Select a GUO terminal</option>
                {guoList.map((t) => {
                  const val = formatTerminalLabel(t);
                  const isNearby = t.state.toLowerCase() !== ps.toLowerCase();
                  return (
                    <option key={t.id} value={val}>
                      {isNearby ? `${t.name} (${t.state})` : t.name}
                    </option>
                  );
                })}
              </select>
              {selected && (
                <p className="mb-2 mt-[-4px] rounded-[10px] bg-bg px-3 py-2 text-[13px] text-mut">
                  <b className="block text-ink">
                    {selected.name}
                    {selected.state.toLowerCase() !== ps.toLowerCase()
                      ? ` · Regional hub (${selected.state})`
                      : ''}
                  </b>
                  <span>{selected.address}</span>
                </p>
              )}
              {guoList.every((t) => t.state.toLowerCase() !== ps.toLowerCase()) && (
                <small className="mb-1 block text-mut">
                  Showing nearest official GUO regional hubs serving {ps}. We will confirm the
                  exact pickup point with you on WhatsApp before dispatch.
                </small>
              )}
              {guoList.some((t) => t.isPlaceholder) && (
                <small className="block text-mut">
                  We will confirm the exact GUO terminal bay and address with you on WhatsApp
                  before dispatch.
                </small>
              )}
            </>
          ) : (
            <>
              <input
                name="tm"
                value={draft.tm || ''}
                onChange={(e) => update({ tm: e.target.value })}
                placeholder="Type your preferred GUO terminal and town"
                autoComplete="off"
              />
              <small className="block text-mut">
                Official GUO terminal list for {ps} has not been added yet. We will confirm the
                exact GUO terminal and address with you on WhatsApp.
              </small>
            </>
          )}
        </label>
        <label className="mt-3 block">
          Anything we should know about your pickup? (optional)
          <input
            name="nt"
            value={draft.nt || ''}
            onChange={(e) => update({ nt: e.target.value })}
            placeholder="e.g. I will pick up on Friday afternoon"
            autoComplete="off"
          />
        </label>
        {draft.tm && (
          <div
            className="mt-1 flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-bg px-3 py-2.5 text-[13px] text-mut"
            role="status"
            aria-live="polite"
          >
            <span className="min-w-0 truncate">
              Pickup fee ({draft.tm})
            </span>
            <b className="whitespace-nowrap text-[14px] text-ink">
              {money(DELIVERY_CONFIG.flat.pickupFee)}
            </b>
          </div>
        )}
      </div>
    );
  };

  const renderOpt = (
    k: DeliveryMode,
    title: string,
    desc: string,
    priceLabel: string,
    body: React.ReactNode
  ) => (
    <div
      key={k}
      className={`mb-[10px] overflow-hidden rounded-[12px] border bg-white ${
        draft.opt === k ? 'border-ink shadow-[0_0_0_1px_var(--ink)]' : 'border-line'
      }`}
    >
      <label className="m-0 flex cursor-pointer items-center gap-3 p-[14px] font-normal">
        <input
          type="radio"
          name="opt"
          value={k}
          checked={draft.opt === k}
          onChange={() => update({ opt: k })}
          className="m-0 h-5 w-5 flex-none p-0 accent-accent"
        />
        <span className="grid min-w-0 flex-1">
          <b className="font-semibold">{title}</b>
          <small className="text-mut">{desc}</small>
        </span>
        <em className="whitespace-nowrap font-bold not-italic">{priceLabel}</em>
      </label>
      {draft.opt === k && body}
    </div>
  );

  return (
    <>
      {unavailError && (
        <p className="mb-3 rounded-[12px] border border-line bg-white p-4" role="status">
          <b>{unavailError}</b>
        </p>
      )}
      <div className="mb-[22px]">
        <h1 className="mb-[2px] text-[clamp(28px,4vw,38px)] font-medium leading-[1.15] tracking-[-0.02em]">
          Almost there
        </h1>
        <p className="text-mut">
          {n} jersey{n > 1 ? 's' : ''} in your cart. Choose how you want your order delivered, enter
          your details, and review your order.
        </p>
      </div>

      <div className="grid grid-cols-[1.5fr_1fr] items-start gap-[clamp(24px,5vw,56px)] max-[700px]:grid-cols-1">
        <div className="min-w-0">
          <div className="mb-4 mt-[6px] flex items-center gap-3 text-[19px] font-semibold">
            <span className="grid h-[30px] w-[30px] place-items-center rounded-full bg-ink text-[14px] text-white">
              1
            </span>
            Your jerseys
          </div>
          {visibleCart.map((c, i) => {
            const p = getP(c);
            return (
              <div
                key={`${c.id}-${c.size}-${c.x}-${i}`}
                className="mb-3 flex items-center gap-4 rounded-[16px] border border-line bg-white p-[14px] max-[420px]:gap-3 max-[420px]:p-3"
              >
                <CartLineJerseyPreview
                  line={c}
                  product={p}
                  className="!aspect-square !w-[104px] flex-none !rounded-[10px] max-[420px]:!w-[82px]"
                />
                <div className="grid min-w-0 flex-1 gap-1">
                  <b className="break-words text-[16px] font-semibold">{p.n}</b>
                  <span className="flex flex-wrap gap-[6px]">
                    {Boolean(c.pre) && (
                      <span className="rounded-full bg-accent px-[10px] py-[2px] text-[12px] text-white">
                        Pre-order
                      </span>
                    )}
                    <span className="rounded-full bg-pill px-[10px] py-[2px] text-[12px]">
                      Size {c.size}
                    </span>
                    {c.x && (
                      <span className="rounded-full bg-pill px-[10px] py-[2px] text-[12px]">
                        Back: {c.x} (+{money(cfee(c, settings))})
                      </span>
                    )}
                  </span>
                  <div className="mt-1 flex items-center gap-3">
                    <button
                      type="button"
                      aria-label="Fewer"
                      onClick={() => onUpdateQty(i, -1)}
                      className="z-ib grid min-h-[34px] w-[34px] place-items-center rounded-full p-0 hover:bg-ink hover:text-white"
                    >
                      −
                    </button>
                    <span className="min-w-[20px] text-center font-semibold">{c.qty}</span>
                    <button
                      type="button"
                      aria-label="More"
                      onClick={() => onUpdateQty(i, 1)}
                      className="z-ib grid min-h-[34px] w-[34px] place-items-center rounded-full p-0 hover:bg-ink hover:text-white"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="grid justify-items-end gap-[10px]">
                  <b className="whitespace-nowrap text-[17px] max-[420px]:text-[15px]">
                    {money(linePrice(c, products, settings, sections))}
                  </b>
                  <button
                    type="button"
                    aria-label={`Remove ${p.n}`}
                    onClick={() => onRemove(i)}
                    className="z-ib grid min-h-[38px] w-[38px] place-items-center rounded-full p-0 hover:bg-ink hover:text-white"
                  >
                    <Icon name="n" size={16} />
                  </button>
                </div>
              </div>
            );
          })}

          <hr className="my-9 border-0 border-t-2 border-dashed border-[#9f9a8c]" />

          <div className="mb-4 mt-[6px] flex items-center gap-3 text-[19px] font-semibold">
            <span className="grid h-[30px] w-[30px] place-items-center rounded-full bg-ink text-[14px] text-white">
              2
            </span>
            Your contact details
          </div>
          <form
            ref={formRef}
            className="rounded-[16px] border border-line bg-white p-5"
            noValidate
            onSubmit={(e) => e.preventDefault()}
          >
            <p className="mb-3 text-mut">
              We will use these details to contact you and keep you updated on your order.
            </p>
            <div className="grid grid-cols-2 gap-x-[14px] max-[560px]:grid-cols-1">
              <label className="mb-0">
                Full name *
                <input
                  name="n"
                  autoComplete="name"
                  required
                  value={draft.n || ''}
                  onChange={(e) => update({ n: e.target.value })}
                />
              </label>
              <label className="mb-0">
                Phone number *
                <input
                  name="ph"
                  type="tel"
                  autoComplete="tel"
                  required
                  value={draft.ph || ''}
                  onChange={(e) => update({ ph: e.target.value })}
                />
              </label>
            </div>
            <label className="mb-0">
              Email address *
              <input
                name="em"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                placeholder="you@example.com"
                value={draft.em || ''}
                onChange={(e) => {
                  update({ em: e.target.value });
                  if (emailError) setEmailError('');
                }}
              />
            </label>
            {emailError && (
              <p role="alert" className="mb-2 mt-[-4px] text-[13px] font-medium text-accent">
                {emailError}
              </p>
            )}
            <label className="mb-0">
              Your state *
              <select
                name="st"
                autoComplete="off"
                value={draft.st || ''}
                onChange={(e) => {
                  const st = e.target.value;
                  // Never auto-select delivery mode or pickup state — clear stale location fields from other states.
                  update({
                    st,
                    opt: '',
                    dt: '',
                    un: '',
                    hs: '',
                    ad: '',
                    tm: '',
                    pt: '',
                    ar: '',
                  });
                }}
              >
                <option value="">Select your state</option>
                {STATES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            {draft.st && zone && (
              <p
                role="status"
                className="mt-[2px] text-[13px] font-bold tracking-[0.02em] text-[#1f7a3a]"
              >
                {zone === 'O'
                  ? `Doorstep delivery and GUO pickup are available in ${draft.st}!`
                  : `Direct hand delivery is available in ${draft.st}!`}
              </p>
            )}
          </form>

          <hr className="my-9 border-0 border-t-2 border-dashed border-[#9f9a8c]" />

          <div className="mb-4 mt-[6px] flex items-center gap-3 text-[19px] font-semibold">
            <span className="grid h-[30px] w-[30px] place-items-center rounded-full bg-ink text-[14px] text-white">
              3
            </span>
            How would you like to receive your order?
          </div>
          <div ref={flowRef} id="flow">
            {!draft.st ? (
              <p className="text-mut">
                Choose your state above to see how we can get your order to you.
              </p>
            ) : (
              <>
                <p className="mb-[10px] text-[14px] text-mut">Available options for {draft.st}:</p>
                {renderOpt(
                  'door',
                  'Straight to your doorstep',
                  'Direct delivery to your doorstep',
                  money(calculateDeliveryFee(getDeliveryArgs('door')).fee),
                  renderDeliveryBody('door')
                )}
                {renderOpt(
                  'exp',
                  'Express: get it faster',
                  'Prioritised dispatch and express courier routing',
                  money(DELIVERY_CONFIG.flat.expressFee),
                  renderDeliveryBody('exp')
                )}
                {renderOpt(
                  'pick',
                  'GUO terminal pickup',
                  'Collect it at a GUO terminal in your selected state',
                  `Pickup ${money(DELIVERY_CONFIG.flat.pickupFee)}`,
                  renderPickupBody()
                )}
                {zone === 'O' &&
                  renderOpt(
                    'enq',
                    'For further enquiry',
                    'Not sure about delivery to your area? Chat with us on WhatsApp and we will sort it out.',
                    'WhatsApp',
                    <div className="border-t border-line px-[14px] pb-4 pt-1">
                      <p className="mt-[14px] text-[13px] text-mut">
                        Press the button below and we will open a WhatsApp chat with us.
                      </p>
                    </div>
                  )}
              </>
            )}
          </div>
        </div>

        <aside className="sticky top-[84px] min-w-0 drop-shadow-[0_12px_16px_#1c211e24] max-[700px]:static">
          <div className="rcpt-edge rounded-[8px_8px_0_0] bg-[#fffdf8] px-6 pb-11 pt-[22px] max-[420px]:px-4">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[28px] font-semibold lowercase tracking-[-0.04em]">
                zoid<i className="not-italic text-accent">.</i>
              </span>
              <span className="text-mut">Order summary</span>
            </div>
            <div className="text-[12px] text-mut">{today}</div>
            <hr className="my-4 border-0 border-t-2 border-dashed border-[#bcb6a7]" />

            <div className="mb-2 mt-[2px] flex items-center justify-between font-sans text-[11px] font-semibold uppercase tracking-[0.1em] text-mut">
              Your jerseys
              <b className="grid h-5 min-w-[20px] place-items-center rounded-full bg-ink px-[6px] tracking-normal text-white">
                {n}
              </b>
            </div>
            {visibleCart.map((c, i) => {
              const p = getP(c);
              return (
                <div
                  key={`${c.id}-${c.size}-${i}`}
                  className="flex items-center gap-3 py-[7px] font-mono text-[13px]"
                >
                  <span className="w-[46px] flex-none">
                    <CartLineJerseyPreview
                      line={c}
                      product={p}
                      className="!aspect-square !w-[46px] !rounded-[8px] !p-[2px] !text-[0px]"
                    />
                  </span>
                  <span className="min-w-0 flex-1 break-words leading-[1.35]">
                    {p.n}
                    <small className="block text-[12px] text-mut">
                      Size {c.size} · Qty {c.qty}
                      {c.x ? ` · Back: ${c.x}` : ''}
                    </small>
                  </span>
                  <b className="whitespace-nowrap font-medium">
                    {money(linePrice(c, products, settings, sections))}
                  </b>
                </div>
              );
            })}

            <hr className="my-4 border-0 border-t-2 border-dashed border-[#bcb6a7]" />
            <div className="mb-2 mt-[2px] font-sans text-[11px] font-semibold uppercase tracking-[0.1em] text-mut">
              Customer details
            </div>
            <dl className="mb-1 grid gap-2">
              <div className="min-w-0">
                <dt className="text-[11px] text-mut">Name</dt>
                <dd
                  className={`m-0 break-words font-mono text-[13px] ${!draft.n ? 'text-mut' : ''}`}
                >
                  {draft.n || 'Not added yet'}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[11px] text-mut">Phone</dt>
                <dd
                  className={`m-0 break-words font-mono text-[13px] ${!draft.ph ? 'text-mut' : ''}`}
                >
                  {draft.ph || 'Not added yet'}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[11px] text-mut">Email</dt>
                <dd
                  className={`m-0 break-words font-mono text-[13px] ${!draft.em ? 'text-mut' : ''}`}
                >
                  {draft.em || 'Not added yet'}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[11px] text-mut">Deliver to</dt>
                <dd
                  className={`m-0 break-words font-mono text-[13px] ${
                    !destPreview ? 'text-mut' : ''
                  }`}
                >
                  {destPreview || 'Not added yet'}
                </dd>
              </div>
            </dl>

            <hr className="my-4 border-0 border-t-2 border-dashed border-[#bcb6a7]" />
            <div className="flex justify-between gap-2 py-[5px] font-mono text-[13px] text-mut">
              <span>Product price</span>
              <b className="whitespace-nowrap font-semibold text-ink">
                {money(totals.productTotal)}
              </b>
            </div>
            {totals.customTotal > 0 && (
              <div className="flex justify-between gap-2 py-[5px] font-mono text-[13px] text-mut">
                <span>Customisation fee</span>
                <b className="whitespace-nowrap font-semibold text-ink">
                  {money(totals.customTotal)}
                </b>
              </div>
            )}
            <div className="flex justify-between gap-2 py-[5px] font-mono text-[13px] text-mut">
              <span className="min-w-0">
                {draft.opt === 'exp'
                  ? 'Express delivery'
                  : draft.opt === 'pick'
                    ? 'Pickup'
                    : 'Delivery'}
                {draft.opt === 'door' && feeResult.matchedLocation && (
                  <small className="block truncate font-sans text-[11px] text-mut">
                    {feeResult.matchedLocation}
                  </small>
                )}
                {draft.opt === 'door' && feeResult.basis === 'fallback' && (
                  <small className="block font-sans text-[11px] text-accent">
                    Enter area for exact fee
                  </small>
                )}
              </span>
              <b className="whitespace-nowrap font-semibold text-ink">
                {draft.opt && draft.opt !== 'enq' ? money(fee) : 'Choose an option'}
              </b>
            </div>
            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t-2 border-dashed border-[#bcb6a7] pb-[5px] pt-[14px] text-[15px] font-semibold text-ink">
              <span>Total</span>
              <b className="whitespace-nowrap font-sans text-[clamp(24px,3.6vw,32px)] font-extrabold text-accent">
                {money(totals.total)}
              </b>
            </div>

            {visibleCart.some((c) => c.pre) && (
              <p className="mb-0 mt-[14px] rounded-[10px] border border-l-[5px] border-accent bg-white px-[14px] py-3 text-mut">
                <b className="mb-[2px] block text-accent">Pre-order in your cart</b>
                Out-of-stock jerseys are confirmed on WhatsApp once they arrive.
              </p>
            )}

            <button
              type="button"
              onClick={placeOrder}
              className="mt-4 inline-flex min-h-[54px] w-full items-center justify-center gap-2 border-ink bg-ink text-[16px] font-medium text-white hover:bg-black"
            >
              {draft.opt === 'enq'
                ? 'Chat with us on WhatsApp'
                : `Review order (${money(totals.total)})`}
            </button>
            <p className="mt-[14px] text-center text-[13px] text-mut">
              Need help? Message us on WhatsApp <b className="text-ink">+{settings.phone}</b>
            </p>
            <div className="receipt-bar" aria-hidden="true" />
            <p className="mt-2 text-center text-[12px] text-mut">
              Thank you for shopping with zoid.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
