import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HIMG } from '../data/assets';
import { navigateHash } from '../hooks/useHashRoute';
import { money, ok } from '../lib/format';
import { buildDefaultSlides } from '../lib/storefront';
import type { CarouselSlide, Product, Settings } from '../types';
import { Icon } from './Icons';
import { JerseyBackPrint } from './JerseyBackPrint';
import { Pic } from './Pic';

interface HeroCarouselProps {
  slides?: CarouselSlide[];
  products: Product[];
  settings: Settings;
  onQuickSearch: (term: string) => void;
  onJumpSection?: (sectionId: string) => void;
}

export function HeroCarousel({
  slides: propSlides,
  products,
  settings,
  onQuickSearch,
  onJumpSection,
}: HeroCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const scrollTimerRef = useRef<number | null>(null);
  const [cur, setCur] = useState(0);

  const visibleSlides = useMemo(() => {
    const base = propSlides && propSlides.length ? propSlides : buildDefaultSlides();
    return base.filter((s) => s.visible && (s.kind === 'card' || Boolean(s.desktopImg || s.mobileImg)));
  }, [propSlides]);

  const count = visibleSlides.length;

  useEffect(() => {
    if (cur >= count && count > 0) setCur(0);
  }, [cur, count]);

  const newest = useMemo(() => {
    const findHome = (re: RegExp) =>
      products.find((p) => re.test(p.n) && /Home/.test(p.n) && ok(p));
    return [/Paris/, /Brighton/, /Bodo/].map(findHome).filter((p): p is Product => Boolean(p));
  }, [products]);

  const stop = useCallback(() => {
    if (timerRef.current != null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const go = useCallback(
    (k: number) => {
      if (count <= 0) return;
      const next = (k + count) % count;
      setCur(next);
      const tr = trackRef.current;
      if (!tr) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      tr.scrollTo({
        left: tr.clientWidth * next,
        behavior: reduced ? 'auto' : 'smooth',
      });
    },
    [count]
  );

  const play = useCallback(() => {
    stop();
    if (count < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    timerRef.current = window.setInterval(() => {
      setCur((prev) => {
        const next = (prev + 1) % count;
        const tr = trackRef.current;
        if (tr) {
          tr.scrollTo({ left: tr.clientWidth * next, behavior: 'smooth' });
        }
        return next;
      });
    }, 5500);
  }, [count, stop]);

  useEffect(() => {
    play();
    return () => {
      stop();
      if (scrollTimerRef.current != null) window.clearTimeout(scrollTimerRef.current);
    };
  }, [play, stop]);

  const onScroll = () => {
    if (scrollTimerRef.current != null) window.clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = window.setTimeout(() => {
      const tr = trackRef.current;
      if (!tr || !tr.clientWidth) return;
      const k = Math.round(tr.scrollLeft / tr.clientWidth);
      setCur(Math.min(Math.max(0, k), Math.max(0, count - 1)));
    }, 90);
  };

  if (!count) return null;

  const activateSlideLink = (slide: CarouselSlide) => {
    if (!slide.linkType || !slide.linkTarget) return;
    if (slide.linkType === 'product') {
      navigateHash(`p${slide.linkTarget}`);
    } else if (slide.linkType === 'section') {
      if (onJumpSection) {
        onJumpSection(slide.linkTarget);
      } else {
        document.getElementById(slide.linkTarget)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else if (slide.linkType === 'search') {
      onQuickSearch(slide.linkTarget);
    }
  };

  const Eyebrow = ({ text, center = false }: { text: string; center?: boolean }) => (
    <small
      className={`mb-2 flex items-center gap-[7px] text-[12px] font-bold uppercase tracking-[0.1em] text-[#f3c4c4] ${
        center ? 'justify-center' : ''
      }`}
    >
      {text}
    </small>
  );

  const slideBase =
    'relative flex min-h-[290px] min-w-0 flex-[0_0_100%] snap-center items-center justify-between gap-5 overflow-hidden px-[72px] pb-[66px] pt-[28px] max-[700px]:min-h-[300px] max-[700px]:flex-col max-[700px]:items-start max-[700px]:justify-center max-[700px]:px-[22px] max-[700px]:pb-[66px] max-[700px]:pt-6';

  return (
    <section
      className="relative mb-[26px] overflow-hidden rounded-[16px] bg-ink text-white"
      aria-roledescription="carousel"
      aria-label="Storefront highlights"
    >
      <div
        ref={trackRef}
        id="zht"
        onScroll={onScroll}
        onPointerDown={stop}
        onTouchStart={stop}
        onPointerUp={play}
        onPointerCancel={play}
        onTouchEnd={play}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
      >
        {visibleSlides.map((slide) => {
          if (slide.kind === 'image') {
            const desktop = slide.desktopImg || slide.mobileImg || '';
            const mobile = slide.mobileImg || desktop;
            const clickable = Boolean(slide.linkType && slide.linkTarget);
            const imgContent = (
              <picture className="block w-full bg-ink">
                {mobile && <source media="(max-width: 700px)" srcSet={mobile} />}
                <img
                  src={desktop}
                  alt={slide.alt || slide.heading || 'Promotional banner'}
                  className="mx-auto block h-auto w-full object-contain"
                />
              </picture>
            );
            return (
              <div
                key={slide.id}
                className="relative flex min-w-0 flex-[0_0_100%] snap-center items-center justify-center bg-ink"
              >
                {clickable ? (
                  <button
                    type="button"
                    onClick={() => activateSlideLink(slide)}
                    aria-label={slide.alt || 'Open featured offer'}
                    className="block w-full min-h-0 rounded-none border-0 bg-transparent p-0 shadow-none hover:translate-y-0 hover:shadow-none active:scale-100"
                  >
                    {imgContent}
                  </button>
                ) : (
                  imgContent
                )}
              </div>
            );
          }

          const themeClass = `zhs-${slide.theme || 's1'}`;
          const art = slide.art || 'none';
          const bodyText =
            slide.id === 'slide-custom-print' && slide.body?.includes('club photo')
              ? `Add your name and number to any jersey for ${money(+settings.cb)}. Name only is ${money(+settings.cn)}.`
              : slide.id === 'slide-delivery' && !slide.body?.includes('₦')
                ? `Direct delivery in Lagos, Ogun and Rivers (Port Harcourt). GUO terminal pickup nationwide for ${money(+settings.pickLocal)}.`
                : slide.body || '';

          if (art === 'homeaway') {
            return (
              <div
                key={slide.id}
                className={`${themeClass} ${slideBase} max-[700px]:!flex-row max-[700px]:flex-wrap max-[700px]:items-center max-[700px]:justify-center max-[700px]:gap-[6px_10px]`}
              >
                <div className="relative z-[1] grid min-w-0 flex-none place-items-center max-[700px]:order-1 max-[700px]:flex-[0_0_42%]">
                  <img
                    src={HIMG.la}
                    alt="Away kit"
                    className="h-[208px] w-auto -rotate-[8deg] drop-shadow-[0_14px_18px_#0007] max-[700px]:h-[132px]"
                  />
                </div>
                <div className="relative z-[1] mx-auto min-w-0 max-w-[520px] text-center max-[700px]:order-2 max-[700px]:flex-[0_0_100%]">
                  {slide.eyebrow && <Eyebrow text={slide.eyebrow} center />}
                  <h2 className="mb-[10px] mt-0 text-[clamp(24px,4.2vw,38px)] font-semibold leading-[1.08] text-white">
                    {slide.heading}
                  </h2>
                  {bodyText && (
                    <p className="mb-4 mt-0 text-[15.5px] leading-[1.5] text-[#e8e6e0]">
                      {bodyText}
                    </p>
                  )}
                  {slide.buttonText && slide.linkType && slide.linkTarget && (
                    <button
                      type="button"
                      onClick={() => activateSlideLink(slide)}
                      className="inline-block min-h-0 w-auto rounded-full border-0 bg-white px-[18px] py-[10px] font-semibold text-ink"
                    >
                      {slide.buttonText}
                    </button>
                  )}
                </div>
                <div className="relative z-[1] grid min-w-0 flex-none place-items-center max-[700px]:order-1 max-[700px]:flex-[0_0_42%]">
                  <img
                    src={HIMG.lh}
                    alt="Home kit"
                    className="h-[208px] w-auto rotate-[8deg] drop-shadow-[0_14px_18px_#0007] max-[700px]:h-[132px]"
                  />
                </div>
              </div>
            );
          }

          return (
            <div key={slide.id} className={`${themeClass} ${slideBase}`}>
              <div
                className={`relative z-[1] min-w-0 max-w-[520px] ${
                  art === 'custom' ? 'max-[700px]:max-w-[56%]' : ''
                }`}
              >
                {slide.eyebrow && <Eyebrow text={slide.eyebrow} />}
                <h2 className="mb-[10px] mt-0 text-[clamp(24px,4.2vw,38px)] font-semibold leading-[1.08] text-white">
                  {slide.heading}
                </h2>
                {bodyText && (
                  <p className="mb-4 mt-0 text-[15.5px] leading-[1.5] text-[#e8e6e0]">
                    {bodyText}
                  </p>
                )}
                {slide.buttonText && slide.linkType && slide.linkTarget && (
                  <button
                    type="button"
                    onClick={() => activateSlideLink(slide)}
                    className="inline-block min-h-0 w-auto rounded-full border-0 bg-white px-[18px] py-[10px] font-semibold text-ink"
                  >
                    {slide.buttonText}
                  </button>
                )}
              </div>

              {art === 'newest' && (
                <div className="relative z-[1] flex min-w-0 flex-none gap-[10px]">
                  {newest.map((p) => (
                    <Pic
                      key={p.id}
                      product={p}
                      index={0}
                      className="!aspect-[1/1.1] !w-[96px] !rounded-[12px] !bg-bg max-[700px]:!w-[76px]"
                    />
                  ))}
                </div>
              )}

              {art === 'custom' && (
                <div className="zbk" aria-hidden="true">
                  <img src={HIMG.mb} alt="" />
                  <JerseyBackPrint
                    imageUrl={HIMG.mb}
                    name="Treasure"
                    number="19"
                    kit={{ c: '#1c2c5b', f: 'Oswald', l: 'navy' }}
                  />
                </div>
              )}

              {art === 'delivery' && (
                <div
                  className="relative z-[1] grid h-[156px] w-[156px] flex-none place-items-center rounded-full bg-[#ffffff12] shadow-[0_0_0_1px_#ffffff26,0_0_90px_#8a030399] max-[700px]:h-[92px] max-[700px]:w-[92px] max-[700px]:self-end"
                  aria-hidden="true"
                >
                  <Icon
                    name="t"
                    size={84}
                    className="h-[84px] w-[84px] stroke-[1.2] text-white max-[700px]:h-[50px] max-[700px]:w-[50px]"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <div className="absolute bottom-3 left-0 right-0 z-[3] flex items-center justify-center gap-2">
          <button
            type="button"
            className="zhb-hit relative mx-[6px] grid h-[34px] min-h-0 w-[34px] flex-none place-items-center rounded-full border-0 bg-[#00000080] p-0 text-white backdrop-blur-sm hover:bg-black/90"
            onClick={() => {
              go(cur - 1);
              play();
            }}
            aria-label="Previous slide"
          >
            <Icon name="l" size={18} />
          </button>
          {visibleSlides.map((s, k) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Go to slide ${k + 1}`}
              onClick={() => {
                go(k);
                play();
              }}
              className={`dot-hit relative h-[9px] min-h-0 rounded-full border-0 p-0 shadow-sm transition-[0.25s] ${
                cur === k ? 'w-[26px] bg-white' : 'w-[9px] bg-[#ffffff88]'
              }`}
            />
          ))}
          <button
            type="button"
            className="zhb-hit relative mx-[6px] grid h-[34px] min-h-0 w-[34px] flex-none place-items-center rounded-full border-0 bg-[#00000080] p-0 text-white backdrop-blur-sm hover:bg-black/90"
            onClick={() => {
              go(cur + 1);
              play();
            }}
            aria-label="Next slide"
          >
            <Icon name="r" size={18} />
          </button>
        </div>
      )}
    </section>
  );
}
