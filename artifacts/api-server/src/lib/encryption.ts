import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "crypto";

const ALGORITHM = "aes-256-gcm";

let _key: Buffer | null = null;
function getKey(): Buffer {
  if (!_key) {
    const secret = process.env.SESSION_SECRET;
    if (!secret) {
      throw new Error("SESSION_SECRET env var is required for calendar token encryption. Set it before starting the server.");
    }
    _key = scryptSync(secret, "aliph_calendar_token_salt_v1", 32) as Buffer;
  }
  return _key;
}

export function encryptToken(plaintext: string): string {
  const key = getKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `enc:${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptToken(ciphertext: string): string {
  if (!ciphertext.startsWith("enc:")) {
    return ciphertext;
  }
  const [, ivHex, authTagHex, encryptedHex] = ciphertext.split(":");
  if (!ivHex || !authTagHex || !encryptedHex) return ciphertext;
  try {
    const key = getKey();
    const iv = Buffer.from(ivHex, "hex");
    const authTag = Buffer.from(authTagHex, "hex");
    const encrypted = Buffer.from(encryptedHex, "hex");
    const decipher = createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
  } catch {
    return ciphertext;
  }
}

const oauthNonces = new Map<string, { userId: number; expiresAt: number }>();

export function createOAuthNonce(userId: number): string {
  const nonce = randomBytes(32).toString("hex");
  const expiresAt = Date.now() + 10 * 60 * 1000;
  oauthNonces.set(nonce, { userId, expiresAt });
  for (const [key, val] of oauthNonces) {
    if (val.expiresAt < Date.now()) oauthNonces.delete(key);
  }
  return nonce;
}

export function consumeOAuthNonce(nonce: string): number | null {
  const entry = oauthNonces.get(nonce);
  if (!entry) return null;
  oauthNonces.delete(nonce);
  if (entry.expiresAt < Date.now()) return null;
  return entry.userId;
}
