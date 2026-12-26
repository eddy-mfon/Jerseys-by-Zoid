# Zoid Backend — WhatsApp → Paystack (MVP, no database)

Small Node/Express backend that connects the storefront's existing
**“Continue to WhatsApp”** flow to **Paystack** payments, exactly as specified:

1. Customer checks out on the site and taps **Continue to WhatsApp**. The
   pre-filled order message (order ref, items, name, phone, email, state,
   delivery method/destination, price breakdown, **Total**) lands in the
   stakeholder’s WhatsApp Business DM.
2. The customer presses send. WhatsApp Cloud API delivers the message to
   `POST /webhooks/whatsapp`.
3. The backend immediately replies **`Processing order now...`**, parses the
   email + total + delivery details out of the message, calls Paystack
   `POST /transaction/initialize` (amount converted to kobo, delivery details
   in `metadata`), and replies with the Paystack checkout link
   (`authorization_url`).
4. After the customer pays, Paystack calls `POST /webhooks/paystack`
   (`charge.success`, signature verified with the secret key). The backend
   reads `metadata.wa_id` / `metadata.order_ref` from the payload and sends
   **`Payment confirmed for <ref>!`** back into the same WhatsApp chat.

There is **no database** and **no payment records are stored** — `wa_id` and
the order details ride inside Paystack `metadata`, and Paystack itself keeps
the transaction record (visible in the stakeholder’s Paystack dashboard).
The frontend needs **no changes**: the backend parses the exact message the
current checkout already generates (`placeOrder()` in `src/pages/CartPage.tsx`).

```text
Frontend (order + delivery info)
   │  wa.me link with pre-filled order text (includes order ref Z-YYMMDD-XXXX)
   ▼
User sends message in WhatsApp DM
   │  POST /webhooks/whatsapp
   ▼
Backend (this folder, Node/Express)
   ├─ 1. Reply: "Processing order now..."
   ├─ 2. Parse order ref, email, total, delivery fields from the text
   ├─ 3. POST https://api.paystack.co/transaction/initialize
   │     (amount in kobo, metadata = delivery details + wa_id)
   └─ 4. Reply with Paystack checkout link (authorization_url)

Paystack (after user pays)
   │  POST /webhooks/paystack  (x-paystack-signature verified)
   ▼
Backend
   └─ Send WhatsApp message: "Payment confirmed for <ref>!"
```

## ⚠️ One thing to confirm with the stakeholder first

For the backend to auto-reply, the business number must be connected to the
**WhatsApp Cloud API** (Meta Business Manager / a BSP). A number that is
logged into the regular WhatsApp Business **phone app** cannot simultaneously
run a Cloud API webhook bot unless it is migrated or set up with
**coexistence**. Confirm with the stakeholder which setup they want:

- **Migrate the number to Cloud API** (cleanest — the API becomes the inbox), or
- **Coexistence** (same number in the app + API; more setup, messages sync), or
- a **separate dedicated number** for automated payment replies.

Until a number is on Cloud API, this backend can be run and tested locally
(`npm run smoke`) but cannot receive real WhatsApp messages.

## Project structure

```text
backend/
├── package.json          # express + dotenv, Node >= 18, ESM
├── .env.example          # copy to .env and fill in real values
├── src/
│   ├── index.js          # entrypoint: loads .env, starts the server
│   ├── app.js            # routes: /health, /webhooks/whatsapp, /webhooks/paystack
│   ├── config.js         # env loading (injectable for tests)
│   ├── parseOrder.js     # parses the checkout WhatsApp message (email, total, delivery…)
│   ├── whatsapp.js       # WhatsApp Cloud API send-message client
│   └── paystack.js       # Paystack initialize + webhook signature verification
├── scripts/
│   └── smoke-test.mjs    # end-to-end local demo with fake provider APIs
└── test/
    └── backend.test.js   # node:test unit/integration tests
```

## Quick start (local)

Requires Node 18+.

```bash
cd backend
npm install
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
# edit .env with the stakeholder's Paystack + Meta credentials
npm run dev               # or: npm start
```

The server listens on `PORT` (default `3000`). Check `GET /health` — it
reports `missingConfig` until all four secrets are set.

> **Meta and Paystack can only reach a public HTTPS URL.** For local
> development, expose the server with a tunnel (e.g. `ngrok http 3000` or
> Cloudflare Tunnel) and use the public URL in both dashboards.

## Step-by-step provider setup

### 1. Paystack (stakeholder’s account)

1. Dashboard → **Settings → API Keys & Webhooks**.
2. Copy the **Secret Key** (`sk_test_…` for testing, `sk_live_…` for real
   payments) → `PAYSTACK_SECRET_KEY` in `backend/.env`.
3. Webhook URL: `https://<your-domain>/webhooks/paystack`
   (Paystack signs payloads with the same secret key — the backend verifies
   `x-paystack-signature` = HMAC-SHA512 of the raw body).
4. Optional: `PAYSTACK_CALLBACK_URL` — page the customer’s browser returns to
   after paying. The WhatsApp confirmation does not depend on this.

### 2. WhatsApp Cloud API (Meta)

1. [Meta for Developers](https://developers.facebook.com) → create/select an
   app → add the **WhatsApp** product. Complete the business verification and
   register the stakeholder’s business number for the Cloud API (see the
   coexistence warning above).
2. **WhatsApp → API Setup**: copy the access token → `WHATSAPP_TOKEN`, and the
   **Phone number ID** → `WHATSAPP_PHONE_NUMBER_ID`. For production use a
   **permanent** system-user token, not the temporary test token.
3. **WhatsApp → Configuration → Webhook**:
   - Callback URL: `https://<your-domain>/webhooks/whatsapp`
   - Verify token: invent any string, put it in `WHATSAPP_VERIFY_TOKEN`, and
     enter the same value here.
   - Subscribe to the **`messages`** webhook field.
4. Saving the webhook triggers the `GET /webhooks/whatsapp` handshake
   (`hub.mode=subscribe`), which the backend answers with `hub.challenge`.

### 3. Point the storefront at the Cloud API number

Nothing in the code changes. The shop’s WhatsApp number
(`settings.phone`, editable in Admin → Settings) is what builds the
`wa.me/<number>?text=…` link. It must be the number registered on the Cloud
API — otherwise customers message a phone app that the backend never sees.
When the stakeholder migrates/coexists their number, set that same number in
Admin → Settings.

## API reference

| Route | Method | Purpose |
| --- | --- | --- |
| `/health` | GET | `{ ok, missingConfig[] }` — deployment/smoke check |
| `/webhooks/whatsapp` | GET | Meta subscription handshake (`hub.challenge`) |
| `/webhooks/whatsapp` | POST | Incoming WhatsApp messages → “Processing order now…” + Paystack link |
| `/webhooks/paystack` | POST | `charge.success` → “Payment confirmed…” on WhatsApp (signature-verified) |

### Message parsing

The parser (`src/parseOrder.js`) reads the current checkout format —
`zoid order Z-…`, item lines, `Name/ Phone/ Email/ State/ Method/
Deliver to:/ Pickup at:`, and `Product price/ Customisation fee/
Delivery fee|Pickup fee/ Total: ₦…`. Only **Email** and a positive **Total**
are required to start a payment; if either is missing the backend replies
asking the customer to resend the full checkout message instead of guessing
an amount.

### Paystack metadata (the “no database” store)

Each transaction is initialised with `metadata` containing `order_ref`,
`wa_id` (the customer’s WhatsApp id from the webhook — used to reply),
customer name/phone/email, state, method, `deliver_to`/`pickup_at`, item
lines, price breakdown, and `is_pre_order`. Paystack echoes this metadata in
the webhook, which is how the confirmation finds its way back to the chat.
Every send generates a fresh Paystack `reference`
(`<order_ref>-<timestamp><random>`), so resending a message never collides
with a previous attempt.

## Testing

```bash
npm test          # unit + integration tests (node:test, no network)
npm run smoke     # full local demo against fake Paystack/WhatsApp APIs
```

`npm run smoke` starts the real backend plus local fakes for both providers
and prints every outbound WhatsApp message and the Paystack payload — no real
credentials needed. **Never** put real `sk_live_…` keys in test code or commit
`.env`.

## Deploying

Anywhere that runs Node 18+ behind HTTPS works (Render, Railway, Fly.io, a
small VPS, etc.):

```bash
cd backend
npm install --omit=dev
# set the four env vars from .env.example in your host's dashboard
npm start
```

Point both webhook URLs (Meta + Paystack) at the deployed domain, then send a
real test order through the shop to verify end-to-end before switching
Paystack to live keys.

## Limitations of this no-database MVP

- **In-memory idempotency only.** Duplicate WhatsApp message ids and Paystack
  references are remembered in process memory (`Set`s in `src/app.js`) to
  avoid double replies. A restart clears them — Paystack retries after a
  restart could re-send one confirmation. Add a small store (even a JSON
  file or SQLite) before volume grows.
- **No audit trail.** If a webhook is missed, the only record is in the
  Paystack dashboard + the WhatsApp chat itself. There is no order/payment
  list on the server side.
- **Message edits:** if a customer edits their pre-filled message before
  sending (e.g. changes the total), the backend charges what the edited text
  says. The parsed total is shown back in the “Processing” follow-up message
  and stored in Paystack metadata, so discrepancies are visible.
- **One text message per order.** The flow expects the single pre-filled
  checkout message. Non-order chats (greetings, questions) get the
  “couldn't read your Email and Total” reply — route real customer questions
  to a human inbox in your WhatsApp setup if that gets noisy.
- **24-hour customer care window.** WhatsApp only allows free-form replies
  within 24h of the customer’s last message. `charge.success` normally lands
  well inside that window; very late payments may need an approved template
  message instead (not implemented in this MVP).
