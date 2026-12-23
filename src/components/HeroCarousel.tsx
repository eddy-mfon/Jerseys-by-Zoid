import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HIMG } from '../data/assets';
import { money, ok } from '../lib/format';
import { Icon } from './Icons';
import { JerseyBackPrint } from './JerseyBackPrint';
import { Pic } from './Pic';
import type { Product, Settings } from '../types';

interface HeroCarouselProps {
  products: Product[];
  settings: Settings;
  onQuickSearch: (term: string) => void;
}

const SLIDE_COUNT = 5;

export function HeroCarousel({ products, settings, onQuickSearch }: HeroCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const scrollTimerRef = useRef<number | null>(null);
  const [cur, setCur] = useState(0);

  const newest = useMemo(() => {
    const findHome = (re: RegExp) =>
      products.find((p) => re.test(p.n) && /Home/.test(p.n) && ok(p));
    return [/Paris/, /Brighton/, /Bodo/].map(findHome).filter((p): p is Product => Boolean(p));
  }, [products]);

  const inStockCount = useMemo(() => products.filter(ok).length, [products]);

  const stop = useCallback(() => {
    if (timerRef.current != null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const go = useCallback((k: number) => {
    const next = (k + SLIDE_COUNT) % SLIDE_COUNT;
    setCur(next);
    const tr = trackRef.current;
    if (!tr) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    tr.scrollTo({
      left: tr.clientWidth * next,
      behavior: reduced ? 'auto' : 'smooth',
    });
  }, []);

  const play = useCallback(() => {
    stop();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    timerRef.current = window.setInterval(() => {
      setCur((prev) => {
        const next = (prev + 1) % SLIDE_COUNT;
        const tr = trackRef.current;
        if (tr) {
          tr.scrollTo({ left: tr.clientWidth * next, behavior: 'smooth' });
        }
        return next;
      });
    }, 5000);
  }, [stop]);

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
      setCur(k);
    }, 90);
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
    'relative flex min-h-[290px] min-w-0 flex-[0_0_100%] snap-center items-center justify-between gap-5 overflow-hidden px-[72px] pb-[66px] pt-[28px] max-[700px]:min-h-[310px] max-[700px]:flex-col max-[700px]:items-start max-[700px]:justify-center max-[700px]:px-[22px] max-[700px]:pb-[66px] max-[700px]:pt-6';

  return (
    <section
      className="relative mb-[22px] overflow-hidden rounded-[16px] bg-ink text-white"
      aria-roledescription="carousel"
      aria-label="zoid news"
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
        {/* Slide 1: Just landed */}
        <div className={`zhs-s1 ${slideBase}`}>
          <div className="relative z-[1] min-w-0 max-w-[520px]">
            <Eyebrow text="Just landed" />
            <h2 className="mb-[10px] mt-0 text-[clamp(24px,4.2vw,38px)] font-semibold leading-[1.08] text-white">
              PSG, Brighton and Bodø/Glimt are in
            </h2>
            <p className="mb-4 mt-0 text-[15.5px] leading-[1.5] text-[#e8e6e0]">
              Fresh home kits just dropped. Tap a jersey to pick your size.
            </p>
            <button
              type="button"
              onClick={() => onQuickSearch('Paris')}
              className="inline-block min-h-0 w-auto rounded-full border-0 bg-white px-[18px] py-[10px] font-semibold text-ink"
            >
              See new arrivals
            </button>
          </div>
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
        </div>

        {/* Slide 2: Welcome (text only — never paired with logo mark) */}
        <div className={`zhs-s2 ${slideBase}`}>
          <div className="relative z-[1] min-w-0 max-w-[520px]">
            <Eyebrow text="Welcome" />
            <h2 className="mb-[10px] mt-0 text-[clamp(24px,4.2vw,38px)] font-semibold leading-[1.08] text-white">
              We are zoid, your reliable jersey plug
            </h2>
            <p className="mb-4 mt-0 text-[15.5px] leading-[1.5] text-[#e8e6e0]">
              {inStockCount} jerseys from clubs and countries you love. Pick one, tap order, and we
              sort the rest on WhatsApp.
            </p>
          </div>
          <div
            className="relative z-[1] grid h-[156px] w-[156px] flex-none place-items-center rounded-full bg-[#ffffff12] shadow-[0_0_0_1px_#ffffff26,0_0_90px_#8a030399] max-[700px]:h-[92px] max-[700px]:w-[92px] max-[700px]:self-end"
            aria-hidden="true"
          >
            <Icon
              name="b"
              size={64}
              className="h-[64px] w-[64px] stroke-[1.3] text-white max-[700px]:h-[38px] max-[700px]:w-[38px]"
            />
          </div>
        </div>

        {/* Slide 3: Make it yours */}
        <div className={`zhs-s3 ${slideBase}`}>
          <div className="relative z-[1] min-w-0 max-w-[520px] max-[700px]:max-w-[56%]">
            <Eyebrow text="Make it yours" />
            <h2 className="mb-[10px] mt-0 text-[clamp(24px,4.2vw,38px)] font-semibold leading-[1.08] text-white">
              Put your name and number on it
            </h2>
            <p className="mb-4 mt-0 text-[15.5px] leading-[1.5] text-[#e8e6e0]">
              Add your name and number to any jersey for {money(+settings.cb)}. Name only is{' '}
              {money(+settings.cn)}.
            </p>
          </div>
          <div className="zbk" aria-hidden="true">
            <img src={HIMG.mb} alt="" />
            <JerseyBackPrint
              imageUrl={HIMG.mb}
              name="Treasure"
              number="19"
              kit={{ c: '#1c2c5b', f: 'Oswald', l: 'navy' }}
            />
          </div>
        </div>

        {/* Slide 4: Home and away */}
        <div
          className={`zhs-s4 ${slideBase} max-[700px]:!flex-row max-[700px]:flex-wrap max-[700px]:items-center max-[700px]:justify-center max-[700px]:gap-[6px_10px]`}
        >
          <div className="relative z-[1] grid min-w-0 flex-none place-items-center max-[700px]:order-1 max-[700px]:flex-[0_0_42%]">
            <img
              src={HIMG.la}
              alt="Away kit"
              className="h-[208px] w-auto -rotate-[8deg] drop-shadow-[0_14px_18px_#0007] max-[700px]:h-[132px]"
            />
          </div>
          <div className="relative z-[1] mx-auto min-w-0 max-w-[520px] text-center max-[700px]:order-2 max-[700px]:flex-[0_0_100%]">
            <Eyebrow text="Home and away" center />
            <h2 className="mb-[10px] mt-0 text-[clamp(24px,4.2vw,38px)] font-semibold leading-[1.08] text-white">
              Home and away, all in one place
            </h2>
            <p className="mb-4 mt-0 text-[15.5px] leading-[1.5] text-[#e8e6e0]">
              Every club has its home and away kits here. Tap below to see every away kit.
            </p>
            <button
              type="button"
              onClick={() => onQuickSearch('away')}
              className="inline-block min-h-0 w-auto rounded-full border-0 bg-white px-[18px] py-[10px] font-semibold text-ink"
            >
              Browse away kits
            </button>
          </div>
          <div className="relative z-[1] grid min-w-0 flex-none place-items-center max-[700px]:order-1 max-[700px]:flex-[0_0_42%]">
            <img
              src={HIMG.lh}
              alt="Home kit"
              className="h-[208px] w-auto rotate-[8deg] drop-shadow-[0_14px_18px_#0007] max-[700px]:h-[132px]"
            />
          </div>
        </div>

        {/* Slide 5: Delivery made simple */}
        <div className={`zhs-s5 ${slideBase}`}>
          <div className="relative z-[1] min-w-0 max-w-[520px]">
            <Eyebrow text="Delivery made simple" />
            <h2 className="mb-[10px] mt-0 text-[clamp(24px,4.2vw,38px)] font-semibold leading-[1.08] text-white">
              Doorstep or terminal pickup
            </h2>
            <p className="mb-4 mt-0 text-[15.5px] leading-[1.5] text-[#e8e6e0]">
              Direct delivery in Lagos, Ogun and Rivers (Port Harcourt). GUO terminal pickup
              nationwide for {money(+settings.pickLocal)}.
            </p>
          </div>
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
        </div>
      </div>

      {/* Bottom controls: single centered row [prev] [dots] [next] */}
      <div className="absolute bottom-3 left-0 right-0 z-[3] flex items-center justify-center gap-2">
        <button
          type="button"
          className="zhb-hit relative mx-[6px] grid h-[34px] min-h-0 w-[34px] flex-none place-items-center rounded-full border-0 bg-[#ffffffe6] p-0 text-ink hover:bg-white"
          onClick={() => {
            go(cur - 1);
            play();
          }}
          aria-label="Previous"
        >
          <Icon name="l" size={18} />
        </button>
        {Array.from({ length: SLIDE_COUNT }).map((_, k) => (
          <button
            key={k}
            type="button"
            aria-label={`Go to slide ${k + 1}`}
            onClick={() => {
              go(k);
              play();
            }}
            className={`dot-hit relative h-[9px] min-h-0 rounded-full border-0 p-0 transition-[0.25s] ${
              cur === k ? 'w-[26px] bg-white' : 'w-[9px] bg-[#ffffff66]'
            }`}
          />
        ))}
        <button
          type="button"
          className="zhb-hit relative mx-[6px] grid h-[34px] min-h-0 w-[34px] flex-none place-items-center rounded-full border-0 bg-[#ffffffe6] p-0 text-ink hover:bg-white"
          onClick={() => {
            go(cur + 1);
            play();
          }}
          aria-label="Next"
        >
          <Icon name="r" size={18} />
        </button>
      </div>
    </section>
  );
}
