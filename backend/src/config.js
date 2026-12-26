/**
 * Environment configuration.
 * Pure function of the passed env object so tests/smoke scripts can inject
 * fake values (and stub API base URLs) without touching process.env.
 */
export function loadConfig(env = process.env) {
  return {
    port: Number(env.PORT || 3000),

    // Paystack
    paystackSecretKey: env.PAYSTACK_SECRET_KEY || '',
    paystackCallbackUrl: env.PAYSTACK_CALLBACK_URL || '',
    paystackBaseUrl: (env.PAYSTACK_API_BASE_URL || 'https://api.paystack.co').replace(/\/+$/, ''),

    // WhatsApp Cloud API
    whatsappToken: env.WHATSAPP_TOKEN || '',
    whatsappPhoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID || '',
    whatsappVerifyToken: env.WHATSAPP_VERIFY_TOKEN || '',
    whatsappApiVersion: env.WHATSAPP_API_VERSION || 'v21.0',
    whatsappBaseUrl: (env.WHATSAPP_API_BASE_URL || 'https://graph.facebook.com').replace(/\/+$/, ''),
  };
}

/** Names of required env vars that are still missing (for startup warnings/health). */
export function missingConfig(config) {
  const missing = [];
  if (!config.paystackSecretKey) missing.push('PAYSTACK_SECRET_KEY');
  if (!config.whatsappToken) missing.push('WHATSAPP_TOKEN');
  if (!config.whatsappPhoneNumberId) missing.push('WHATSAPP_PHONE_NUMBER_ID');
  if (!config.whatsappVerifyToken) missing.push('WHATSAPP_VERIFY_TOKEN');
  return missing;
}
