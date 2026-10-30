import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

// Any long random string works; it is stretched to a 256-bit key.
function key() {
  const raw = process.env.ENCRYPTION_KEY;
  if (!raw || raw.length < 32) throw new Error("ENCRYPTION_KEY must be set to a random string of 32+ characters");
  return createHash("sha256").update(raw).digest();
}

// AES-256-GCM: iv.tag.ciphertext, all base64url.
export function encrypt(plain: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), enc].map((b) => b.toString("base64url")).join(".");
}

export function decrypt(payload: string) {
  const [iv, tag, enc] = payload.split(".").map((p) => Buffer.from(p, "base64url"));
  const decipher = createDecipheriv("aes-256-gcm", key(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
}

function sign(value: string) {
  return createHmac("sha256", process.env.SESSION_SECRET!).update(value).digest("base64url").slice(0, 32);
}

// Stateless unsubscribe token: no DB row per recipient needed.
export function unsubscribeToken(userId: string, email: string) {
  const body = Buffer.from(`${userId}:${email}`).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function readUnsubscribeToken(token: string) {
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = Buffer.from(sign(body));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  const decoded = Buffer.from(body, "base64url").toString("utf8");
  const idx = decoded.indexOf(":");
  if (idx < 0) return null;
  return { userId: decoded.slice(0, idx), email: decoded.slice(idx + 1) };
}

const appUrl = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

// Link shown in the email body.
export function unsubscribeUrl(userId: string, email: string) {
  return `${appUrl()}/u/${unsubscribeToken(userId, email)}`;
}

// Target of the List-Unsubscribe header (accepts one-click POST).
export function oneClickUnsubscribeUrl(userId: string, email: string) {
  return `${appUrl()}/api/unsubscribe/${unsubscribeToken(userId, email)}`;
}
