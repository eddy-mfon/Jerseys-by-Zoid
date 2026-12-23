import { nn } from './pricing';
import type { Order, Product } from '../types';

/**
 * Single order number generator.
 *
 * Replace the body of `generateOrderNumber()` when the backend takes over order creation
 * so the order number format remains consistent across the delivery card, saved PNG, and WhatsApp handoff.
 */
export function generateOrderNumber(now: Date = new Date()): string {
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');

  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(4);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < bytes.length; i++) {
      suffix += alphabet[bytes[i] % alphabet.length];
    }
  } else {
    for (let i = 0; i < 4; i++) {
      suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }

  return `Z-${yy}${mm}${dd}-${suffix}`;
}

/** Strips formatting from a phone number so it works with `https://wa.me/<digits>`. */
export function cleanWaPhone(raw?: string): string {
  return String(raw || '').replace(/\D/g, '');
}

/** Converts a PNG data URL into a `File` for Web Share API attachments. */
export function dataUrlToPngFile(dataUrl: string, filename: string): File | null {
  try {
    const parts = dataUrl.split(',');
    if (parts.length < 2) return null;
    const b = atob(parts[1]);
    const a = new Uint8Array(b.length);
    for (let k = 0; k < b.length; k++) a[k] = b.charCodeAt(k);
    return new File([a], filename, { type: 'image/png' });
  } catch {
    return null;
  }
}

/** Reliably downloads a PNG data URL on both desktop and mobile browsers via Blob URLs. */
export function downloadPngDataUrl(dataUrl: string, filename: string): void {
  try {
    const parts = dataUrl.split(',');
    if (parts.length < 2) return;
    const b = atob(parts[1]);
    const a = new Uint8Array(b.length);
    for (let k = 0; k < b.length; k++) a[k] = b.charCodeAt(k);
    const blob = new Blob([a], { type: 'image/png' });
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
  } catch {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
}

/**
 * Builds the price-free WhatsApp dispatch text sent from the admin contact to suppliers.
 * Strictly includes ONLY jersey info, size/qty, custom print (if any), and delivery location.
 * Never includes prices, billing, naira symbols, totals, or customer contact details.
 */
export function buildSupplierWhatsAppText(order: Order, products: Product[]): string {
  const items = order.items || [];
  const isPreOrder = Boolean(order.pre) || items.some((c) => Boolean(c.pre));
  const lines: string[] = [
    `zoid dispatch — Order ${order.no}${isPreOrder ? ' [PRE-ORDER]' : ''}`,
    '',
    `Deliver to: ${order.destination || 'To be confirmed'}`,
    ...(order.mode ? [`Delivery method: ${order.mode}`] : []),
    '',
    'Jersey(s):',
  ];

  if (items.length) {
    for (const c of items) {
      const p = products.find((x) => x.id === c.id);
      const [nm, num] = nn(c);
      const printLabel = [nm && nm.toUpperCase(), num && `#${num}`].filter(Boolean).join(' ');
      const preTag = c.pre ? ' [PRE-ORDER]' : '';
      const printPart = c.x ? ` · Print: ${printLabel || c.x}` : '';
      lines.push(`• ${p ? p.n : `Jersey #${c.id}`}${preTag} — Size ${c.size}, Qty ${c.qty}${printPart}`);
    }
  } else {
    lines.push('• See attached supplier dispatch card for jersey details.');
  }

  lines.push('', 'Please confirm availability and prepare for dispatch to the location above.');
  return lines.join('\n');
}
