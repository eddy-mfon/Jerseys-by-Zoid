import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { parseOrderMessage, parseMoney, formatNaira } from '../src/parseOrder.js';
import { verifyPaystackSignature } from '../src/paystack.js';
import { createApp, extractWhatsAppMessages } from '../src/app.js';

// The exact message shape the storefront checkout generates
// (see placeOrder() in src/pages/CartPage.tsx).
const SAMPLE_ORDER = `zoid order Z-261226-7LRS

1 × Arsenal Home Kit 26/27, size L (₦14,999.99 each), custom: BUKAYO 7 (+₦1,000 each)

Name: Adaeze Obi
Phone: 0803 000 0000
Email: adaeze@example.com
State: Lagos State
Method: Delivery (Given address)
Deliver to: 12 Adeola Odeku St, Victoria Island, Lagos State

Product price: ₦14,999.99
Customisation fee: ₦1,000
Delivery fee: ₦5,000
Total: ₦20,999.99`;

const SAMPLE_PICKUP = `zoid order Z-261226-AB12 [PRE-ORDER]

1 × Chelsea Away Kit 26/27 [PRE-ORDER], size M (₦14,999.99 each)

Name: Tunde Bello
Phone: 0905 111 2222
Email: tunde@example.com
State: Rivers State
Method: Terminal pickup
Pickup at: GUO - Port Harcourt Terminal, Azikiwe Road
Pickup note: Call on arrival

Product price: ₦14,999.99
Pickup fee: ₦5,000
Total: ₦19,999.99`;

function fakeConfig(overrides = {}) {
  return {
    port: 0,
    paystackSecretKey: 'sk_test_secret',
    paystackCallbackUrl: '',
    paystackBaseUrl: 'https://api.paystack.co',
    whatsappToken: 'token',
    whatsappPhoneNumberId: '12345',
    whatsappVerifyToken: 'verify-me',
    whatsappApiVersion: 'v21.0',
    whatsappBaseUrl: 'https://graph.facebook.com',
    ...overrides,
  };
}

function whatsappPayload(body, { id = 'wamid.1', from = '2348030000000' } = {}) {
  return {
    object: 'whatsapp_business_account',
    entry: [
      {
        changes: [
          {
            value: {
              messages: [{ id, from, type: 'text', text: { body } }],
            },
          },
        ],
      },
    ],
  };
}

async function startTestServer(deps, config = fakeConfig()) {
  const { createServer } = await import('node:http');
  const app = createApp(config, deps);
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { base: `http://127.0.0.1:${port}`, close: () => new Promise((r) => server.close(r)) };
}

test('parseOrderMessage parses the real checkout message', () => {
  const order = parseOrderMessage(SAMPLE_ORDER);
  assert.equal(order.orderRef, 'Z-261226-7LRS');
  assert.equal(order.email, 'adaeze@example.com');
  assert.equal(order.total, 20999.99);
  assert.equal(order.productPrice, 14999.99);
  assert.equal(order.customisationFee, 1000);
  assert.equal(order.deliveryFee, 5000);
  assert.equal(order.name, 'Adaeze Obi');
  assert.equal(order.state, 'Lagos State');
  assert.match(order.deliverTo, /Adeola Odeku/);
  assert.equal(order.items.length, 1);
  assert.equal(order.valid, true);
});

test('parseOrderMessage parses pickup + pre-order messages', () => {
  const order = parseOrderMessage(SAMPLE_PICKUP);
  assert.equal(order.orderRef, 'Z-261226-AB12');
  assert.equal(order.isPreOrder, true);
  assert.match(order.deliverTo, /GUO - Port Harcourt/);
  assert.equal(order.deliveryFee, 5000);
  assert.equal(order.total, 19999.99);
  assert.equal(order.valid, true);
});

test('parseOrderMessage flags missing email/total', () => {
  const order = parseOrderMessage('hello, I want a jersey');
  assert.equal(order.valid, false);
  assert.deepEqual(order.missing, ['Email', 'Total']);
});

test('parseMoney handles naira formatting from the frontend', () => {
  assert.equal(parseMoney('₦20,999.99'), 20999.99);
  assert.equal(parseMoney('NGN 5,000'), 5000);
  assert.equal(parseMoney('not money'), null);
  assert.equal(formatNaira(5000), '₦5,000');
});

test('verifyPaystackSignature accepts valid and rejects invalid signatures', () => {
  const body = Buffer.from('{"event":"charge.success"}');
  const good = createHmac('sha512', 'sk_test_secret').update(body).digest('hex');
  assert.equal(verifyPaystackSignature(body, good, 'sk_test_secret'), true);
  assert.equal(verifyPaystackSignature(body, 'deadbeef', 'sk_test_secret'), false);
  assert.equal(verifyPaystackSignature(body, good, 'wrong_secret'), false);
  assert.equal(verifyPaystackSignature(body, '', 'sk_test_secret'), false);
});

test('extractWhatsAppMessages flattens entries and ignores status receipts', () => {
  const payload = whatsappPayload('hi');
  payload.entry[0].changes[0].value.statuses = [{ id: 'wamid.0', status: 'read' }];
  const messages = extractWhatsAppMessages(payload);
  assert.equal(messages.length, 1);
  assert.equal(messages[0].text.body, 'hi');
});

test('WhatsApp webhook: verify handshake, then Processing -> Paystack link', async (t) => {
  const sent = [];
  let initArgs = null;
  const { base, close } = await startTestServer({
    sendText: async (to, body) => {
      sent.push({ to, body });
    },
    initializePayment: async (args) => {
      initArgs = args;
      return { authorization_url: 'https://checkout.paystack.com/test123', reference: args.reference };
    },
  });
  t.after(close);

  const verify = await fetch(
    `${base}/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=verify-me&hub.challenge=42`
  );
  assert.equal(verify.status, 200);
  assert.equal(await verify.text(), '42');

  const badVerify = await fetch(
    `${base}/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=nope&hub.challenge=42`
  );
  assert.equal(badVerify.status, 403);

  const res = await fetch(`${base}/webhooks/whatsapp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(whatsappPayload(SAMPLE_ORDER)),
  });
  assert.equal(res.status, 200);

  assert.equal(sent.length, 2);
  assert.equal(sent[0].to, '2348030000000');
  assert.equal(sent[0].body, 'Processing order now...');
  assert.match(sent[1].body, /Z-261226-7LRS/);
  assert.match(sent[1].body, /checkout\.paystack\.com\/test123/);

  assert.equal(initArgs.order.email, 'adaeze@example.com');
  assert.equal(initArgs.order.total, 20999.99);
  assert.equal(initArgs.metadata.order_ref, 'Z-261226-7LRS');
  assert.equal(initArgs.metadata.wa_id, '2348030000000');
  assert.match(initArgs.metadata.deliver_to, /Adeola Odeku/);
});

test('WhatsApp webhook: unreadable message gets a helpful reply, no payment init', async (t) => {
  const sent = [];
  let initCalled = false;
  const { base, close } = await startTestServer({
    sendText: async (to, body) => {
      sent.push(body);
    },
    initializePayment: async () => {
      initCalled = true;
      return { authorization_url: 'https://checkout.paystack.com/x' };
    },
  });
  t.after(close);

  await fetch(`${base}/webhooks/whatsapp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(whatsappPayload('hello there')),
  });

  assert.equal(initCalled, false);
  assert.equal(sent[0], 'Processing order now...');
  assert.match(sent[1], /couldn't read your Email and Total/);
});

test('Paystack webhook: rejects bad signatures, confirms charge.success once', async (t) => {
  const sent = [];
  const { base, close } = await startTestServer({
    sendText: async (to, body) => {
      sent.push({ to, body });
    },
    initializePayment: async () => ({ authorization_url: 'https://checkout.paystack.com/x' }),
  });
  t.after(close);

  const payload = {
    event: 'charge.success',
    data: {
      reference: 'Z-261226-7LRS-XYZ',
      amount: 2099999,
      metadata: { order_ref: 'Z-261226-7LRS', wa_id: '2348030000000' },
    },
  };
  const raw = JSON.stringify(payload);
  const signature = createHmac('sha512', 'sk_test_secret').update(raw).digest('hex');

  const bad = await fetch(`${base}/webhooks/paystack`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-paystack-signature': 'bad' },
    body: raw,
  });
  assert.equal(bad.status, 401);
  assert.equal(sent.length, 0);

  const good = await fetch(`${base}/webhooks/paystack`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-paystack-signature': signature },
    body: raw,
  });
  assert.equal(good.status, 200);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, '2348030000000');
  assert.match(sent[0].body, /Payment confirmed for Z-261226-7LRS/);

  // Retry with the same reference -> no duplicate WhatsApp message.
  const retry = await fetch(`${base}/webhooks/paystack`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-paystack-signature': signature },
    body: raw,
  });
  assert.equal(retry.status, 200);
  assert.equal(sent.length, 1);
});
