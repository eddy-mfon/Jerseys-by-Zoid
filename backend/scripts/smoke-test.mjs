/**
 * Local smoke test — no real WhatsApp/Paystack accounts needed.
 *
 *   npm run smoke
 *
 * Starts the real backend, then fakes BOTH provider APIs locally and drives
 * the full flow end-to-end over HTTP:
 *
 *   1. POST a WhatsApp order message  -> backend replies "Processing order now..."
 *   2. backend calls (fake) Paystack initialise with the parsed total + metadata
 *   3. backend replies on WhatsApp with the (fake) checkout link
 *   4. POST a signed Paystack charge.success -> backend confirms on WhatsApp
 *
 * Every outbound WhatsApp message and the Paystack payload are printed so you
 * can eyeball exactly what a real customer would receive.
 */
import { createServer } from 'node:http';
import { createHmac } from 'node:crypto';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';

const SECRET = 'sk_test_smoke_secret';

function listen(server) {
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
}

// --- Fake Paystack API -------------------------------------------------------
const fakePaystack = createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    if (req.url === '/transaction/initialize' && req.method === 'POST') {
      const payload = JSON.parse(body);
      console.log('\n[smoke] Paystack initialize called with:');
      console.log(JSON.stringify(payload, null, 2));
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          status: true,
          message: 'Authorization URL created',
          data: {
            authorization_url: 'https://checkout.paystack.com/smoke-test-link',
            access_code: 'smoke_access_code',
            reference: payload.reference,
          },
        })
      );
      return;
    }
    res.writeHead(404).end('{}');
  });
});

// --- Fake WhatsApp (Graph) API ----------------------------------------------
const sentWhatsApp = [];
const fakeWhatsApp = createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    const payload = JSON.parse(body || '{}');
    sentWhatsApp.push(payload);
    console.log(`\n[smoke] WhatsApp message -> ${payload.to}:\n${payload.text?.body}`);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ messaging_product: 'whatsapp', messages: [{ id: 'wamid.smoke' }] }));
  });
});

// --- Real backend under test -------------------------------------------------
const paystackPort = await listen(fakePaystack);
const whatsappPort = await listen(fakeWhatsApp);

const config = loadConfig({
  PORT: '0',
  PAYSTACK_SECRET_KEY: SECRET,
  WHATSAPP_TOKEN: 'smoke_token',
  WHATSAPP_PHONE_NUMBER_ID: 'smoke_phone_id',
  WHATSAPP_VERIFY_TOKEN: 'smoke_verify_token',
  PAYSTACK_API_BASE_URL: `http://127.0.0.1:${paystackPort}`,
  WHATSAPP_API_BASE_URL: `http://127.0.0.1:${whatsappPort}`,
});

const backend = createServer(createApp(config));
const backendPort = await listen(backend);
const base = `http://127.0.0.1:${backendPort}`;
console.log(`[smoke] backend on ${base} (fake Paystack :${paystackPort}, fake WhatsApp :${whatsappPort})`);

const orderMessage = `zoid order Z-261226-7LRS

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

async function expect(cond, label) {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${label}`);
  if (!cond) process.exitCode = 1;
}

// 1. WhatsApp verify handshake
const verifyRes = await fetch(
  `${base}/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=smoke_verify_token&hub.challenge=smoke-ok`
);
await expect(verifyRes.status === 200 && (await verifyRes.text()) === 'smoke-ok', 'WhatsApp verify handshake');

// 2. Incoming order message
const waRes = await fetch(`${base}/webhooks/whatsapp`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    object: 'whatsapp_business_account',
    entry: [
      {
        changes: [
          {
            value: {
              messages: [
                { id: 'wamid.smoke.1', from: '2348030000000', type: 'text', text: { body: orderMessage } },
              ],
            },
          },
        ],
      },
    ],
  }),
});
await expect(waRes.status === 200, 'WhatsApp webhook accepted the order message');
await expect(sentWhatsApp[0]?.text?.body === 'Processing order now...', 'replied "Processing order now..."');
await expect(
  sentWhatsApp[1]?.text?.body?.includes('https://checkout.paystack.com/smoke-test-link'),
  'sent the Paystack checkout link'
);

// 3. Paystack charge.success (signed like the real thing)
const webhookPayload = {
  event: 'charge.success',
  data: {
    reference: 'Z-261226-7LRS-SMOKE',
    amount: 2099999,
    metadata: {
      order_ref: 'Z-261226-7LRS',
      wa_id: '2348030000000',
      email: 'adaeze@example.com',
      total: 20999.99,
      deliver_to: '12 Adeola Odeku St, Victoria Island, Lagos State',
    },
  },
};
const raw = JSON.stringify(webhookPayload);
const signature = createHmac('sha512', SECRET).update(raw).digest('hex');

const psRes = await fetch(`${base}/webhooks/paystack`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'x-paystack-signature': signature },
  body: raw,
});
await expect(psRes.status === 200, 'Paystack webhook accepted charge.success');
await expect(
  sentWhatsApp.at(-1)?.text?.body?.includes('Payment confirmed for Z-261226-7LRS'),
  'sent "Payment confirmed" back on WhatsApp'
);

console.log('\n[smoke] done. No real credentials were used.');
backend.close();
fakePaystack.close();
fakeWhatsApp.close();
