import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../components/Icons';
import { JerseyBackPrint } from '../components/JerseyBackPrint';
import { Pic } from '../components/Pic';
import { ProductRail } from '../components/ProductRail';
import { TrustBadges } from '../components/TrustBadges';
import { flyToCart, replayAnimation } from '../lib/effects';
import { imgSrc, isPre, money, ok, sizes } from '../lib/format';
import { kit } from '../lib/kits';
import { feeFor } from '../lib/pricing';
import type { Product, Settings } from '../types';

interface ProductPageProps {
  product: Product;
  products: Product[];
  settings: Settings;
  wish: Set<number>;
  onToggleWish: (id: number) => void;
  onAddToCart: (args: {
    product: Product;
    size: string;
    qty: number;
    nm: string;
    no: string;
    pre: boolean;
    customImg?: string;
  }) => void;
  onToast: (message: string, linkText?: string, linkHref?: string) => void;
}

export function ProductPage({
  product,
  products,
  settings,
  wish,
  onToggleWish,
  onAddToCart,
  onToast,
}: ProductPageProps) {
  const pre = isPre(product);
  const label = pre ? 'Pre-order now' : 'Add to cart';

  // Slideshow order: front (0), then back (1). Human model photos removed.
  const slides = useMemo(() => [0, 1] as const, []);
  const backImgUrl = useMemo(() => imgSrc(product, 1), [product]);
  const hasRealPhotos = useMemo(
    () => Boolean(imgSrc(product, 0) || backImgUrl),
    [product, backImgUrl]
  );

  const availSizes = useMemo(() => sizes(product, ''), [product]);
  const more = useMemo(
    () => products.filter((x) => ok(x) && x.id !== product.id),
    [products, product.id]
  );
  const kt = useMemo(() => kit(product), [product]);

  const [size, setSize] = useState('');
  const [sizeErr, setSizeErr] = useState(false);
  const [qty, setQty] = useState(1);
  const [customOn, setCustomOn] = useState(false);
  const [nm, setNm] = useState('');
  const [no, setNo] = useState('');
  const [customImg, setCustomImg] = useState('');
  const [cur, setCur] = useState(0);
  const [addedDone, setAddedDone] = useState(false);
  const [floatText, setFloatText] = useState('');

  const trackRef = useRef<HTMLDivElement>(null);
  const backPicRef = useRef<HTMLDivElement>(null);
  const szWrapRef = useRef<HTMLDivElement>(null);
  const errRef = useRef<HTMLDivElement>(null);
  const nmRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | null>(null);
  const scrollTimerRef = useRef<number | null>(null);
  const holdRef = useRef(false);
  const doneTimerRef = useRef<number | null>(null);

  // Reset local state when navigating to a different product
  useEffect(() => {
    setSize('');
    setSizeErr(false);
    setQty(1);
    setCustomOn(false);
    setNm('');
    setNo('');
    setCustomImg('');
    setCur(0);
    setAddedDone(false);
    setFloatText('');
    holdRef.current = false;
    if (trackRef.current) trackRef.current.scrollLeft = 0;
  }, [product.id, product.n]);

  const stop = useCallback(() => {
    if (timerRef.current != null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const handleUploadCustomImg = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onToast('Please pick an image file.');
      return;
    }
    const im = new Image();
    const u = URL.createObjectURL(file);
    im.onload = () => {
      const c = document.createElement('canvas');
      const k = Math.min(1, 700 / im.width);
      c.width = Math.max(1, Math.round(im.width * k));
      c.height = Math.max(1, Math.round(im.height * k));
      c.getContext('2d')?.drawImage(im, 0, 0, c.width, c.height);
      setCustomImg(c.toDataURL('image/jpeg', 0.78));
      URL.revokeObjectURL(u);
      onToast('Reference jersey picture added.');
    };
    im.onerror = () => {
      URL.revokeObjectURL(u);
      onToast('Could not read that image. Try another photo.');
    };
    im.src = u;
  };

  const go = useCallback(
    (k: number) => {
      if (!hasRealPhotos || !slides.length) return;
      const next = (k + slides.length) % slides.length;
      setCur(next);
      const tr = trackRef.current;
      if (!tr) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      tr.scrollTo({ left: tr.clientWidth * next, behavior: reduced ? 'auto' : 'smooth' });
    },
    [hasRealPhotos, slides.length]
  );

  const play = useCallback(() => {
    stop();
    if (!hasRealPhotos || slides.length < 2) return;
    timerRef.current = window.setInterval(() => {
      setCur((prev) => {
        const next = (prev + 1) % slides.length;
        const tr = trackRef.current;
        if (tr) {
          const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          tr.scrollTo({ left: tr.clientWidth * next, behavior: reduced ? 'auto' : 'smooth' });
        }
        return next;
      });
    }, 3000);
  }, [hasRealPhotos, slides.length, stop]);

  useEffect(() => {
    play();
    return () => {
      stop();
      if (scrollTimerRef.current != null) window.clearTimeout(scrollTimerRef.current);
      if (doneTimerRef.current != null) window.clearTimeout(doneTimerRef.current);
    };
  }, [play, stop]);

  const activeName = customOn ? nm.trim() : '';
  const activeNo = customOn ? no : '';
  const customFee = feeFor(activeName, activeNo, settings);

  const updateFloat = useCallback(() => {
    if (holdRef.current) {
      setFloatText('');
      return;
    }
    const text = [activeName, activeNo].filter(Boolean).join(' ');
    const el = backPicRef.current;
    if (!text || !el) {
      setFloatText('');
      return;
    }
    const r = el.getBoundingClientRect();
    const seen = r.bottom > 90 && r.top < window.innerHeight - 110;
    setFloatText(seen ? '' : text);
  }, [activeName, activeNo]);

  useEffect(() => {
    updateFloat();
    window.addEventListener('scroll', updateFloat, { passive: true });
    return () => window.removeEventListener('scroll', updateFloat);
  }, [updateFloat]);

  const onTrackScroll = () => {
    if (scrollTimerRef.current != null) window.clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = window.setTimeout(() => {
      const tr = trackRef.current;
      if (!tr || !tr.clientWidth) return;
      setCur(Math.round(tr.scrollLeft / tr.clientWidth));
    }, 90);
  };

  const handleJumpBack = () => {
    holdRef.current = true;
    setFloatText('');
    go(1);
    const el = backPicRef.current;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      replayAnimation(el, 'anim-flash');
    }
    window.setTimeout(() => {
      holdRef.current = false;
      updateFloat();
    }, 900);
  };

  const handleAdd = (btn: HTMLButtonElement) => {
    if (!size) {
      setSizeErr(true);
      replayAnimation(errRef.current, 'shake');
      szWrapRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    if (customOn && !activeName && !activeNo) {
      onToast('Add a name or number, or untick customization.');
      nmRef.current?.focus();
      return;
    }
    onAddToCart({
      product,
      size,
      qty,
      nm: activeName,
      no: activeNo,
      pre,
      customImg: pre && !hasRealPhotos && customImg ? customImg : undefined,
    });
    flyToCart(btn);
    setAddedDone(true);
    if (doneTimerRef.current != null) window.clearTimeout(doneTimerRef.current);
    doneTimerRef.current = window.setTimeout(() => setAddedDone(false), 1600);
    onToast(pre ? 'Pre-order added to cart' : 'Added to cart', 'View cart', '#cart');
  };

  return (
    <>
      <a
        className="mb-[14px] inline-flex items-center gap-[6px] rounded-full py-2 pl-[10px] pr-4 text-ink no-underline transition-[0.2s] hover:-translate-x-1 hover:bg-pill"
        href="#catalog"
      >
        <Icon name="l" size={16} /> Back to catalog
      </a>

      <div className="mb-14 grid grid-cols-[1.1fr_1fr] items-center gap-[clamp(24px,6vw,72px)] max-[760px]:grid-cols-1">
        {!hasRealPhotos && pre ? (
          <div className="space-y-3">
            <div
              ref={backPicRef}
              className={`relative grid aspect-[1/1.05] w-full place-items-center overflow-hidden rounded-[12px] border border-line ${
                customImg || customOn ? 'bg-card' : 'oosbig !aspect-[1/1.05]'
              }`}
            >
              {customImg ? (
                <>
                  <img
                    src={customImg}
                    alt={`Uploaded ${product.n}`}
                    className="absolute inset-0 h-full w-full object-contain"
                  />
                  {customOn && (activeName || activeNo) && (
                    <JerseyBackPrint
                      id="pr"
                      imageUrl={customImg}
                      name={activeName}
                      number={activeNo}
                      kit={kt}
                      isLightShirt={Boolean(product.lt)}
                    />
                  )}
                  <span className="absolute left-3 top-3 z-[2] rounded-full bg-accent px-3 py-1 text-[11px] font-bold uppercase tracking-[0.05em] text-white shadow-sm">
                    Your photo · Pre-order
                  </span>
                </>
              ) : customOn ? (
                <>
                  <svg
                    viewBox="0 0 100 110"
                    className="h-[82%] w-[82%] drop-shadow-[0_10px_18px_rgba(28,33,30,0.12)]"
                    aria-hidden="true"
                  >
                    <path
                      d="M35 8 15 18 2 40l14 8 8-10v62h52V38l8 10 14-8L85 18 65 8Q50 24 35 8Z"
                      fill="#1c211e"
                      stroke="#111"
                      strokeWidth="1.2"
                    />
                    <path d="M35 8Q50 22 65 8" fill="none" stroke="#8a0303" strokeWidth="3" />
                  </svg>
                  <JerseyBackPrint
                    id="pr"
                    name={activeName}
                    number={activeNo}
                    kit={kt}
                    isLightShirt={false}
                    bounds={{
                      width: 100,
                      height: 110,
                      top: 0.08,
                      bottom: 0.99,
                      torsoLeft: 0.24,
                      torsoRight: 0.76,
                      nameTopRatio: 0.21,
                      numberGapRatio: 0.045,
                    }}
                  />
                  <span className="absolute left-3 top-3 z-[2] rounded-full bg-accent px-3 py-1 text-[11px] font-bold uppercase tracking-[0.05em] text-white shadow-sm">
                    {activeName || activeNo
                      ? 'Pre-order · Live print preview'
                      : 'Pre-order · Type name or number'}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-[clamp(22px,4vw,34px)] font-semibold uppercase tracking-[0.04em] text-ink">
                    Out of stock
                  </span>
                  <i className="justify-self-center whitespace-nowrap rounded-full bg-accent px-4 py-[6px] text-[13px] font-bold uppercase not-italic tracking-[0.05em] text-white">
                    Pre-order available
                  </i>
                </>
              )}
            </div>

            {/* Reference photo upload for pre-order jerseys without photos on the site */}
            <div className="rounded-[14px] border border-dashed border-ink/30 bg-white p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <b className="block text-[13.5px] font-semibold text-ink">
                    Upload the jersey picture you want
                  </b>
                  <span className="text-[12px] text-mut">
                    Optional — your uploaded photo appears on the delivery card &amp; supplier card.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <label className="m-0 inline-flex min-h-[38px] cursor-pointer items-center justify-center rounded-full bg-ink px-4 py-1.5 text-[12.5px] font-semibold text-white transition-transform hover:-translate-y-0.5 hover:bg-accent active:scale-95">
                    {customImg ? 'Change photo' : 'Upload photo'}
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        handleUploadCustomImg(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {customImg && (
                    <button
                      type="button"
                      onClick={() => setCustomImg('')}
                      className="min-h-[38px] rounded-full px-3 py-1 text-[12.5px] font-medium text-mut hover:text-accent"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative min-w-0" id="ss">
            {pre && (
              <span className="absolute left-3 top-3 z-[4] rounded-full bg-accent px-3 py-1 text-[11px] font-bold uppercase tracking-[0.05em] text-white shadow-[0_3px_10px_rgba(138,3,3,0.4)]">
                Out of stock · Pre-order
              </span>
            )}
            <div
              ref={trackRef}
              id="sst"
              onScroll={onTrackScroll}
              onPointerDown={stop}
              onTouchStart={stop}
              onPointerUp={play}
              onPointerCancel={play}
              onTouchEnd={play}
              className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-[8px]"
            >
              {slides.map((i) => (
                <div key={i} className="min-w-0 flex-[0_0_100%] snap-center">
                  <Pic
                    ref={i === 1 ? backPicRef : undefined}
                    product={product}
                    index={i}
                    className="!aspect-[1/1.1] w-full !rounded-[8px]"
                  >
                    {i === 1 && (
                      <JerseyBackPrint
                        id="pr"
                        imageUrl={backImgUrl}
                        name={activeName}
                        number={activeNo}
                        kit={kt}
                        isLightShirt={product.lt || !backImgUrl}
                      />
                    )}
                  </Pic>
                </div>
              ))}
            </div>
            <button
              type="button"
              id="ssp"
              aria-label="Previous photo"
              onClick={() => {
                go(cur - 1);
                play();
              }}
              className="absolute left-[10px] top-[calc(50%-20px)] z-[3] grid h-10 min-h-0 w-10 place-items-center rounded-full border-0 bg-[#fffe] p-0 text-ink shadow-[0_2px_10px_#0003]"
            >
              <Icon name="l" size={18} />
            </button>
            <button
              type="button"
              id="ssn"
              aria-label="Next photo"
              onClick={() => {
                go(cur + 1);
                play();
              }}
              className="absolute right-[10px] top-[calc(50%-20px)] z-[3] grid h-10 min-h-0 w-10 place-items-center rounded-full border-0 bg-[#fffe] p-0 text-ink shadow-[0_2px_10px_#0003]"
            >
              <Icon name="r" size={18} />
            </button>
            <div
              className="mt-3 flex items-center justify-center gap-2"
              role="group"
              aria-label="Choose photo"
            >
              {slides.map((_t, k) => (
                <button
                  key={k}
                  type="button"
                  aria-label={`Show photo ${k + 1}`}
                  onClick={() => {
                    go(k);
                    play();
                  }}
                  className={`dot-hit relative h-[9px] min-h-0 rounded-full border-0 p-0 transition-[0.25s] ${
                    cur === k ? 'w-[26px] bg-ink' : 'w-[9px] bg-[#c9c4b8]'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        <div>
          <span
            className={`mb-3 inline-block rounded-full px-3 py-1 text-[12px] ${
              pre
                ? 'bg-accent font-bold uppercase tracking-[0.05em] text-white'
                : 'bg-pill'
            }`}
          >
            {pre ? 'Pre-order available' : product.season || product.cat}
          </span>
          <h1 className="mb-[10px] text-[clamp(28px,4vw,38px)] font-medium leading-[1.15] tracking-[-0.02em]">
            {product.n}
          </h1>
          <div className="mb-[14px] text-[20px]">{money(product.price)}</div>
          {pre ? (
            <div className="mb-[18px] rounded-[10px] border border-l-[5px] border-accent bg-white px-[14px] py-3 text-mut">
              <b className="mb-[2px] block text-accent">Out of stock right now</b>
              You can pre-order this jersey. Pick your size, add your name and number if you like,
              then send your pre-order on WhatsApp. We will confirm as soon as it arrives.
            </div>
          ) : (
            <p className="mb-[22px] max-w-[30em] text-mut">
              Pick your size, then send your order on WhatsApp. Tick customization if you want your
              own name and number on the back.
            </p>
          )}

          <label>Size:</label>
          <div
            ref={szWrapRef}
            id="szs"
            className={`flex flex-wrap gap-2 ${sizeErr ? 'sz-need' : ''}`}
          >
            {availSizes.length
              ? availSizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setSize(s);
                      setSizeErr(false);
                    }}
                    className={`min-w-[54px] rounded-[6px] text-[13px] ${size === s ? 'z-on' : ''}`}
                  >
                    {s}
                  </button>
                ))
              : 'Sold out'}
          </div>
          <div
            ref={errRef}
            id="serr"
            hidden={!sizeErr}
            role="alert"
            className="my-3 rounded-[10px] bg-accent px-4 py-[14px] text-[16px] font-bold text-white"
          >
            Please pick a size first.
          </div>

          <details className="my-[14px] border-y border-line py-[10px]">
            <summary className="cursor-pointer font-medium">
              Size chart (sample, chest in inches)
            </summary>
            S 36–38, M 38–40, L 40–42, XL 42–44, XXL 44–46
          </details>

          <div
            className={`my-[18px] overflow-hidden rounded-[18px] border transition-all duration-300 ${
              customOn
                ? 'border-ink bg-ink shadow-[0_16px_34px_rgba(28,33,30,0.22)]'
                : 'cust-highlight border-[#3a1d1d] shadow-[0_10px_24px_rgba(28,33,30,0.14)] hover:-translate-y-0.5 hover:border-accent hover:shadow-[0_16px_32px_rgba(138,3,3,0.24)]'
            }`}
          >
            <label
              htmlFor="cz"
              className="relative z-[1] m-0 flex cursor-pointer items-center gap-3.5 p-4 font-normal text-white"
            >
              <input
                type="checkbox"
                id="cz"
                checked={customOn}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setCustomOn(checked);
                  if (checked) {
                    go(1);
                    play();
                    window.requestAnimationFrame(() => nmRef.current?.focus({ preventScroll: true }));
                  }
                }}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`relative grid h-12 w-12 flex-none place-items-center rounded-[13px] transition-all duration-300 ${
                  customOn
                    ? 'scale-105 bg-accent text-white shadow-[0_6px_16px_rgba(138,3,3,0.5)]'
                    : 'bg-white/12 text-white ring-1 ring-white/20'
                }`}
              >
                <svg
                  viewBox="0 0 64 64"
                  className="h-8 w-8"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                >
                  <path d="M21 10 9 18l-4 13 9 5 4-6v24h28V30l4 6 9-5-4-13-12-8q-11 9-22 0Z" />
                  <text
                    x="32"
                    y="43"
                    textAnchor="middle"
                    fill="currentColor"
                    stroke="none"
                    fontFamily="Oswald, Impact, sans-serif"
                    fontSize="20"
                    fontWeight="700"
                  >
                    10
                  </text>
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <b className="mb-0.5 block font-poppins text-[17px] font-bold leading-tight tracking-[-0.01em] text-white">
                  Customize this jersey
                </b>
                <span className="mb-2 block text-[12.5px] leading-snug text-[#e8e3dc]">
                  Add your own name &amp; number — see it live on the back.
                </span>
                <span className="flex flex-wrap gap-1.5 text-[11.5px]">
                  <span className="rounded-full bg-accent px-2.5 py-[3px] font-semibold text-white">
                    Name + No. +{money(+settings.cb)}
                  </span>
                  <span className="rounded-full bg-white/12 px-2.5 py-[3px] font-medium text-[#f4f2ee] ring-1 ring-white/20">
                    Name only +{money(+settings.cn)}
                  </span>
                </span>
              </span>
              {/* Crisp animated toggle switch */}
              <span
                aria-hidden="true"
                className={`relative inline-flex h-7 w-12 flex-none items-center rounded-full p-1 transition-colors duration-300 ${
                  customOn ? 'bg-accent' : 'bg-white/25'
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-300 ease-out ${
                    customOn ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </span>
            </label>

            {customOn && (
              <div
                id="czf"
                className="anim-ddin relative z-[1] border-t border-white/10 bg-white px-4 pb-4 pt-3.5 text-ink"
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <label htmlFor="nm" className="m-0 text-[13px] font-semibold text-ink">
                    Enter your name &amp; number
                  </label>
                  <button
                    type="button"
                    onClick={handleJumpBack}
                    className="btn-arrow min-h-[30px] rounded-full border-0 bg-ink px-3.5 py-1 text-[11px] font-semibold text-white hover:bg-accent"
                  >
                    See back ↑
                  </button>
                </div>
                <div className="mb-3 grid grid-cols-[1fr_96px] gap-[10px]">
                  <input
                    ref={nmRef}
                    id="nm"
                    maxLength={14}
                    value={nm}
                    placeholder="e.g. OLABANJO"
                    aria-label="Name on back"
                    autoComplete="off"
                    onFocus={() => {
                      go(1);
                      stop();
                    }}
                    onBlur={play}
                    onChange={(e) => setNm(e.target.value)}
                    className="m-0 border-line bg-bg/50 font-semibold uppercase tracking-[0.05em] focus:bg-white"
                  />
                  <input
                    id="no"
                    inputMode="numeric"
                    maxLength={2}
                    value={no}
                    placeholder="10"
                    aria-label="Number on back"
                    autoComplete="off"
                    onFocus={() => {
                      go(1);
                      stop();
                    }}
                    onBlur={play}
                    onChange={(e) => setNo(e.target.value.replace(/\D/g, '').slice(0, 2))}
                    className="m-0 border-line bg-bg/50 text-center font-oswald text-[19px] font-semibold tracking-wider focus:bg-white"
                  />
                </div>
                <p className="m-0 flex items-center gap-2 text-[12px] text-mut">
                  {kt.c && (
                    <i
                      className="h-[14px] w-[14px] flex-none rounded-full border border-[#0003]"
                      style={{ background: kt.c }}
                    />
                  )}
                  <span>
                    Club lettering style: <b className="font-medium text-ink">{kt.l}</b>
                  </span>
                </p>
              </div>
            )}
          </div>

          {customFee > 0 && (
            <div className="mb-[14px] mt-[-4px] rounded-[10px] bg-bg px-[14px] py-[10px] text-[14px] text-mut">
              Jersey {money(product.price)} + customization {money(customFee)} ={' '}
              <b className="text-ink">{money(product.price + customFee)}</b> each
            </div>
          )}

          <label>How many jerseys?</label>
          <div
            className="inline-flex items-center gap-[6px] rounded-[12px] border border-line bg-white p-1"
            role="group"
            aria-label="Number of jerseys"
          >
            <button
              type="button"
              id="qm"
              aria-label="Fewer jerseys"
              disabled={qty <= 1}
              onClick={() => setQty((v) => Math.max(1, v - 1))}
              className="z-ib grid min-h-[42px] w-[42px] place-items-center rounded-[9px] p-0 text-[20px] hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:!transform-none disabled:hover:!bg-transparent disabled:hover:!text-inherit disabled:hover:!shadow-none"
            >
              −
            </button>
            <output
              id="qv"
              aria-live="polite"
              className="min-w-[40px] text-center text-[17px] font-semibold"
            >
              {qty}
            </output>
            <button
              type="button"
              id="qp"
              aria-label="More jerseys"
              disabled={qty >= 10}
              onClick={() => setQty((v) => Math.min(10, v + 1))}
              className="z-ib grid min-h-[42px] w-[42px] place-items-center rounded-[9px] p-0 text-[20px] hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:!transform-none disabled:hover:!bg-transparent disabled:hover:!text-inherit disabled:hover:!shadow-none"
            >
              +
            </button>
          </div>

          <div className="mb-[26px] mt-[18px] flex gap-[10px] max-[760px]:sticky max-[760px]:bottom-0 max-[760px]:z-[3] max-[760px]:mb-2 max-[760px]:bg-bg max-[760px]:py-3">
            <button
              type="button"
              id="add"
              onClick={(e) => handleAdd(e.currentTarget)}
              className={`inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 border-ink bg-ink font-medium text-white hover:bg-black ${
                addedDone ? 'done' : ''
              }`}
            >
              <Icon name={addedDone ? 'ok' : 'b'} size={18} />{' '}
              {addedDone ? (pre ? 'Pre-order added' : 'Added to cart') : label}
            </button>
            {!product.v && (
              <button
                type="button"
                aria-label="Save"
                aria-pressed={wish.has(product.id)}
                onClick={() => onToggleWish(product.id)}
                className={`grid w-[50px] place-items-center p-0 ${
                  wish.has(product.id) ? 'liked' : ''
                }`}
              >
                <Icon name="h" size={18} />
              </button>
            )}
          </div>

          <TrustBadges />
        </div>
      </div>

      {floatText && (
        <button
          type="button"
          id="pvn"
          onClick={handleJumpBack}
          className="anim-rise fixed bottom-[calc(24px+env(safe-area-inset-bottom,0px))] left-0 right-0 z-[8] mx-auto flex min-h-[46px] w-max max-w-[min(92vw,420px)] items-center gap-[10px] rounded-[12px] border-0 border-l-4 border-[#c01414] bg-ink px-4 py-0 text-white shadow-[0_14px_30px_#0004] hover:bg-black max-[760px]:bottom-[calc(92px+env(safe-area-inset-bottom,0px))]"
        >
          <Icon name="up" size={16} />
          <span className="overflow-hidden text-ellipsis whitespace-nowrap">
            View{' '}
            <b className="inline-block max-w-[9em] overflow-hidden text-ellipsis align-bottom font-semibold">
              {floatText}
            </b>{' '}
            on the jersey
          </span>
        </button>
      )}

      <ProductRail
        items={more}
        title="You may also like"
        wish={wish}
        onToggleWish={onToggleWish}
      />
    </>
  );
}
