import { destOf, modeName } from './delivery';
import { imgSrc, money } from './format';
import { kit } from './kits';
import { cfee, linePrice, nn } from './pricing';
import type { CartLine, CheckoutDraft, Product, Settings } from '../types';

export async function generateCardImg(
  no: string,
  snap: CartLine[],
  d: CheckoutDraft,
  fee: number,
  total: number,
  products: Product[],
  settings: Settings
): Promise<string> {
  const getP = (c: CartLine): Product => products.find((p) => p.id === c.id)!;
  const W = 900;
  const H = 602 + snap.reduce((a, c) => a + (c.x ? 172 : 92), 0);
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const x = cv.getContext('2d')!;
  const F = (w: number, s: number) => `${w} ${s}px Inter,Arial,sans-serif`;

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
    al: CanvasTextAlign = 'left',
    mw?: number
  ) => {
    x.font = f;
    x.fillStyle = c;
    x.textAlign = al;
    x.fillText(s, a, b, mw);
  };

  const ln = (y: number) => {
    x.setLineDash([8, 8]);
    x.strokeStyle = '#b9b4a8';
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(64, y);
    x.lineTo(W - 64, y);
    x.stroke();
  };

  const ims = await Promise.all(
    snap.map(
      (c) =>
        new Promise<HTMLImageElement | null>((resolve) => {
          const u = imgSrc(getP(c), c.x ? 2 : 1);
          if (!u) return resolve(null);
          const i = new Image();
          i.onload = () => resolve(i);
          i.onerror = () => resolve(null);
          i.src = u;
        })
    )
  );

  rr(0, 0, W, H, 0, '#f4f2ee');
  rr(30, 30, W - 60, H - 60, 24, '#fff');
  x.font = F(600, 44);
  const lw = x.measureText('Zoid').width;
  t('Zoid', 64, 100, F(600, 44), '#1c211e');
  t('.', 64 + lw, 100, F(600, 44), '#8a0303');
  t('DELIVERY CARD', W - 64, 84, F(600, 18), '#6b6e68', 'right');
  t('Order ' + no, W - 64, 116, F(600, 26), '#8a0303', 'right');

  let y = 150;
  ln(y);
  y += 46;
  (
    [
      ['Name', d.n || ''],
      ['Phone', d.ph || ''],
      [d.m === 'pick' ? 'Pickup at' : 'Deliver to', destOf(d)],
    ] as const
  ).forEach(([a, b]) => {
    t(a, 64, y, F(500, 18), '#6b6e68');
    t(b, 230, y, F(500, 22), '#1c211e', 'left', W - 64 - 230 - 40);
    y += 42;
  });

  y += 4;
  ln(y);
  y += 30;

  snap.forEach((c, i) => {
    const cu = !!c.x;
    const S = cu ? 132 : 72;
    const rh = cu ? 172 : 92;
    const pp = getP(c);
    rr(64, y, S, S, 12, '#ebe8e1');
    const im = ims[i];
    if (im) {
      const q = Math.min(S / im.width, S / im.height);
      x.globalCompositeOperation = 'multiply';
      x.drawImage(
        im,
        64 + (S - im.width * q) / 2,
        y + (S - im.height * q) / 2,
        im.width * q,
        im.height * q
      );
      x.globalCompositeOperation = 'source-over';
    }
    if (cu) {
      const [a, b] = nn(c);
      const k = kit(pp);
      const col = k.c || (pp.lt ? '#1c211e' : '#fff');
      const fw = k.f === 'Anton' || k.f === 'Bebas Neue' ? 400 : 700;
      const ff = (z: number) => `${fw} ${z}px "${k.f}",Inter,Arial,sans-serif`;
      x.save();
      x.textAlign = 'center';
      x.fillStyle = col;
      if (col === '#fff' || k.o) {
        x.shadowColor = '#0009';
        x.shadowBlur = 5;
      }
      if (a) {
        x.font = ff(Math.round(S * 0.11));
        x.fillText(a.toUpperCase(), 64 + S / 2, y + S * 0.27, S - 16);
      }
      if (b) {
        x.font = ff(Math.round(S * 0.4));
        x.fillText(b, 64 + S / 2, y + S * (a ? 0.62 : 0.52));
      }
      x.restore();
    }
    const tx = 64 + S + 24;
    const mw = W - 64 - tx - 170;
    t(pp.n, tx, y + (cu ? 38 : 30), F(600, 22), '#1c211e', 'left', mw);
    t(`Size ${c.size} × ${c.qty}`, tx, y + (cu ? 68 : 58), F(400, 18), '#6b6e68', 'left', mw);
    if (cu) {
      t('Customization: ' + c.x, tx, y + 98, F(600, 18), '#8a0303', 'left', mw);
      t('+' + money(cfee(c, settings)) + ' each', tx, y + 126, F(400, 18), '#6b6e68', 'left', mw);
    }
    t(money(linePrice(c, products, settings)), W - 64, y + (cu ? 44 : 42), F(600, 22), '#1c211e', 'right');
    y += rh;
  });

  ln(y);
  y += 40;
  t(modeName(d), 64, y, F(500, 20), '#6b6e68');
  t(money(fee), W - 64, y, F(600, 22), '#1c211e', 'right');
  y += 62;
  t('Total', 64, y, F(600, 28), '#1c211e');
  t(money(total), W - 64, y + 4, F(800, 42), '#8a0303', 'right');
  y += 64;
  t(`Send this card to +${settings.phone} on WhatsApp`, W / 2, y, F(500, 18), '#6b6e68', 'center');

  return cv.toDataURL('image/png');
}
