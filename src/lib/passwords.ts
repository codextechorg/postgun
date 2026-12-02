import "server-only";
import bcrypt from "bcryptjs";

export const PASSWORD_MIN = 10;
// bcrypt only looks at the first 72 bytes and bcryptjs silently drops the rest,
// so longer passwords are refused rather than truncated.
const PASSWORD_MAX_BYTES = 72;
const BCRYPT_COST = 12;

// The most common passwords that still pass the length rule.
const COMMON = new Set([
  "1234567890", "12345678910", "0123456789", "1111111111", "0000000000", "1234512345",
  "qwertyuiop", "password12", "password123", "password1234", "passw0rd123", "iloveyou12",
  "qwerty1234", "qwerty12345", "1q2w3e4r5t", "1qaz2wsx3edc", "abcdefghij", "abc1234567",
  "letmein123", "welcome123", "admin12345", "football123", "princess12", "sunshine12",
  "mailgun123", "postgun123", "trustno1234", "dragon1234", "monkey1234", "starwars12",
]);

/** Returns a reason the new password is not acceptable, or null. */
export function passwordProblem(password: string, email?: string): string | null {
  if (password.length < PASSWORD_MIN) return `Password must be at least ${PASSWORD_MIN} characters`;
  if (Buffer.byteLength(password, "utf8") > PASSWORD_MAX_BYTES) return "Password is too long (72 bytes at most)";
  const lower = password.toLowerCase();
  if (COMMON.has(lower) || /^(.)\1+$/.test(password)) return "That password is too common. Choose another.";
  if (email) {
    const e = email.toLowerCase();
    if (lower === e || lower === e.split("@")[0]) return "Password can't be your email address";
  }
  return null;
}

/** A random temporary password an admin can read out to a user: 4 groups of 4 unambiguous characters. */
export function temporaryPassword() {
  const alphabet = "abcdefghjkmnpqrstuvwxyzACDEFGHJKMNPQRTUVWXY23456789";
  const bytes = crypto.getRandomValues(new Uint32Array(16));
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
  return chars.match(/.{4}/g)!.join("-");
}

export const hashPassword = (password: string) => bcrypt.hash(password, BCRYPT_COST);

// Compared against when the email doesn't exist, so a wrong email takes as long as a wrong password.
// Precomputed (cost 12) so module load doesn't block on hashing.
const DUMMY_HASH = "$2b$12$VK9WIVuo2LzYlOOqAHrE9.U6brf6GI3QuhQvoDb2gsJ.M54OZiqLm";

export async function verifyPassword(password: string, hash: string | null | undefined) {
  const ok = await bcrypt.compare(password, hash ?? DUMMY_HASH);
  return Boolean(hash) && ok;
}
