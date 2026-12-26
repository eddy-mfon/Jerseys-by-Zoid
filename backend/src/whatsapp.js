/**
 * Minimal WhatsApp Cloud API client (Meta Graph API).
 * Docs: https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages
 */
export async function sendWhatsAppText(config, to, body, fetchFn = fetch) {
  if (!config.whatsappToken) throw new Error('WHATSAPP_TOKEN is not configured');
  if (!config.whatsappPhoneNumberId) throw new Error('WHATSAPP_PHONE_NUMBER_ID is not configured');

  const url = `${config.whatsappBaseUrl}/${config.whatsappApiVersion}/${config.whatsappPhoneNumberId}/messages`;
  const res = await fetchFn(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.whatsappToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: String(to),
      type: 'text',
      text: { body: String(body) },
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.error) {
    const msg = data?.error?.message || `WhatsApp API returned HTTP ${res.status}`;
    const err = new Error(`Failed to send WhatsApp message: ${msg}`);
    err.status = res.status;
    err.payload = data;
    throw err;
  }
  return data;
}
