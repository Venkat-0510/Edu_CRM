import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from 'crypto';

const ENCRYPTION_PREFIX = 'enc:v1:';
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96-bit IV recommended for GCM

/**
 * Resolves a 32-byte AES-256 key from hex, base64, or utf8 string.
 */
export function resolveAesKey(rawKey?: string): Buffer {
  const keyStr = (rawKey ?? process.env.WHATSAPP_ENCRYPTION_KEY ?? '').trim();
  if (!keyStr) {
    throw new Error('WHATSAPP_ENCRYPTION_KEY is not configured');
  }

  // 64-character hex -> 32 bytes
  if (/^[0-9a-fA-F]{64}$/.test(keyStr)) {
    return Buffer.from(keyStr, 'hex');
  }

  // Base64 -> check if decodes to 32 bytes
  try {
    const b64 = Buffer.from(keyStr, 'base64');
    if (b64.length === 32) {
      return b64;
    }
  } catch {
    // ignore base64 parse error
  }

  // Raw UTF-8 32 bytes
  const utf8 = Buffer.from(keyStr, 'utf8');
  if (utf8.length === 32) {
    return utf8;
  }

  throw new Error('WHATSAPP_ENCRYPTION_KEY must represent 32 bytes (64 hex chars, 44 base64 chars, or 32 utf8 bytes)');
}

/**
 * Checks whether a value is already encrypted with our versioned AES-256-GCM envelope.
 */
export function isEncryptedSecret(value?: string | null): boolean {
  return typeof value === 'string' && value.startsWith(ENCRYPTION_PREFIX);
}

/**
 * Encrypts sensitive credential strings using AES-256-GCM.
 * Format: enc:v1:<iv_base64>:<tag_base64>:<ciphertext_base64>
 */
export function encryptSecret(plaintext: string | null | undefined, customKey?: string): string | null {
  if (plaintext === null || plaintext === undefined) return null;
  const trimmed = String(plaintext);
  if (!trimmed) return null;
  if (isEncryptedSecret(trimmed)) return trimmed;

  const key = resolveAesKey(customKey);
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([cipher.update(trimmed, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `${ENCRYPTION_PREFIX}${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

/**
 * Decrypts AES-256-GCM secrets. Preserves backward compatibility with legacy plaintext records.
 */
export function decryptSecret(value: string | null | undefined, customKey?: string): string | null {
  if (value === null || value === undefined) return null;
  const str = String(value);
  if (!str) return null;

  if (!isEncryptedSecret(str)) {
    // Legacy plaintext record compatibility
    return str;
  }

  const payload = str.slice(ENCRYPTION_PREFIX.length);
  const parts = payload.split(':');
  if (parts.length !== 3) {
    throw new Error('Malformed encrypted credential payload');
  }

  const [ivB64, tagB64, cipherB64] = parts;
  const key = resolveAesKey(customKey);
  const iv = Buffer.from(ivB64, 'base64');
  const tag = Buffer.from(tagB64, 'base64');
  const ciphertext = Buffer.from(cipherB64, 'base64');

  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
}

/**
 * Masks sensitive strings so credentials are never returned over GET APIs.
 */
export function maskSecret(value: string | null | undefined, visibleTail = 4): string | null {
  if (!value) return null;
  const plain = isEncryptedSecret(value) ? 'configured-secret' : String(value);
  if (plain.length <= visibleTail * 2) {
    return '••••••••';
  }
  const head = plain.slice(0, Math.min(4, visibleTail));
  const tail = plain.slice(-visibleTail);
  return `${head}••••••••${tail}`;
}

/**
 * Detects whether an incoming form value is a masked placeholder rather than a new secret.
 */
export function isMaskedPlaceholder(value: string | null | undefined): boolean {
  if (value === null || value === undefined) return false;
  const str = String(value).trim();
  if (!str) return false;
  return str.includes('••••') || /^\*{4,}$/.test(str) || str.includes('***');
}

/**
 * Constant-time string comparison.
 */
export function timingSafeEqualStrings(a?: string | null, b?: string | null): boolean {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    // Dummy compare to avoid timing leaks on length mismatch
    timingSafeEqual(bufA, Buffer.alloc(bufA.length));
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

/**
 * Computes and verifies Meta X-Hub-Signature-256 HMAC signature against raw HTTP body.
 */
export function verifyMetaWebhookSignature(
  rawBody: Buffer | string | undefined,
  signatureHeader: string | undefined,
  appSecret: string | null | undefined,
): boolean {
  if (!rawBody || !signatureHeader || !appSecret) return false;
  const headerStr = String(signatureHeader).trim();
  if (!headerStr.startsWith('sha256=')) return false;

  const providedHex = headerStr.slice('sha256='.length).trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(providedHex)) return false;

  const expectedHex = createHmac('sha256', appSecret)
    .update(typeof rawBody === 'string' ? Buffer.from(rawBody, 'utf8') : rawBody)
    .digest('hex')
    .toLowerCase();

  return timingSafeEqual(Buffer.from(providedHex, 'hex'), Buffer.from(expectedHex, 'hex'));
}

