import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../components/Icons';
import { JerseyBackPrint } from '../components/JerseyBackPrint';
import { ProductRail } from '../components/ProductRail';
import { TrustBadges } from '../components/TrustBadges';
import { SIZE_CHART } from '../data/catalog';
import { flyToCart, replayAnimation } from '../lib/effects';
import { hasRealPhoto, isPre, money, ok, productImages, sizes } from '../lib/format';
import { kit } from '../lib/kits';
import { feeFor } from '../lib/pricing';
import { resolveEffectivePrice } from '../lib/storefront';
import type { Product, Settings, StorefrontSection } from '../types';

const ALLOWED_UPLOAD_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface ProductPageProps {
  product: Product;
  products: Product[];
  settings: Settings;
  sectionId?: string;
  sections?: StorefrontSection[];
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
    sectionId?: string;
    sectionTitle?: string;
    unitPrice?: number;
  }) => void;
  onToast: (message: string, linkText?: string, linkHref?: string) => void;
}

export function ProductPage({
  product,
  products,
  settings,
  sectionId,
  sections,
  wish,
  onToggleWish,
  onAddToCart,
  onToast,
}: ProductPageProps) {
  const pre = isPre(product);
  const label = pre ? 'Pre-order now' : 'Add to cart';

  // Build slides strictly from real available photos (never invent empty/missing back slots)
  const slideUrls = useMemo(() => productImages(product), [product]);
  const hasRealPhotos = useMemo(() => hasRealPhoto(product) || slideUrls.length > 0, [product, slideUrls.length]);
  const requiresUpload = pre && !hasRealPhotos;
  const customizationAllowed = !requiresUpload && product.allowCustom !== false;
  const backImgUrl = slideUrls.length > 1 ? slideUrls[1] : '';

  const effective = useMemo(
    () => resolveEffectivePrice(product, sectionId, sections),
    [product, sectionId, sections]
  );

  const availSizes = useMemo(() => sizes(product, ''), [product]);
  const more = useMemo(
    () => products.filter((x) => ok(x) && x.id !== product.id).slice(0, 12),
    [products, product.id]
  );
  const kt = useMemo(() => kit(product), [product]);

  const [size, setSize] = useState('');
  const [sizeErr, setSizeErr] = useState(false);
  const [uploadErr, setUploadErr] = useState(false);
  const [qty, setQty] = useState(1);
  const [customOn, setCustomOn] = useState(false);
  const [nm, setNm] = useState('');
  const [no, setNo] = useState('');
  const [customImg, setCustomImg] = useState('');
  const [cur, setCur] = useState(0);
  const [addedDone, setAddedDone] = useState(false);

  const trackRef = useRef<HTMLDivElement>(null);
  const backPicRef = useRef<HTMLDivElement>(null);
  const szWrapRef = useRef<HTMLDivElement>(null);
  const errRef = useRef<HTMLDivElement>(null);
  const uploadBoxRef = useRef<HTMLDivElement>(null);
  const uploadErrRef = useRef<HTMLDivElement>(null);
  const nmRef = useRef<HTMLInputElement>(null);
  const scrollTimerRef = useRef<number | null>(null);
  const doneTimerRef = useRef<number | null>(null);

  // Reset local state when navigating to a different product
  useEffect(() => {
    setSize('');
    setSizeErr(false);
    setUploadErr(false);
    setQty(1);
    setCustomOn(false);
    setNm('');
    setNo('');
    setCustomImg('');
    setCur(0);
    setAddedDone(false);
    if (trackRef.current) trackRef.current.scrollLeft = 0;
  }, [product.id, product.n]);

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current != null) window.clearTimeout(scrollTimerRef.current);
      if (doneTimerRef.current != null) window.clearTimeout(doneTimerRef.current);
    };
  }, []);

  const handleUploadCustomImg = (file: File | undefined) => {
    if (!file) return;
    const extOk = /\.(jpe?g|png|webp)$/i.test(file.name);
    if (!ALLOWED_UPLOAD_TYPES.includes(file.type) && !extOk) {
      onToast('Please upload a JPG, PNG, or WebP image.');
      return;
    }
    const im = new Image();
    const u = URL.createObjectURL(file);
    im.onload = () => {
      const c = document.createElement('canvas');
      const k = Math.min(1, 900 / im.width);
      c.width = Math.max(1, Math.round(im.width * k));
      c.height = Math.max(1, Math.round(im.height * k));
      c.getContext('2d')?.drawImage(im, 0, 0, c.width, c.height);
      const outType = file.type === 'image/png' ? 'image/png' : file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
      setCustomImg(c.toDataURL(outType, 0.82));
      setUploadErr(false);
      URL.revokeObjectURL(u);
      onToast('Jersey picture added.');
    };
    im.onerror = () => {
      URL.revokeObjectURL(u);
      onToast('Could not read that image. Try another JPG, PNG, or WebP file.');
    };
    im.src = u;
  };

  const go = useCallback(
    (k: number) => {
      if (slideUrls.length < 2) return;
      const next = (k + slideUrls.length) % slideUrls.length;
      setCur(next);
      const tr = trackRef.current;
      if (!tr) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      tr.scrollTo({ left: tr.clientWidth * next, behavior: reduced ? 'auto' : 'smooth' });
    },
    [slideUrls.length]
  );

  const onTrackScroll = () => {
    if (scrollTimerRef.current != null) window.clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = window.setTimeout(() => {
      const tr = trackRef.current;
      if (!tr || !tr.clientWidth) return;
      setCur(Math.min(slideUrls.length - 1, Math.max(0, Math.round(tr.scrollLeft / tr.clientWidth))));
    }, 90);
  };

  const activeName = customizationAllowed && customOn ? nm.trim() : '';
  const activeNo = customizationAllowed && customOn ? no : '';
  const customFee = feeFor(activeName, activeNo, settings);

  const handleAdd = (btn: HTMLButtonElement) => {
    if (requiresUpload && !customImg) {
      setUploadErr(true);
      replayAnimation(uploadErrRef.current, 'shake');
      uploadBoxRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    if (!size) {
      setSizeErr(true);
      replayAnimation(errRef.current, 'shake');
      szWrapRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    if (customizationAllowed && customOn && !activeName && !activeNo) {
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
      customImg: requiresUpload ? customImg : undefined,
      sectionId: effective.sectionId,
      sectionTitle: effective.sectionTitle,
      unitPrice: effective.price,
    });
    flyToCart(btn);
    setAddedDone(true);
    if (doneTimerRef.current != null) window.clearTimeout(doneTimerRef.current);
    doneTimerRef.current = window.setTimeout(() => setAddedDone(false), 1600);
    onToast(pre ? 'Pre-order added to cart' : 'Added to cart', 'View cart', '#cart');
  };

  const isSpecialImage =
    product.cat === 'Football kits' ||
    product.cat === 'Birthday packages' ||
    product.cat === 'Football Boots' ||
    product.cat === 'Zoid Specials';

  return (
    <>
      <a
        className="mb-[14px] inline-flex items-center gap-[6px] rounded-full py-2 pl-[10px] pr-4 text-ink no-underline transition-[0.2s] hover:-translate-x-1 hover:bg-pill"
        href="#catalog"
      >
        <Icon name="l" size={16} /> Back to catalog
      </a>

      <div className="mb-14 grid grid-cols-[1.1fr_1fr] items-start gap-[clamp(24px,6vw,72px)] max-[760px]:grid-cols-1">
        {/* LEFT COLUMN: Product images OR required upload for pictureless pre-orders */}
        {requiresUpload ? (
          <div ref={uploadBoxRef} className="space-y-3">
            <div
              className={`relative grid aspect-[1/1.05] w-full place-items-center overflow-hidden rounded-[12px] border ${
                customImg
                  ? 'border-line bg-white'
                  : uploadErr
                    ? 'border-2 border-accent bg-[#fff6f6]'
                    : 'oosbig !aspect-[1/1.05] border-line'
              }`}
            >
              {customImg ? (
                <>
                  <img
                    src={customImg}
                    alt={`Uploaded reference for ${product.n}`}
                    className="h-full w-full object-contain p-2"
                  />
                  <span className="absolute left-3 top-3 z-[2] rounded-full bg-ink px-3 py-1 text-[11px] font-bold uppercase tracking-[0.05em] text-white shadow-sm">
                    Your uploaded photo
                  </span>
                </>
              ) : (
                <div className="px-6 text-center">
                  <span className="block text-[clamp(20px,3.5vw,28px)] font-semibold uppercase tracking-[0.04em] text-ink">
                    No photo on file
                  </span>
                  <p className="mx-auto mt-2 max-w-[24em] text-[13.5px] text-mut">
                    Upload a picture of the exact jersey you want so we can confirm it for your pre-order.
                  </p>
                </div>
              )}
            </div>

            <div className="rounded-[14px] border border-dashed border-ink/35 bg-white p-4">
              <b className="block text-[14px] font-semibold text-ink">
                Upload jersey picture <span className="text-accent">*</span>
              </b>
              <p className="mt-0.5 text-[12.5px] text-mut">
                Required to continue. Accepted formats: JPG, PNG, or WebP.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <label className="m-0 inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-full bg-ink px-5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-accent">
                  {customImg ? 'Replace photo' : 'Choose image'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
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
                    className="min-h-[42px] rounded-full px-4 py-2 text-[13px] font-medium text-mut hover:text-accent"
                  >
                    Remove
                  </button>
                )}
              </div>
              <div
                ref={uploadErrRef}
                hidden={!uploadErr}
                role="alert"
                className="mt-3 rounded-[10px] bg-accent px-4 py-3 text-[14px] font-bold text-white"
              >
                Please upload a JPG, PNG, or WebP picture of the jersey before continuing.
              </div>
            </div>
          </div>
        ) : slideUrls.length > 0 ? (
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
              className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-[10px]"
            >
              {slideUrls.map((url, i) => {
                const noBlend =
                  isSpecialImage ||
                  url.startsWith('data:image/png') ||
                  url.startsWith('data:image/webp') ||
                  /\.png(\?|$)/i.test(url);
                return (
                  <div
                    key={`${i}-${url.slice(0, 24)}`}
                    className="min-w-0 flex-[0_0_100%] snap-center"
                  >
                    <div
                      ref={i === 1 ? backPicRef : undefined}
                      className={`pic !aspect-[1/1.08] w-full !rounded-[10px] ${
                        noBlend ? 'kit-pic' : ''
                      }`}
                    >
                      <img
                        src={url}
                        alt={`${product.n}${slideUrls.length > 1 ? ` — photo ${i + 1}` : ''}`}
                        className={noBlend ? 'no-blend' : undefined}
                      />
                      {i === 1 && customizationAllowed && customOn && (
                        <JerseyBackPrint
                          id="pr"
                          imageUrl={backImgUrl}
                          name={activeName}
                          number={activeNo}
                          kit={kt}
                          isLightShirt={Boolean(product.lt)}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {slideUrls.length > 1 && (
              <>
                <button
                  type="button"
                  id="ssp"
                  aria-label="Previous photo"
                  onClick={() => go(cur - 1)}
                  className="absolute left-[10px] top-[calc(50%-20px)] z-[3] grid h-10 min-h-0 w-10 place-items-center rounded-full border-0 bg-[#fffe] p-0 text-ink shadow-[0_2px_10px_#0003]"
                >
                  <Icon name="l" size={18} />
                </button>
                <button
                  type="button"
                  id="ssn"
                  aria-label="Next photo"
                  onClick={() => go(cur + 1)}
                  className="absolute right-[10px] top-[calc(50%-20px)] z-[3] grid h-10 min-h-0 w-10 place-items-center rounded-full border-0 bg-[#fffe] p-0 text-ink shadow-[0_2px_10px_#0003]"
                >
                  <Icon name="r" size={18} />
                </button>
                <div
                  className="mt-3 flex items-center justify-center gap-2"
                  role="group"
                  aria-label="Choose photo"
                >
                  {slideUrls.map((_u, k) => (
                    <button
                      key={k}
                      type="button"
                      aria-label={`Show photo ${k + 1}`}
                      onClick={() => go(k)}
                      className={`dot-hit relative h-[9px] min-h-0 rounded-full border-0 p-0 transition-[0.25s] ${
                        cur === k ? 'w-[26px] bg-ink' : 'w-[9px] bg-[#c9c4b8]'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="pic ph !aspect-[1/1.05] w-full !rounded-[10px]">
            <span className="px-4 text-[14px] text-mut">{product.n}</span>
          </div>
        )}

        {/* RIGHT COLUMN: Details, sizes, simple checkbox customization, qty & CTA */}
        <div>
          <span
            className={`mb-3 inline-block rounded-full px-3 py-1 text-[12px] ${
              pre
                ? 'bg-accent font-bold uppercase tracking-[0.05em] text-white'
                : effective.onOffer
                  ? 'bg-accent font-semibold text-white'
                  : 'bg-pill'
            }`}
          >
            {pre
              ? 'Pre-order available'
              : effective.onOffer && effective.sectionTitle
                ? `${effective.sectionTitle} offer`
                : product.season || product.cat}
          </span>

          <h1 className="mb-[10px] text-[clamp(28px,4vw,38px)] font-medium leading-[1.15] tracking-[-0.02em]">
            {product.n}
          </h1>

          <div className="mb-[14px] flex flex-wrap items-baseline gap-2.5 text-[22px]">
            <b className={effective.onOffer ? 'font-bold text-accent' : 'font-semibold text-ink'}>
              {money(effective.price)}
            </b>
            {effective.onOffer && (
              <s className="text-[16px] text-mut">{money(effective.regularPrice)}</s>
            )}
          </div>

          {pre ? (
            <div className="mb-[18px] rounded-[10px] border border-l-[5px] border-accent bg-white px-[14px] py-3 text-mut">
              <b className="mb-[2px] block text-accent">Out of stock right now</b>
              {requiresUpload
                ? 'Upload a picture of the jersey you want, pick your size, and send your pre-order on WhatsApp.'
                : 'Pick your size, add your name and number if you like, then send your pre-order on WhatsApp.'}
            </div>
          ) : (
            <p className="mb-[20px] max-w-[30em] text-mut">
              Pick your size, then send your order on WhatsApp.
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
                    className={`min-w-[56px] rounded-[8px] text-[13.5px] font-medium ${
                      size === s ? 'z-on' : ''
                    }`}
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
            className="my-3 rounded-[10px] bg-accent px-4 py-[14px] text-[15px] font-bold text-white"
          >
            Please pick a size first.
          </div>

          <details className="my-[14px] border-y border-line py-[10px]">
            <summary className="cursor-pointer font-medium">
              Size chart (XS–3XL, chest &amp; length)
            </summary>
            <div className="mt-2.5 overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-line text-mut">
                    <th className="py-1.5 pr-4 font-semibold">Size</th>
                    <th className="py-1.5 pr-4 font-semibold">Chest</th>
                    <th className="py-1.5 font-semibold">Length</th>
                  </tr>
                </thead>
                <tbody>
                  {SIZE_CHART.map((row) => (
                    <tr key={row.size} className="border-b border-line/60 last:border-b-0">
                      <td className="py-1.5 pr-4 font-semibold text-ink">{row.size}</td>
                      <td className="py-1.5 pr-4 text-mut">{row.chest}</td>
                      <td className="py-1.5 text-mut">{row.length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>

          {/* Original checkbox customization UI */}
          {customizationAllowed && (
            <>
              <label
                htmlFor="cz"
                className="mb-[14px] mt-1 flex cursor-pointer items-start gap-3 rounded-[12px] border border-line bg-white p-[14px]"
              >
                <input
                  type="checkbox"
                  id="cz"
                  checked={customOn}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setCustomOn(checked);
                    if (checked) {
                      if (backImgUrl) go(1);
                      window.requestAnimationFrame(() =>
                        nmRef.current?.focus({ preventScroll: true })
                      );
                    }
                  }}
                  className="m-[2px_0_0] h-5 w-5 flex-none accent-[#8a0303]"
                />
                <span>
                  <b className="block font-semibold">Customize this jersey</b>
                  <small className="mt-[2px] block font-normal text-mut">
                    Add your name and number on the back (+{money(+settings.cb)}). Name only is{' '}
                    {money(+settings.cn)}.
                  </small>
                </span>
              </label>

              {customOn && (
                <div id="czf">
                  <label htmlFor="nm">Name and number on the back</label>
                  <div className="mb-4 grid grid-cols-[1fr_96px] gap-[10px]">
                    <input
                      ref={nmRef}
                      id="nm"
                      maxLength={14}
                      value={nm}
                      placeholder="Name"
                      aria-label="Name on back"
                      autoComplete="off"
                      onFocus={() => {
                        if (backImgUrl) go(1);
                      }}
                      onChange={(e) => setNm(e.target.value)}
                      className="m-0"
                    />
                    <input
                      id="no"
                      inputMode="numeric"
                      maxLength={2}
                      value={no}
                      placeholder="No."
                      aria-label="Number on back"
                      autoComplete="off"
                      onFocus={() => {
                        if (backImgUrl) go(1);
                      }}
                      onChange={(e) => setNo(e.target.value.replace(/\D/g, '').slice(0, 2))}
                      className="m-0 text-center"
                    />
                  </div>
                  <p className="mb-1 mt-[-2px] flex items-center gap-2 text-[13px] text-mut">
                    {kt.c && (
                      <i
                        className="h-[14px] w-[14px] flex-none rounded-full border border-[#0003]"
                        style={{ background: kt.c }}
                      />
                    )}
                    Lettering style: {kt.l}
                  </p>
                </div>
              )}
            </>
          )}

          {customFee > 0 && (
            <div className="mb-[14px] mt-[-4px] rounded-[10px] bg-bg px-[14px] py-[10px] text-[14px] text-mut">
              Jersey {money(effective.price)} + customization {money(customFee)} ={' '}
              <b className="text-ink">{money(effective.price + customFee)}</b> each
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

      <ProductRail
        items={more}
        title="You may also like"
        wish={wish}
        onToggleWish={onToggleWish}
      />
    </>
  );
}
