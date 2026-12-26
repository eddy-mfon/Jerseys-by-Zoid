import { LOGOP } from '../data/catalog';
import { destOf, modeName } from './delivery';
import { imgSrc, money } from './format';
import { drawJerseyBackPrintOnCanvas, getContainedRect } from './jerseyPrint';
import { kit } from './kits';
import { calculateOrderTotals, cfee, lineProductTotal, nn, unitPriceForLine } from './pricing';
import type { CartLine, CheckoutDraft, Product, Settings, StorefrontSection } from '../types';

/** Word-wraps text cleanly so long names/addresses never overflow or get cut off on the PNG card. */
function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const raw = String(text || '').trim();
  if (!raw) return [''];
  const words = raw.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
    } else {
      if (line) lines.push(line);
      // Break overly long unbroken tokens (e.g. email or long URL)
      if (ctx.measureText(word).width > maxWidth) {
        let chunk = '';
        for (const ch of word) {
          if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        line = chunk;
      } else {
        line = word;
      }
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Draws a dark jersey silhouette onto a canvas box for out-of-stock customized items with no photo. */
function drawJerseySilhouetteOnCanvas(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  size: number
): void {
  if (typeof Path2D === 'undefined') return;
  const pad = size * 0.08;
  const inner = size - pad * 2;
  const scale = Math.min(inner / 100, inner / 110);
  const ox = bx + (size - 100 * scale) / 2;
  const oy = by + (size - 110 * scale) / 2;

  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#1c211e';
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 1.2;
  const body = new Path2D('M35 8 15 18 2 40l14 8 8-10v62h52V38l8 10 14-8L85 18 65 8Q50 24 35 8Z');
  ctx.fill(body);
  ctx.stroke(body);
  ctx.strokeStyle = '#8a0303';
  ctx.lineWidth = 3;
  ctx.stroke(new Path2D('M35 8Q50 22 65 8'));
  ctx.restore();
}

const SILHOUETTE_BOUNDS = {
  width: 100,
  height: 110,
  top: 0.08,
  bottom: 0.99,
  torsoLeft: 0.24,
  torsoRight: 0.76,
  nameTopRatio: 0.21,
  numberGapRatio: 0.045,
};

export async function generateCardImg(
  no: string,
  snap: CartLine[],
  d: CheckoutDraft,
  fee: number,
  _total: number,
  products: Product[],
  settings: Settings,
  sections?: StorefrontSection[]
): Promise<string> {
  const getP = (c: CartLine): Product => products.find((p) => p.id === c.id)!;
  const totals = calculateOrderTotals(snap, products, settings, fee, sections);

  // Measure with an offscreen context first so canvas height fits every wrapped line accurately
  const measureCv = document.createElement('canvas');
  const mctx = measureCv.getContext('2d')!;
  const W = 900;
  const PAD = 64;
  const VALUE_X = 230;
  const VALUE_MAX_W = W - PAD - VALUE_X;
  const F = (w: number, s: number) => `${w} ${s}px Inter,Arial,sans-serif`;

  const infoRows: Array<[string, string]> = [
    ['Name', d.n || ''],
    ['Phone', d.ph || ''],
    [d.m === 'pick' ? 'Pickup at' : 'Deliver to', destOf(d)],
  ];
  mctx.font = F(500, 21);
  const infoHeights = infoRows.map(([, val]) => {
    const lines = wrapLines(mctx, val, VALUE_MAX_W);
    return Math.max(1, lines.length) * 30 + 16;
  });
  const infoTotalH = infoHeights.reduce((a, b) => a + b, 0);

  const itemHeights = snap.map((c) => (c.x ? 184 : 112));
  const itemsTotalH = itemHeights.reduce((a, b) => a + b, 0);

  const summaryRows = totals.customTotal > 0 ? 3 : 2;
  const H = 160 + 40 + infoTotalH + 40 + itemsTotalH + 34 + summaryRows * 42 + 82 + 80;

  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const x = cv.getContext('2d')!;

  const rr = (a: number, b: number, w: number, h: number, r: number, f: string) => {
    x.beginPath();
    if (x.roundRect) {
      x.roundRect(a, b, w, h, r);
    } else {
      x.rect(a, b, w, h);
    }
    x.fillStyle = f;
    x.fill();
  };

  const t = (
    s: string,
    a: number,
    b: number,
    f: string,
    c: string,
    al: CanvasTextAlign = 'left'
  ) => {
    x.font = f;
    x.fillStyle = c;
    x.textAlign = al;
    x.fillText(s, a, b);
  };

  const ln = (y: number) => {
    x.save();
    x.setLineDash([8, 8]);
    x.strokeStyle = '#b9b4a8';
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(PAD, y);
    x.lineTo(W - PAD, y);
    x.stroke();
    x.restore();
  };

  // Load jersey-only images: back (1) when customized, front (0) otherwise
  const ims = await Promise.all(
    snap.map(
      (c) =>
        new Promise<{ img: HTMLImageElement | null; url: string }>((resolve) => {
          const u = c.customImg || imgSrc(getP(c), c.x ? 1 : 0);
          if (!u) return resolve({ img: null, url: '' });
          const i = new Image();
          i.onload = () => resolve({ img: i, url: u });
          i.onerror = () => resolve({ img: null, url: u });
          i.src = u;
        })
    )
  );

  // Wait for Google display fonts so canvas lettering matches DOM preview accurately
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font loading failures
    }
  }

  rr(0, 0, W, H, 0, '#f4f2ee');
  rr(30, 30, W - 60, H - 60, 24, '#fff');

  // Header: LOGO ONLY (never paired with "zoid" text!)
  if (typeof Path2D !== 'undefined') {
    x.save();
    x.translate(PAD, 60);
    const scale = 58 / 72;
    x.scale(scale, scale);
    x.fillStyle = '#1c211e';
    x.fill(new Path2D(LOGOP), 'evenodd');
    x.restore();
  }
  const hasPreOrder = snap.some((c) => Boolean(c.pre));
  if (hasPreOrder) {
    rr(W - PAD - 230, 56, 108, 28, 14, '#8a0303');
    t('PRE-ORDER', W - PAD - 176, 75, F(700, 12), '#ffffff', 'center');
  }
  t('DELIVERY CARD', W - PAD, 82, F(600, 17), '#6b6e68', 'right');
  t(`Order ${no}`, W - PAD, 114, F(700, 26), '#8a0303', 'right');

  let y = 148;
  ln(y);
  y += 38;

  // Customer info rows (wrapped cleanly)
  infoRows.forEach(([label, val], idx) => {
    t(label, PAD, y, F(500, 18), '#6b6e68');
    x.font = F(500, 21);
    x.fillStyle = '#1c211e';
    x.textAlign = 'left';
    const lines = wrapLines(x, val, VALUE_MAX_W);
    lines.forEach((line, li) => {
      x.fillText(line, VALUE_X, y + li * 30);
    });
    y += infoHeights[idx];
  });

  ln(y + 4);
  y += 30;

  // Items with shared shirt-relative back print and explicit product price + customisation fee
  snap.forEach((c, i) => {
    const cu = Boolean(c.x);
    const S = cu ? 148 : 88;
    const rh = itemHeights[i];
    const pp = getP(c);
    rr(PAD, y, S, S, 12, '#ebe8e1');

    const loaded = ims[i];
    const imageRect = loaded.img
      ? getContainedRect(S, S, loaded.img.width, loaded.img.height)
      : { x: 0, y: 0, width: S, height: S };

    if (loaded.img) {
      x.save();
      x.globalCompositeOperation = c.customImg ? 'source-over' : 'multiply';
      x.drawImage(
        loaded.img,
        PAD + imageRect.x,
        y + imageRect.y,
        imageRect.width,
        imageRect.height
      );
      x.restore();
    } else if (cu) {
      drawJerseySilhouetteOnCanvas(x, PAD, y, S);
    }

    if (cu) {
      const [nm, num] = nn(c);
      const useSilhouette = !loaded.img;
      const silRect = useSilhouette
        ? {
            x: PAD + S * 0.08 + (S * 0.84 - 100 * Math.min((S * 0.84) / 100, (S * 0.84) / 110)) / 2,
            y: y + S * 0.08 + (S * 0.84 - 110 * Math.min((S * 0.84) / 100, (S * 0.84) / 110)) / 2,
            width: 100 * Math.min((S * 0.84) / 100, (S * 0.84) / 110),
            height: 110 * Math.min((S * 0.84) / 100, (S * 0.84) / 110),
          }
        : {
            x: PAD + imageRect.x,
            y: y + imageRect.y,
            width: imageRect.width,
            height: imageRect.height,
          };
      drawJerseyBackPrintOnCanvas(
        x,
        silRect,
        useSilhouette ? undefined : loaded.url || undefined,
        nm,
        num,
        kit(pp),
        useSilhouette ? false : Boolean(pp.lt),
        useSilhouette ? SILHOUETTE_BOUNDS : undefined
      );
    }

    const tx = PAD + S + 24;
    const prodAmt = lineProductTotal(c, products, sections);
    const unitAmt = unitPriceForLine(c, products, sections);
    const custEach = cfee(c, settings);
    const custAmt = c.qty * custEach;

    x.font = F(600, 21);
    x.fillStyle = '#1c211e';
    x.textAlign = 'left';
    const nameLines = wrapLines(x, pp.n, W - PAD - tx - 180);
    t(nameLines[0] || pp.n, tx, y + 30, F(600, 21), '#1c211e');
    t(
      `Size ${c.size} · Qty ${c.qty}${c.pre ? ' · Pre-order' : ''}`,
      tx,
      y + 58,
      F(400, 17),
      c.pre ? '#8a0303' : '#6b6e68'
    );
    t(`Product: ${money(unitAmt)} × ${c.qty}`, tx, y + 84, F(400, 17), '#6b6e68');

    // Right column: explicit line amounts
    t(money(prodAmt), W - PAD, y + 30, F(600, 20), '#1c211e', 'right');
    if (cu) {
      t(`Custom: ${c.x}`, tx, y + 114, F(600, 17), '#8a0303');
      t(`+${money(custEach)} × ${c.qty}`, tx, y + 140, F(400, 17), '#6b6e68');
      t(`+${money(custAmt)}`, W - PAD, y + 114, F(600, 18), '#8a0303', 'right');
    }

    y += rh;
  });

  ln(y);
  y += 38;

  // Explicit totals block — ALWAYS sums to Total
  t('Product price', PAD, y, F(500, 20), '#6b6e68');
  t(money(totals.productTotal), W - PAD, y, F(600, 21), '#1c211e', 'right');
  y += 42;

  if (totals.customTotal > 0) {
    t('Customisation fee', PAD, y, F(500, 20), '#6b6e68');
    t(money(totals.customTotal), W - PAD, y, F(600, 21), '#1c211e', 'right');
    y += 42;
  }

  t(modeName(d), PAD, y, F(500, 20), '#6b6e68');
  t(money(totals.deliveryFee), W - PAD, y, F(600, 21), '#1c211e', 'right');
  y += 58;

  t('Total', PAD, y, F(700, 28), '#1c211e');
  t(money(totals.total), W - PAD, y + 4, F(800, 40), '#8a0303', 'right');
  y += 62;

  t(
    `Send this card to +${settings.phone} on WhatsApp`,
    W / 2,
    y,
    F(500, 17),
    '#6b6e68',
    'center'
  );

  return cv.toDataURL('image/png');
}

/**
 * Generates the limited-detail SUPPLIER delivery card PNG.
 * Strictly includes ONLY:
 * - Zoid logo mark + Order number
 * - Destination location (where the parcel is going)
 * - For each jersey: jersey image (with live back print if customized), jersey name, size/qty,
 *   and customization name/number (if any).
 * Never includes prices, fees, totals, customer email, or customer phone.
 */
export async function generateSupplierCardImg(
  no: string,
  snap: CartLine[],
  destination: string,
  products: Product[],
  modeLabel?: string
): Promise<string> {
  const getP = (c: CartLine): Product | undefined => products.find((p) => p.id === c.id);

  const measureCv = document.createElement('canvas');
  const mctx = measureCv.getContext('2d')!;
  const W = 900;
  const PAD = 64;
  const VALUE_X = 230;
  const VALUE_MAX_W = W - PAD - VALUE_X;
  const F = (w: number, s: number) => `${w} ${s}px Inter,Arial,sans-serif`;

  const locValue = destination || 'Confirm on WhatsApp';
  mctx.font = F(600, 21);
  const locLines = wrapLines(mctx, locValue, VALUE_MAX_W);
  const locHeight = Math.max(1, locLines.length) * 30 + (modeLabel ? 44 : 18);

  const itemHeights = snap.map((c) => (c.x ? 210 : 148));
  const itemsTotalH = itemHeights.reduce((a, b) => a + b, 0);

  const H = 160 + 36 + locHeight + 44 + itemsTotalH + 74;

  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const x = cv.getContext('2d')!;

  const rr = (a: number, b: number, w: number, h: number, r: number, f: string) => {
    x.beginPath();
    if (x.roundRect) {
      x.roundRect(a, b, w, h, r);
    } else {
      x.rect(a, b, w, h);
    }
    x.fillStyle = f;
    x.fill();
  };

  const t = (
    s: string,
    a: number,
    b: number,
    f: string,
    c: string,
    al: CanvasTextAlign = 'left'
  ) => {
    x.font = f;
    x.fillStyle = c;
    x.textAlign = al;
    x.fillText(s, a, b);
  };

  const ln = (y: number) => {
    x.save();
    x.setLineDash([8, 8]);
    x.strokeStyle = '#b9b4a8';
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(PAD, y);
    x.lineTo(W - PAD, y);
    x.stroke();
    x.restore();
  };

  const ims = await Promise.all(
    snap.map(
      (c) =>
        new Promise<{ img: HTMLImageElement | null; url: string }>((resolve) => {
          const pp = getP(c);
          const u = c.customImg || (pp ? imgSrc(pp, c.x ? 1 : 0) : '');
          if (!u) return resolve({ img: null, url: '' });
          const i = new Image();
          i.onload = () => resolve({ img: i, url: u });
          i.onerror = () => resolve({ img: null, url: u });
          i.src = u;
        })
    )
  );

  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font loading failures
    }
  }

  rr(0, 0, W, H, 0, '#f4f2ee');
  rr(30, 30, W - 60, H - 60, 24, '#fff');

  if (typeof Path2D !== 'undefined') {
    x.save();
    x.translate(PAD, 60);
    const scale = 58 / 72;
    x.scale(scale, scale);
    x.fillStyle = '#1c211e';
    x.fill(new Path2D(LOGOP), 'evenodd');
    x.restore();
  }
  const hasPreOrder = snap.some((c) => Boolean(c.pre));
  if (hasPreOrder) {
    rr(W - PAD - 328, 59, 108, 26, 13, '#8a0303');
    t('PRE-ORDER', W - PAD - 274, 77, F(700, 12), '#ffffff', 'center');
  }
  t('SUPPLIER DISPATCH CARD', W - PAD, 82, F(600, 16), '#6b6e68', 'right');
  t(`Order ${no}`, W - PAD, 114, F(700, 26), '#8a0303', 'right');

  let y = 148;
  ln(y);
  y += 38;

  // Destination location ONLY
  t('Deliver to', PAD, y, F(500, 18), '#6b6e68');
  x.font = F(600, 21);
  x.fillStyle = '#1c211e';
  x.textAlign = 'left';
  locLines.forEach((line, li) => {
    x.fillText(line, VALUE_X, y + li * 30);
  });
  let nextY = y + locLines.length * 30;
  if (modeLabel) {
    t(modeLabel, VALUE_X, nextY + 4, F(500, 16), '#8a0303');
    nextY += 26;
  }
  y = nextY + 18;

  ln(y);
  y += 34;

  // Items — strictly jersey picture, name, size/qty, and customization name/number
  snap.forEach((c, i) => {
    const cu = Boolean(c.x);
    const S = cu ? 176 : 120;
    const rh = itemHeights[i];
    const pp = getP(c);
    rr(PAD, y, S, S, 14, '#ebe8e1');

    const loaded = ims[i];
    const imageRect = loaded.img
      ? getContainedRect(S, S, loaded.img.width, loaded.img.height)
      : { x: 0, y: 0, width: S, height: S };

    if (loaded.img) {
      x.save();
      x.globalCompositeOperation = c.customImg ? 'source-over' : 'multiply';
      x.drawImage(
        loaded.img,
        PAD + imageRect.x,
        y + imageRect.y,
        imageRect.width,
        imageRect.height
      );
      x.restore();
    } else if (cu) {
      drawJerseySilhouetteOnCanvas(x, PAD, y, S);
    }

    if (cu) {
      const [nm, num] = nn(c);
      const useSilhouette = !loaded.img;
      const silRect = useSilhouette
        ? {
            x: PAD + S * 0.08 + (S * 0.84 - 100 * Math.min((S * 0.84) / 100, (S * 0.84) / 110)) / 2,
            y: y + S * 0.08 + (S * 0.84 - 110 * Math.min((S * 0.84) / 100, (S * 0.84) / 110)) / 2,
            width: 100 * Math.min((S * 0.84) / 100, (S * 0.84) / 110),
            height: 110 * Math.min((S * 0.84) / 100, (S * 0.84) / 110),
          }
        : {
            x: PAD + imageRect.x,
            y: y + imageRect.y,
            width: imageRect.width,
            height: imageRect.height,
          };
      const printKit = pp ? kit(pp) : { c: '#ffffff', f: 'Oswald', l: 'club style' };
      drawJerseyBackPrintOnCanvas(
        x,
        silRect,
        useSilhouette ? undefined : loaded.url || undefined,
        nm,
        num,
        printKit,
        useSilhouette ? false : Boolean(pp?.lt),
        useSilhouette ? SILHOUETTE_BOUNDS : undefined
      );
    }

    const tx = PAD + S + 28;
    const title = pp ? pp.n : `Jersey #${c.id}`;
    const nameLines = wrapLines(x, title, W - PAD - tx);
    t(nameLines[0] || title, tx, y + 36, F(700, 23), '#1c211e');
    if (nameLines[1]) {
      t(nameLines[1], tx, y + 66, F(700, 23), '#1c211e');
    }
    const metaY = y + (nameLines[1] ? 102 : 72);
    t(
      `Size ${c.size}  ·  Qty ${c.qty}${c.pre ? '  ·  PRE-ORDER' : ''}`,
      tx,
      metaY,
      F(600, 19),
      c.pre ? '#8a0303' : '#6b6e68'
    );

    if (cu) {
      const [nm, num] = nn(c);
      rr(tx, metaY + 20, Math.min(W - PAD - tx, 380), 54, 12, '#fff3f3');
      t('CUSTOM PRINT', tx + 16, metaY + 41, F(700, 12), '#8a0303');
      const printLabel = [nm && nm.toUpperCase(), num && `#${num}`].filter(Boolean).join('  ');
      t(printLabel || c.x, tx + 16, metaY + 65, F(700, 19), '#1c211e');
    }

    y += rh;
  });

  ln(y);
  t('Prepare & dispatch jersey(s) to the location above.', W / 2, y + 40, F(500, 16), '#6b6e68', 'center');

  return cv.toDataURL('image/png');
}

/**
 * Generates the REVERSE SIDE (back of card) PNG displaying customization sampling & details.
 * Reuses the exact Zoid card visual style and `drawJerseyBackPrintOnCanvas` layout math.
 * Strictly price-free and free of customer phone/email so it is safe for both customers and suppliers.
 */
export async function generateCardBackImg(
  no: string,
  snap: CartLine[],
  destination: string,
  products: Product[],
  modeLabel?: string
): Promise<string> {
  const getP = (c: CartLine): Product | undefined => products.find((p) => p.id === c.id);
  const customItems = snap.filter((c) => Boolean(c.x));
  const plainItems = snap.filter((c) => !c.x);

  const measureCv = document.createElement('canvas');
  const mctx = measureCv.getContext('2d')!;
  const W = 900;
  const PAD = 64;
  const VALUE_X = 230;
  const VALUE_MAX_W = W - PAD - VALUE_X;
  const F = (w: number, s: number) => `${w} ${s}px Inter,Arial,sans-serif`;

  const locValue = destination || 'Confirm on WhatsApp';
  mctx.font = F(600, 20);
  const locLines = wrapLines(mctx, locValue, VALUE_MAX_W);
  const locHeight = Math.max(1, locLines.length) * 28 + (modeLabel ? 40 : 16);

  const customTotalH = customItems.length ? customItems.length * 250 : 120;
  const plainTotalH = plainItems.length ? 46 + plainItems.length * 32 : 0;
  const H = 160 + 36 + locHeight + 44 + customTotalH + plainTotalH + 86;

  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const x = cv.getContext('2d')!;

  const rr = (a: number, b: number, w: number, h: number, r: number, f: string) => {
    x.beginPath();
    if (x.roundRect) {
      x.roundRect(a, b, w, h, r);
    } else {
      x.rect(a, b, w, h);
    }
    x.fillStyle = f;
    x.fill();
  };

  const t = (
    s: string,
    a: number,
    b: number,
    f: string,
    c: string,
    al: CanvasTextAlign = 'left'
  ) => {
    x.font = f;
    x.fillStyle = c;
    x.textAlign = al;
    x.fillText(s, a, b);
  };

  const ln = (y: number) => {
    x.save();
    x.setLineDash([8, 8]);
    x.strokeStyle = '#b9b4a8';
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(PAD, y);
    x.lineTo(W - PAD, y);
    x.stroke();
    x.restore();
  };

  // For the back customization card, strictly prefer uploaded photo, then back jersey photo (slot 1).
  // Never overlay back printing onto a front photo (slot 0); fall back to dark silhouette instead.
  const ims = await Promise.all(
    customItems.map(
      (c) =>
        new Promise<{ img: HTMLImageElement | null; url: string }>((resolve) => {
          const pp = getP(c);
          const u = c.customImg || (pp ? imgSrc(pp, 1) : '');
          if (!u) return resolve({ img: null, url: '' });
          const i = new Image();
          i.onload = () => resolve({ img: i, url: u });
          i.onerror = () => resolve({ img: null, url: u });
          i.src = u;
        })
    )
  );

  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font loading failures
    }
  }

  rr(0, 0, W, H, 0, '#f4f2ee');
  rr(30, 30, W - 60, H - 60, 24, '#fff');

  if (typeof Path2D !== 'undefined') {
    x.save();
    x.translate(PAD, 60);
    const scale = 58 / 72;
    x.scale(scale, scale);
    x.fillStyle = '#1c211e';
    x.fill(new Path2D(LOGOP), 'evenodd');
    x.restore();
  }
  t('BACK · CUSTOMIZATION', W - PAD, 82, F(600, 16), '#6b6e68', 'right');
  t(`Order ${no}`, W - PAD, 114, F(700, 26), '#8a0303', 'right');

  let y = 148;
  ln(y);
  y += 38;

  // Delivery destination reminder linking reverse side to front delivery card
  t('Deliver to', PAD, y, F(500, 18), '#6b6e68');
  x.font = F(600, 20);
  x.fillStyle = '#1c211e';
  x.textAlign = 'left';
  locLines.forEach((line, li) => {
    x.fillText(line, VALUE_X, y + li * 28);
  });
  let nextY = y + locLines.length * 28;
  if (modeLabel) {
    t(modeLabel, VALUE_X, nextY + 4, F(500, 16), '#8a0303');
    nextY += 24;
  }
  y = nextY + 18;

  ln(y);
  y += 36;

  if (customItems.length) {
    customItems.forEach((c, i) => {
      const S = 210;
      const pp = getP(c);
      const printKit = pp ? kit(pp) : { c: '#ffffff', f: 'Oswald', l: 'club style' };
      const [nm, num] = nn(c);
      const loaded = ims[i];

      rr(PAD, y, S, S, 14, '#ebe8e1');
      const imageRect = loaded.img
        ? getContainedRect(S, S, loaded.img.width, loaded.img.height)
        : { x: 0, y: 0, width: S, height: S };

      if (loaded.img) {
        x.save();
        x.globalCompositeOperation = c.customImg ? 'source-over' : 'multiply';
        x.drawImage(
          loaded.img,
          PAD + imageRect.x,
          y + imageRect.y,
          imageRect.width,
          imageRect.height
        );
        x.restore();
      } else {
        drawJerseySilhouetteOnCanvas(x, PAD, y, S);
      }

      const useSilhouette = !loaded.img;
      const silScale = Math.min((S * 0.84) / 100, (S * 0.84) / 110);
      const drawRect = useSilhouette
        ? {
            x: PAD + S * 0.08 + (S * 0.84 - 100 * silScale) / 2,
            y: y + S * 0.08 + (S * 0.84 - 110 * silScale) / 2,
            width: 100 * silScale,
            height: 110 * silScale,
          }
        : {
            x: PAD + imageRect.x,
            y: y + imageRect.y,
            width: imageRect.width,
            height: imageRect.height,
          };

      drawJerseyBackPrintOnCanvas(
        x,
        drawRect,
        useSilhouette ? undefined : loaded.url || undefined,
        nm,
        num,
        printKit,
        useSilhouette ? false : Boolean(pp?.lt),
        useSilhouette ? SILHOUETTE_BOUNDS : undefined
      );

      const tx = PAD + S + 28;
      const maxTW = W - PAD - tx;
      const title = pp ? pp.n : c.name || `Jersey #${c.id}`;
      const nameLines = wrapLines(x, title, maxTW);
      t(nameLines[0] || title, tx, y + 34, F(700, 22), '#1c211e');
      if (nameLines[1]) {
        t(nameLines[1], tx, y + 62, F(700, 22), '#1c211e');
      }
      const metaY = y + (nameLines[1] ? 92 : 66);
      t(
        `Size ${c.size}  ·  Qty ${c.qty}${c.pre ? '  ·  PRE-ORDER' : ''}`,
        tx,
        metaY,
        F(600, 18),
        c.pre ? '#8a0303' : '#6b6e68'
      );

      // Print details card
      rr(tx, metaY + 18, Math.min(maxTW, 490), 86, 12, '#fff3f3');
      t('CUSTOM PRINT SAMPLING', tx + 16, metaY + 41, F(700, 12), '#8a0303');
      const printText = [nm && nm.toUpperCase(), num && `#${num}`].filter(Boolean).join('  ') || c.x;
      t(printText, tx + 16, metaY + 70, F(700, 24), '#1c211e');
      t(`Style: ${printKit.l} · ${printKit.f}`, tx + 16, metaY + 94, F(500, 14), '#6b6e68');

      y += 250;
    });
  } else {
    rr(PAD, y, W - PAD * 2, 92, 14, '#f4f2ee');
    t('No custom print requested for this order.', W / 2, y + 54, F(600, 20), '#6b6e68', 'center');
    y += 120;
  }

  if (plainItems.length) {
    t('NO CUSTOM PRINT ON:', PAD, y + 18, F(700, 12), '#6b6e68');
    y += 38;
    plainItems.forEach((c) => {
      const pp = getP(c);
      const label = pp ? pp.n : c.name || `Jersey #${c.id}`;
      t(`• ${label} — Size ${c.size}, Qty ${c.qty}`, PAD, y + 12, F(500, 17), '#1c211e');
      y += 32;
    });
    y += 8;
  }

  ln(y);
  t(
    'Reverse side of delivery card · Confirm print spelling & number before pressing.',
    W / 2,
    y + 42,
    F(500, 16),
    '#6b6e68',
    'center'
  );

  return cv.toDataURL('image/png');
}

/**
 * Composes front (delivery card) and back (customization sampling) PNGs into one double-sided sheet
 * so WhatsApp recipients can view both sides in a single attached image.
 */
export async function generateDoubleSidedCardImg(
  frontDataUrl: string,
  backDataUrl: string
): Promise<string> {
  const load = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = reject;
      im.src = src;
    });

  const [front, back] = await Promise.all([load(frontDataUrl), load(backDataUrl)]);
  const W = Math.max(front.width, back.width);
  const DIVIDER_H = 56;
  const H = front.height + DIVIDER_H + back.height;

  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d')!;

  ctx.fillStyle = '#f4f2ee';
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(front, Math.round((W - front.width) / 2), 0);

  const dy = front.height + DIVIDER_H / 2;
  ctx.save();
  ctx.setLineDash([12, 10]);
  ctx.strokeStyle = '#9f9a8c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(64, dy);
  ctx.lineTo(W - 64, dy);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#f4f2ee';
  ctx.fillRect(W / 2 - 140, dy - 16, 280, 32);
  ctx.font = '700 13px Inter,Arial,sans-serif';
  ctx.fillStyle = '#6b6e68';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('REVERSE SIDE · CUSTOMIZATION', W / 2, dy);

  ctx.drawImage(back, Math.round((W - back.width) / 2), front.height + DIVIDER_H);

  return cv.toDataURL('image/png');
}
