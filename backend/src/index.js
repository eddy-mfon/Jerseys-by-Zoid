import 'dotenv/config';
import { loadConfig, missingConfig } from './config.js';
import { createApp } from './app.js';

const config = loadConfig();
const missing = missingConfig(config);
if (missing.length) {
  console.warn(
    `[warn] Missing env vars: ${missing.join(', ')}. ` +
      'Webhooks will run, but live WhatsApp/Paystack calls will fail until these are set (see backend/.env.example).'
  );
}

const app = createApp(config);
app.listen(config.port, () => {
  console.log(`Zoid backend listening on port ${config.port}`);
  console.log(`  WhatsApp webhook: POST /webhooks/whatsapp`);
  console.log(`  Paystack webhook: POST /webhooks/paystack`);
  console.log(`  Health:           GET  /health`);
});
