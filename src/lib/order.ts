import { kit } from './kits';
import { nn } from './pricing';
import type { CartLine, Order, Product } from '../types';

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

/** Strips formatting from a phone number and ensures international format for `https://wa.me/<digits>`. */
export function cleanWaPhone(raw?: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) {
    return '234' + digits.slice(1);
  }
  return digits;
}

/** Builds a direct WhatsApp deep link (`https://wa.me/...`) that opens WhatsApp or WhatsApp Web without navigator.share. */
export function buildWhatsAppUrl(phone: string | undefined, message: string): string {
  const digits = cleanWaPhone(phone);
  const encoded = encodeURIComponent(message);
  return digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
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

/** Checks safely whether the current browser supports sharing image files via the Web Share API. */
export function canShareFiles(files: File[]): boolean {
  if (!files.length || typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return false;
  }
  if (typeof navigator.canShare !== 'function') return false;
  try {
    return navigator.canShare({ files });
  } catch {
    return false;
  }
}

/**
 * Formats clear, readable customization sampling lines (reverse side of the delivery card)
 * shared by both customer WhatsApp messages and price-free supplier dispatch messages.
 * NEVER includes prices, billing, or customer contact details.
 */
export function buildCustomizationSummaryLines(items: CartLine[], products: Product[]): string[] {
  const customItems = items.filter((c) => Boolean(c.x));
  if (!customItems.length) {
    return ['None requested'];
  }
  const lines: string[] = [];
  for (const c of customItems) {
    const p = products.find((x) => x.id === c.id);
    const label = p ? p.n : c.name || `Jersey #${c.id}`;
    const [nm, num] = nn(c);
    const printLabel = [nm && nm.toUpperCase(), num && `#${num}`].filter(Boolean).join(' ') || c.x;
    const style = p ? kit(p) : null;
    const styleNote = style ? ` (${style.l} print · ${style.f})` : '';
    const refNote = c.customImgUrl
      ? `\n  Reference image: ${c.customImgUrl}`
      : c.customImg
        ? '\n  Reference image: attached on customization card'
        : '';
    lines.push(
      `• ${label} (Size ${c.size}, Qty ${c.qty}) — Print: ${printLabel}${styleNote}${refNote}`
    );
  }
  return lines;
}

/**
 * Builds the price-free WhatsApp dispatch text sent from the admin contact to suppliers.
 * Clearly organizes Delivery Details, Jersey(s), and Customization Details (back of card).
 * Strictly includes ONLY jersey info, size/qty, custom print (if any), and delivery location.
 * Never includes prices, billing, naira symbols, totals, or customer contact details.
 */
export function buildSupplierWhatsAppText(order: Order, products: Product[]): string {
  const items = order.items || [];
  const isPreOrder = Boolean(order.pre) || items.some((c) => Boolean(c.pre));
  const customLines = buildCustomizationSummaryLines(items, products);
  const lines: string[] = [
    `zoid dispatch — Order ${order.no}${isPreOrder ? ' [PRE-ORDER]' : ''}`,
    '',
    'Delivery details:',
    `Deliver to: ${order.destination || 'To be confirmed'}`,
    ...(order.mode ? [`Delivery method: ${order.mode}`] : []),
    '',
    'Jersey(s):',
  ];

  if (items.length) {
    for (const c of items) {
      const p = products.find((x) => x.id === c.id);
      const preTag = c.pre ? ' [PRE-ORDER]' : '';
      lines.push(`• ${p ? p.n : c.name || `Jersey #${c.id}`}${preTag} — Size ${c.size}, Qty ${c.qty}`);
    }
  } else {
    lines.push('• See attached supplier dispatch card for jersey details.');
  }

  lines.push('', 'Customization details (back of card):', ...customLines);
  lines.push('', 'Delivery card (front) & customization card (back) accompany this order.');
  lines.push('Please confirm availability and prepare for dispatch to the location above.');
  return lines.join('\n');
}

export interface ResolvedOrderItem {
  line: CartLine;
  product?: Product;
  label: string;
}

/**
 * Normalizes a jersey name for loose fallback matching between order text/snapshots and catalog products.
 */
function looseName(raw?: string): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/\[[^\]]*\]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function findProductForLine(
  products: Product[],
  id: number | undefined,
  nameHint?: string
): Product | undefined {
  if (id != null && id > 0) {
    const byId = products.find((p) => p.id === id);
    if (byId) return byId;
  }
  const target = looseName(nameHint);
  if (!target) return undefined;
  return (
    products.find((p) => looseName(p.n) === target) ||
    products.find((p) => looseName(p.n).includes(target) || target.includes(looseName(p.n)))
  );
}

/**
 * Parses jersey line items out of the saved WhatsApp `order.text` as a fallback
 * for older orders created before `order.items` was persisted.
 */
function parseLinesFromOrderText(text: string | undefined, products: Product[]): CartLine[] {
  if (!text) return [];
  const parsed: CartLine[] = [];
  const rows = text.split(/\r?\n/);
  const lineRe = /^(\d+)\s*[×x]\s*(.+?),\s*size\s+([A-Za-z0-9]+)(?:\s*\([^)]*\))?(?:,\s*custom:\s*([^(\n]+))?/i;

  for (const row of rows) {
    const m = lineRe.exec(row.trim());
    if (!m) continue;
    const qty = Math.max(1, Number(m[1]) || 1);
    const rawName = m[2].replace(/\s*\[[^\]]*\]/g, '').trim();
    const size = m[3].trim().toUpperCase();
    const customX = (m[4] || '').trim();
    const isPre = /\[PRE-ORDER\]/i.test(m[2]);
    const matched = findProductForLine(products, undefined, rawName);
    parsed.push({
      id: matched ? matched.id : 0,
      name: rawName,
      size,
      qty,
      x: customX,
      ...(isPre ? { pre: 1 } : {}),
    });
  }
  return parsed;
}

/**
 * Resolves the jerseys bought in an order for cards and modals.
 * Uses `order.items` first (matching by ID or name), and falls back to parsing `order.text`
 * so older or modified-catalog orders still show the jersey bought.
 */
export function resolveOrderDisplayItems(
  order: Order,
  products: Product[]
): ResolvedOrderItem[] {
  const sourceLines =
    order.items && order.items.length
      ? order.items
      : parseLinesFromOrderText(order.text, products);

  const parsedFallback =
    order.items && order.items.length && order.text
      ? parseLinesFromOrderText(order.text, products)
      : [];

  return sourceLines.map((line, idx) => {
    const hint = line.name || parsedFallback[idx]?.name;
    const product = findProductForLine(products, line.id, hint);
    const label = product?.n || line.name || hint || (line.id ? `Jersey #${line.id}` : 'Jersey');
    return {
      line: { ...line, name: line.name || label },
      product,
      label,
    };
  });
}
