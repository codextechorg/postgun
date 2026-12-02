import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "pg_session";
const MAX_AGE = 60 * 60 * 24 * 30;

function secret() {
  return new TextEncoder().encode(process.env.SESSION_SECRET);
}

// `ver` is the user's sessionVersion when the token was issued; bumping the column revokes older tokens.
export async function createSession(userId: string, version: number) {
  const token = await new SignJWT({ sub: userId, ver: version })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function readSession(): Promise<{ userId: string; version: number } | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (!payload.sub) return null;
    // Tokens issued before session versions existed carry no `ver`; they match the column's default of 0.
    return { userId: payload.sub, version: typeof payload.ver === "number" ? payload.ver : 0 };
  } catch {
    return null;
  }
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

// "Known device" cookie, set after a successful sign-in. Sign-ins from a device that has signed in
// to this email before use their own, higher per-email counter, so a stranger hammering an address can't lock its
// owner out (OWASP "device cookies"). It holds a hash of the email, never the email itself.
const DEVICE_COOKIE = "pg_device";
const DEVICE_MAX_AGE = 60 * 60 * 24 * 365;

async function emailTag(email: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(email));
  return Buffer.from(digest).toString("base64url");
}

export async function rememberDevice(email: string) {
  const token = await new SignJWT({ dev: await emailTag(email) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${DEVICE_MAX_AGE}s`)
    .sign(secret());
  (await cookies()).set(DEVICE_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DEVICE_MAX_AGE,
  });
}

export async function isKnownDevice(email: string) {
  const token = (await cookies()).get(DEVICE_COOKIE)?.value;
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    return payload.dev === (await emailTag(email));
  } catch {
    return false;
  }
}
