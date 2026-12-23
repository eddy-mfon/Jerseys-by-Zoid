import { getShirtBounds, type ShirtBounds } from '../data/shirtBounds';
import type { Kit } from '../types';

/**
 * Single shared lettering layout math for BOTH the DOM (`JerseyBackPrint`)
 * and the saved PNG delivery card (`cardImg.ts`).
 *
 * Rules:
 * - Sized and positioned relative to the SHIRT in each photo, not the image box or screen.
 * - Name: across the upper back, max 75% of the torso width, letter height ~25% of number height.
 * - Number: centered below the name, height ~30% of shirt height (collar to hem).
 * - Long names shrink to fit (never overflow or wrap).
 * - Plain white Man United lettering has NO outline and NO heavy shadow.
 */

export interface PrintRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface JerseyPrintGeometry {
  /** Normalized to the rendered image box [0..1] */
  centerX: number;
  torsoWidth: number;
  shirtHeight: number;
  /** Name box (top-left + max width + target cap height) in image [0..1] */
  nameMaxWidth: number;
  nameFontSize: number;
  nameCenterY: number;
  /** Number box (center X + top + cap height) in image [0..1] */
  numberFontSize: number;
  numberCenterY: number;
  /** Explicit ratio of image box for the contained image inside a container */
  imageAspect: number;
}

/** Aspect ratio helper for rendering an image with `object-fit: contain` math. */
export function getContainedRect(
  containerW: number,
  containerH: number,
  imageW: number,
  imageH: number
): PrintRect {
  if (containerW <= 0 || containerH <= 0 || imageW <= 0 || imageH <= 0) {
    return { x: 0, y: 0, width: containerW, height: containerH };
  }
  const scale = Math.min(containerW / imageW, containerH / imageH);
  const width = imageW * scale;
  const height = imageH * scale;
  return {
    x: (containerW - width) / 2,
    y: (containerH - height) / 2,
    width,
    height,
  };
}

/** Computes shirt-relative pixel coordinates inside a rendered image rect (`rect`). */
export function computePrintPixels(
  rect: PrintRect,
  bounds: ShirtBounds,
  hasName: boolean,
  hasNumber: boolean
): {
  centerX: number;
  nameMaxWidth: number;
  nameFontSize: number;
  nameCenterY: number;
  numberFontSize: number;
  numberCenterY: number;
  torsoWidth: number;
  shirtHeight: number;
} {
  const shirtTop = rect.y + bounds.top * rect.height;
  const shirtBottom = rect.y + bounds.bottom * rect.height;
  const shirtHeight = Math.max(1, shirtBottom - shirtTop);

  const torsoLeft = rect.x + bounds.torsoLeft * rect.width;
  const torsoRight = rect.x + bounds.torsoRight * rect.width;
  const torsoWidth = Math.max(1, torsoRight - torsoLeft);
  const centerX = (torsoLeft + torsoRight) / 2;

  // Number cap height ≈ 30% of shirt height (collar to hem).
  // Condensed uppercase display fonts (Bebas Neue, Oswald, Anton, Teko, Barlow Condensed)
  // have cap height ≈ 0.72–0.78 of CSS font-size; using 0.74 makes rendered glyphs match 30% visually.
  const capRatio = 0.74;
  const numberCapH = shirtHeight * 0.30;
  const numberFontSize = numberCapH / capRatio;

  // Name letter height ≈ 25% of number height, max width = 75% of torso width.
  const nameCapH = numberCapH * 0.25;
  const nameFontSize = nameCapH / capRatio;
  const nameMaxWidth = torsoWidth * 0.75;

  const nameTopRatio = bounds.nameTopRatio ?? 0.165;
  const numberGapRatio = bounds.numberGapRatio ?? 0.04;

  const nameTop = shirtTop + shirtHeight * nameTopRatio;
  const nameCenterY = nameTop + nameCapH / 2;

  const numberTop = hasName
    ? nameTop + nameCapH + shirtHeight * numberGapRatio
    : shirtTop + shirtHeight * (nameTopRatio + 0.04);
  const numberCenterY = hasNumber ? numberTop + numberCapH / 2 : numberTop;

  return {
    centerX,
    nameMaxWidth,
    nameFontSize,
    nameCenterY,
    numberFontSize,
    numberCenterY,
    torsoWidth,
    shirtHeight,
  };
}

export function getPrintFontWeight(fontFamily: string): number {
  return fontFamily === 'Anton' || fontFamily === 'Bebas Neue' ? 400 : 600;
}

export function getPrintColor(kit: Kit, isLightShirt?: boolean): string {
  if (kit.c) return kit.c;
  return isLightShirt ? '#1c211e' : '#ffffff';
}

/**
 * Draws the jersey back print onto an HTML5 canvas inside the exact `imageRect`
 * where the jersey image was drawn (using the exact same `computePrintPixels` math as DOM).
 */
export function drawJerseyBackPrintOnCanvas(
  ctx: CanvasRenderingContext2D,
  imageRect: PrintRect,
  imageUrl: string | undefined,
  name: string,
  number: string,
  kit: Kit,
  isLightShirt?: boolean,
  explicitBounds?: ShirtBounds
): void {
  const cleanName = name.trim().toUpperCase();
  const cleanNum = number.trim();
  if (!cleanName && !cleanNum) return;

  const bounds = explicitBounds || getShirtBounds(imageUrl);
  const px = computePrintPixels(imageRect, bounds, Boolean(cleanName), Boolean(cleanNum));
  const color = getPrintColor(kit, isLightShirt);
  const weight = getPrintFontWeight(kit.f);
  const fontStack = `"${kit.f}", Inter, Arial, sans-serif`;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;

  // Clip strictly inside the torso width so lettering can never spill onto sleeves
  ctx.beginPath();
  ctx.rect(
    px.centerX - px.torsoWidth / 2,
    imageRect.y + bounds.top * imageRect.height,
    px.torsoWidth,
    px.shirtHeight
  );
  ctx.clip();

  // Only apply outline when the kit explicitly specifies one (never on Man United / plain white!)
  const hasOutline = Boolean(kit.o);

  const drawTextWithOptionalOutline = (text: string, x: number, y: number, fontSize: number, maxWidth: number) => {
    ctx.font = `${weight} ${fontSize}px ${fontStack}`;
    // Shrink font size proportionally when text exceeds maxWidth (no horizontal squashing, no wrapping)
    const measured = ctx.measureText(text).width;
    let finalSize = fontSize;
    if (measured > maxWidth && measured > 0) {
      finalSize = fontSize * (maxWidth / measured);
      ctx.font = `${weight} ${finalSize}px ${fontStack}`;
    }
    if (hasOutline && kit.o) {
      ctx.lineWidth = Math.max(1, finalSize * 0.06);
      ctx.strokeStyle = kit.o;
      ctx.lineJoin = 'round';
      ctx.strokeText(text, x, y);
    }
    ctx.fillText(text, x, y);
  };

  if (cleanName) {
    drawTextWithOptionalOutline(cleanName, px.centerX, px.nameCenterY, px.nameFontSize, px.nameMaxWidth);
  }
  if (cleanNum) {
    drawTextWithOptionalOutline(cleanNum, px.centerX, px.numberCenterY, px.numberFontSize, px.torsoWidth * 0.85);
  }

  ctx.restore();
}
