/**
 * Parses the pre-filled WhatsApp order message produced by the storefront
 * checkout (see `placeOrder()` in src/pages/CartPage.tsx). Example:
 *
 *   zoid order Z-261226-7LRS
 *
 *   1 × Arsenal Home Kit 26/27, size L (₦14,999.99 each), custom: BUKAYO 7 (+₦1,000 each)
 *
 *   Name: Adaeze Obi
 *   Phone: 0803 000 0000
 *   Email: adaeze@example.com
 *   State: Lagos State
 *   Method: Delivery (Given address)
 *   Deliver to: 12 Adeola Odeku St, Victoria Island, Lagos State
 *
 *   Product price: ₦14,999.99
 *   Customisation fee: ₦1,000
 *   Delivery fee: ₦5,000
 *   Total: ₦20,999.99
 *
 * Only `email` and `total` are required to initialise a Paystack payment;
 * everything else is carried through as metadata for the stakeholder.
 */

const ORDER_REF_RE = /\bzoid order\s+(Z-\d{6}-[A-Za-z0-9]+)/i;
const FALLBACK_REF_RE = /\b(Z-\d{6}-[A-Za-z0-9]+)\b/;

function field(body, label) {
  const re = new RegExp(`^\\s*${label}:\\s*(.+?)\\s*$`, 'im');
  const m = re.exec(body);
  return m ? m[1].trim() : '';
}

/** "₦20,999.99" / "NGN 20,999" / "20999.99" -> 20999.99 (or null when unparseable). */
export function parseMoney(raw) {
  if (raw == null || raw === '') return null;
  const cleaned = String(raw)
    .replace(/₦/g, '')
    .replace(/NGN/gi, '')
    .replace(/,/g, '')
    .trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function moneyField(body, label) {
  return parseMoney(field(body, label));
}

/** Same display style as the frontend `money()` helper in src/lib/format.ts. */
export function formatNaira(n) {
  return '₦' + Number(n).toLocaleString('en-NG', { maximumFractionDigits: 2 });
}

/** Fallback order reference in the frontend format (Z-YYMMDD-XXXX), if the message has none. */
export function generateOrderRef(now = new Date()) {
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `Z-${yy}${mm}${dd}-${suffix}`;
}

export function parseOrderMessage(text) {
  const body = String(text || '');

  const refMatch = ORDER_REF_RE.exec(body) || FALLBACK_REF_RE.exec(body);
  const orderRef = refMatch ? refMatch[1].toUpperCase() : '';

  const email = field(body, 'Email');
  const total = moneyField(body, 'Total');

  const deliverTo = field(body, 'Deliver to');
  const pickupAt = field(body, 'Pickup at');

  const items = body
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^\d+\s*[×x]\s+/.test(l));

  const deliveryFee =
    moneyField(body, 'Delivery fee') ??
    moneyField(body, 'Pickup fee') ??
    moneyField(body, 'Express delivery fee');

  const missing = [];
  if (!email) missing.push('Email');
  if (total == null) missing.push('Total');

  return {
    orderRef,
    isPreOrder: /\[PRE-ORDER\]/i.test(body),
    items,
    name: field(body, 'Name'),
    // Customer phone typed in the checkout form. NOTE: this is NOT the
    // WhatsApp sender id (wa_id) used to reply — that comes from the webhook.
    phone: field(body, 'Phone'),
    email,
    state: field(body, 'State'),
    method: field(body, 'Method'),
    deliverTo: deliverTo || pickupAt,
    pickupAt: pickupAt || '',
    pickupNote: field(body, 'Pickup note'),
    productPrice: moneyField(body, 'Product price'),
    customisationFee: moneyField(body, 'Customisation fee'),
    deliveryFee,
    total,
    /** Paystack can be initialised only with an email and a positive total. */
    valid: missing.length === 0 && total > 0,
    missing,
  };
}
