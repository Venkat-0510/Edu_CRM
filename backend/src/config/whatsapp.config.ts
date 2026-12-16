export interface WhatsAppConfig {
  encryptionKeyConfigured: boolean;
  defaultGraphApiVersion: string;
  enforceWebhookSignatureWhenSecretMissing: boolean;
  webhookVerifyAllowFallback: boolean;
  mediaUploadDir: string;
}

export function getWhatsAppConfig(): WhatsAppConfig {
  return {
    encryptionKeyConfigured: Boolean(process.env.WHATSAPP_ENCRYPTION_KEY?.trim()),
    defaultGraphApiVersion: process.env.WHATSAPP_GRAPH_API_VERSION?.trim() || 'v24.0',
    enforceWebhookSignatureWhenSecretMissing:
      String(process.env.WHATSAPP_ENFORCE_WEBHOOK_SIGNATURE || 'false').toLowerCase() === 'true',
    // Strictly disabled in WA-01: never use a hardcoded verify token fallback
    webhookVerifyAllowFallback: false,
    mediaUploadDir: process.env.WHATSAPP_MEDIA_DIR?.trim() || 'uploads/whatsapp',
  };
}

