import { useLayoutEffect, useRef, useState } from 'react';
import { getShirtBounds, type ShirtBounds } from '../data/shirtBounds';
import {
  computePrintPixels,
  getContainedRect,
  getPrintColor,
  getPrintFontWeight,
} from '../lib/jerseyPrint';
import type { Kit } from '../types';

export const SILHOUETTE_BOUNDS: ShirtBounds = {
  width: 100,
  height: 110,
  top: 0.08,
  bottom: 0.99,
  torsoLeft: 0.24,
  torsoRight: 0.76,
  nameTopRatio: 0.21,
  numberGapRatio: 0.045,
};

export function JerseySilhouetteSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 110"
      className={`h-[84%] w-[84%] drop-shadow-[0_6px_12px_rgba(28,33,30,0.12)] ${className}`}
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
  );
}

interface JerseyBackPrintProps {
  imageUrl?: string;
  name: string;
  number: string;
  kit: Kit;
  isLightShirt?: boolean;
  bounds?: ShirtBounds;
  id?: string;
}

/**
 * Single shared jersey back-print component.
 *
 * Uses the exact same `getContainedRect` + `computePrintPixels` geometry as `cardImg.ts`,
 * measuring the actual rendered container box and auto-shrinking long names to stay
 * strictly within 75% of the shirt's torso width (never overflowing or wrapping).
 */
export function JerseyBackPrint({
  imageUrl,
  name,
  number,
  kit,
  isLightShirt,
  bounds: explicitBounds,
  id,
}: JerseyBackPrintProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLSpanElement>(null);
  const numRef = useRef<HTMLSpanElement>(null);

  const [box, setBox] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [nameScale, setNameScale] = useState(1);
  const [numScale, setNumScale] = useState(1);

  const cleanName = name.trim().toUpperCase();
  const cleanNum = number.trim();
  const bounds = explicitBounds || getShirtBounds(imageUrl);

  // Track exact rendered container box (handles responsive mobile/desktop resizes)
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;

    const measure = () => {
      const r = el.getBoundingClientRect();
      setBox((prev) =>
        Math.abs(prev.w - r.width) < 0.5 && Math.abs(prev.h - r.height) < 0.5
          ? prev
          : { w: r.width, h: r.height }
      );
    };

    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const imageRect = getContainedRect(box.w, box.h, bounds.width, bounds.height);
  const px = computePrintPixels(imageRect, bounds, Boolean(cleanName), Boolean(cleanNum));

  // Auto-shrink long names & wide numbers to strictly fit inside torso width
  useLayoutEffect(() => {
    if (!box.w || !box.h) return;

    const fit = (
      el: HTMLSpanElement | null,
      maxW: number,
      setter: (v: number) => void
    ) => {
      if (!el || maxW <= 0) {
        setter(1);
        return;
      }
      // Measure unscaled natural width at base font size
      const prevTransform = el.style.transform;
      el.style.transform = 'translate(-50%, -50%) scale(1)';
      const naturalW = el.scrollWidth || el.getBoundingClientRect().width;
      el.style.transform = prevTransform;
      const next = naturalW > maxW ? Math.max(0.25, maxW / naturalW) : 1;
      setter(next);
    };

    fit(nameRef.current, px.nameMaxWidth, setNameScale);
    fit(numRef.current, px.torsoWidth * 0.85, setNumScale);
  }, [box.w, box.h, cleanName, cleanNum, px.nameMaxWidth, px.torsoWidth, px.nameFontSize, px.numberFontSize, kit.f]);

  // Also re-fit once web fonts finish loading
  useLayoutEffect(() => {
    if (typeof document === 'undefined' || !('fonts' in document)) return;
    let active = true;
    document.fonts.ready.then(() => {
      if (!active || !nameRef.current) return;
      const el = nameRef.current;
      const prev = el.style.transform;
      el.style.transform = 'translate(-50%, -50%) scale(1)';
      const naturalW = el.scrollWidth || el.getBoundingClientRect().width;
      el.style.transform = prev;
      if (px.nameMaxWidth > 0 && naturalW > 0) {
        setNameScale(naturalW > px.nameMaxWidth ? Math.max(0.25, px.nameMaxWidth / naturalW) : 1);
      }
    });
    return () => {
      active = false;
    };
  }, [cleanName, kit.f, px.nameMaxWidth]);

  const color = getPrintColor(kit, isLightShirt);
  const weight = getPrintFontWeight(kit.f);
  const fontFamily = `'${kit.f}', Inter, Arial, sans-serif`;

  // Outline ONLY when kit explicitly defines one (plain white Man United has NO outline or shadow!)
  const textShadow = kit.o
    ? `1px 1px 0 ${kit.o}, -1px -1px 0 ${kit.o}, 1px -1px 0 ${kit.o}, -1px 1px 0 ${kit.o}`
    : 'none';

  return (
    <div
      ref={wrapRef}
      id={id}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[1] overflow-hidden select-none"
    >
      {box.w > 0 && (cleanName || cleanNum) && (
        <>
          {cleanName && (
            <span
              ref={nameRef}
              style={{
                position: 'absolute',
                left: `${px.centerX}px`,
                top: `${px.nameCenterY}px`,
                transform: `translate(-50%, -50%) scale(${nameScale})`,
                transformOrigin: 'center center',
                fontFamily,
                fontWeight: weight,
                fontSize: `${px.nameFontSize}px`,
                lineHeight: 1,
                letterSpacing: '0.03em',
                color,
                textShadow,
                whiteSpace: 'nowrap',
                textTransform: 'uppercase',
              }}
            >
              {cleanName}
            </span>
          )}
          {cleanNum && (
            <span
              ref={numRef}
              style={{
                position: 'absolute',
                left: `${px.centerX}px`,
                top: `${px.numberCenterY}px`,
                transform: `translate(-50%, -50%) scale(${numScale})`,
                transformOrigin: 'center center',
                fontFamily,
                fontWeight: weight,
                fontSize: `${px.numberFontSize}px`,
                lineHeight: 1,
                letterSpacing: '0.02em',
                color,
                textShadow,
                whiteSpace: 'nowrap',
              }}
            >
              {cleanNum}
            </span>
          )}
        </>
      )}
    </div>
  );
}
