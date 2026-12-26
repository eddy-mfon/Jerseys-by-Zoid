import express from 'express';
import { loadConfig, missingConfig } from './config.js';
import { parseOrderMessage, formatNaira, generateOrderRef } from './parseOrder.js';
import { sendWhatsAppText } from './whatsapp.js';
import { initializeTransaction, verifyPaystackSignature } from './paystack.js';

/**
 * Creates the Express app.
 *
 * @param config  from loadConfig()
 * @param deps    optional overrides for testing:
 *                - sendText(to, body)
 *                - initializePayment({ order, waId, reference, metadata })
 */
export function createApp(config = loadConfig(), deps = {}) {
  const sendText = deps.sendText || ((to, body) => sendWhatsAppText(config, to, body));
  const initializePayment =
    deps.initializePayment ||
    (({ order, reference, metadata }) =>
      initializeTransaction(config, {
        email: order.email,
        amountNaira: order.total,
        reference,
        metadata,
      }));

  const app = express();
  app.disable('x-powered-by');

  // In-memory idempotency only (no database in this MVP). Lost on restart —
  // see backend/README.md ("Limitations") before going high-volume.
  const processedWhatsAppMessageIds = new Set();
  const processedPaystackReferences = new Set();

  app.get('/health', (_req, res) => {
    res.json({ ok: true, missingConfig: missingConfig(config) });
  });

  // ---------------------------------------------------------------------------
  // WhatsApp webhook
  // ---------------------------------------------------------------------------
  // Meta verification handshake (GET when you save the callback URL).
  app.get('/webhooks/whatsapp', (req, res) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    if (mode === 'subscribe' && token && config.whatsappVerifyToken && token === config.whatsappVerifyToken) {
      return res.status(200).send(String(challenge));
    }
    return res.sendStatus(403);
  });

  app.post('/webhooks/whatsapp', express.json(), async (req, res) => {
    // Always 200 (unless the payload is unusable) so Meta doesn't retry-storm us.
    try {
      const messages = extractWhatsAppMessages(req.body);
      for (const message of messages) {
        if (message.type !== 'text' || !message.text?.body) continue;
        if (message.id && processedWhatsAppMessageIds.has(message.id)) continue;
        if (message.id) processedWhatsAppMessageIds.add(message.id);
        await handleIncomingOrder(message).catch((err) =>
          console.error('[whatsapp] failed to handle message', message.id, err)
        );
      }
    } catch (err) {
      console.error('[whatsapp] webhook error', err);
    }
    res.status(200).json({ received: true });
  });

  async function handleIncomingOrder(message) {
    const waId = message.from;
    const order = parseOrderMessage(message.text.body);

    // 1. Immediate acknowledgement, exactly as the stakeholder specified.
    await sendText(waId, 'Processing order now...');

    // 2. Paystack needs at least an email and a total. Without them there is
    //    nothing safe to charge — ask the customer to resend via checkout.
    if (!order.valid) {
      const missing = order.missing.join(' and ');
      await sendText(
        waId,
        `Sorry, we couldn't read your ${missing} from that message, so we can't start payment yet.\n` +
          'Please place the order again from the shop checkout (Continue to WhatsApp) and send the full order message exactly as generated.'
      );
      return;
    }

    const orderRef = order.orderRef || generateOrderRef();
    // Unique per attempt: re-sending the same WhatsApp message must not reuse
    // a Paystack reference (Paystack rejects duplicates).
    const reference = `${orderRef}-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 1296)
      .toString(36)
      .toUpperCase()
      .padStart(2, '0')}`;

    const metadata = {
      order_ref: orderRef,
      wa_id: waId,
      customer_name: order.name,
      customer_phone: order.phone,
      email: order.email,
      state: order.state,
      method: order.method,
      deliver_to: order.deliverTo,
      pickup_at: order.pickupAt,
      pickup_note: order.pickupNote,
      items: order.items,
      product_price: order.productPrice,
      customisation_fee: order.customisationFee,
      delivery_fee: order.deliveryFee,
      total: order.total,
      is_pre_order: order.isPreOrder,
      source: 'whatsapp_checkout',
    };

    // 3. Initialise the Paystack transaction with the delivery details in metadata.
    let payment;
    try {
      payment = await initializePayment({ order: { ...order, orderRef }, waId, reference, metadata });
    } catch (err) {
      console.error('[paystack] initialise failed for', orderRef, err.message);
      await sendText(
        waId,
        `Sorry — we couldn't start payment for order ${orderRef} right now. Please reply here and we'll sort it out, or try sending your order message again.`
      );
      return;
    }

    // 4. Send the checkout link back into the same WhatsApp chat.
    await sendText(
      waId,
      `Order ${orderRef} — total ${formatNaira(order.total)}.\n` +
        `Please complete your payment here:\n${payment.authorization_url}\n\n` +
        'Once payment is successful, we will confirm here in this chat.'
    );
  }

  // ---------------------------------------------------------------------------
  // Paystack webhook
  // ---------------------------------------------------------------------------
  // Raw body parser for this route ONLY — signature verification needs the
  // exact bytes Paystack sent.
  app.post('/webhooks/paystack', express.raw({ type: 'application/json' }), async (req, res) => {
    const signature = req.headers['x-paystack-signature'];
    if (!verifyPaystackSignature(req.body, signature, config.paystackSecretKey)) {
      return res.status(401).json({ error: 'Invalid Paystack signature' });
    }

    let payload;
    try {
      payload = JSON.parse(req.body.toString('utf8'));
    } catch {
      return res.status(400).json({ error: 'Invalid JSON' });
    }

    if (payload.event !== 'charge.success') {
      return res.status(200).json({ received: true, ignored: payload.event || null });
    }

    const data = payload.data || {};
    const reference = data.reference || '';
    const metadata = data.metadata || {};
    const waId = metadata.wa_id;
    const orderRef = metadata.order_ref || reference || 'your order';

    // Idempotent: Paystack may retry delivery; confirm to the customer once.
    if (reference && processedPaystackReferences.has(reference)) {
      return res.status(200).json({ received: true, duplicate: true });
    }

    if (!waId) {
      console.warn('[paystack] charge.success without metadata.wa_id; cannot message customer', reference);
      return res.status(200).json({ received: true, note: 'no wa_id in metadata' });
    }

    try {
      const amountPaid = data.amount != null ? formatNaira(Number(data.amount) / 100) : null;
      await sendText(
        waId,
        `Payment confirmed for ${orderRef}!${amountPaid ? ` ${amountPaid} received.` : ''}\n` +
          'Thank you — we have received your payment and will process your order shortly.'
      );
    } catch (err) {
      // 500 -> Paystack retries. We only mark the reference processed after a
      // successful send, so a retry can still deliver the confirmation.
      console.error('[paystack] failed to send WhatsApp confirmation for', reference, err);
      return res.status(500).json({ error: 'Failed to notify customer' });
    }

    if (reference) processedPaystackReferences.add(reference);
    return res.status(200).json({ received: true });
  });

  return app;
}

/** Flattens a WhatsApp webhook payload into its incoming messages (ignores status receipts). */
export function extractWhatsAppMessages(payload) {
  const messages = [];
  for (const entry of payload?.entry || []) {
    for (const change of entry.changes || []) {
      for (const message of change.value?.messages || []) {
        messages.push(message);
      }
    }
  }
  return messages;
}
