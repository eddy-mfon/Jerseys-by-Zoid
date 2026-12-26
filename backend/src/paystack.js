import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Minimal Paystack client.
 * Docs: https://paystack.com/docs/api/transaction/#initialize
 *
 * `amount` is in kobo (smallest currency unit): ₦20,999.99 -> 2099999.
 * `metadata` is echoed back verbatim in the webhook payload — this MVP has
 * no database, so the WhatsApp id (`wa_id`) and order ref ride along here.
 */
export async function initializeTransaction(config, { email, amountNaira, reference, metadata, callbackUrl }, fetchFn = fetch) {
  if (!config.paystackSecretKey) throw new Error('PAYSTACK_SECRET_KEY is not configured');

  const body = {
    email,
    amount: Math.round(Number(amountNaira) * 100),
    currency: 'NGN',
    reference,
    metadata: metadata || {},
  };
  const cb = callbackUrl ?? config.paystackCallbackUrl;
  if (cb) body.callback_url = cb;

  const res = await fetchFn(`${config.paystackBaseUrl}/transaction/initialize`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.paystackSecretKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.status !== true) {
    const msg = data?.message || `Paystack API returned HTTP ${res.status}`;
    const err = new Error(`Failed to initialise Paystack transaction: ${msg}`);
    err.status = res.status;
    err.payload = data;
    throw err;
  }
  return data.data; // { authorization_url, access_code, reference }
}

/**
 * Verifies a Paystack webhook signature: HMAC-SHA512 of the RAW request body
 * with the secret key, sent in the `x-paystack-signature` header.
 * `rawBody` must be the exact bytes received — parsed/re-serialised JSON will not match.
 */
export function verifyPaystackSignature(rawBody, signature, secretKey) {
  if (!secretKey || !signature) return false;
  const body = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody ?? ''), 'utf8');
  const expected = createHmac('sha512', secretKey).update(body).digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(signature), 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
