import "server-only";
import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { headers } from "next/headers";
import { and, eq, gte, lt, sql } from "drizzle-orm";
import { db, schema } from "@/db";

// Fixed 15-minute windows; a key's count is the current window plus the previous one,
// which approximates a 15–30 minute sliding window.
const WINDOW_MS = 15 * 60 * 1000;

const windowStart = (offset = 0) => new Date((Math.floor(Date.now() / WINDOW_MS) - offset) * WINDOW_MS);

// Keys can contain client input (email, IP), so store a fixed-length hash.
const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");

/**
 * Client IP from the header the reverse proxy sets and overwrites (Traefik/nginx: X-Real-IP;
 * behind Cloudflare set CLIENT_IP_HEADER=cf-connecting-ip). Null when absent, so callers skip
 * IP-only limits instead of putting every visitor in one shared bucket.
 */
let warnedNoIp = false;

export async function clientIp(): Promise<string | null> {
  // The proxy must overwrite this header; anything that isn't a well-formed IP is ignored.
  const value = (await headers()).get(process.env.CLIENT_IP_HEADER || "x-real-ip")?.trim() ?? "";
  if (isIP(value)) return value;
  if (!warnedNoIp) {
    warnedNoIp = true;
    console.warn(`No valid client IP in the "${process.env.CLIENT_IP_HEADER || "x-real-ip"}" header; per-IP limits are degraded. Set CLIENT_IP_HEADER to the header your proxy sets.`);
  }
  return null;
}

async function count(key: string) {
  const [row] = await db
    .select({ n: sql<number>`COALESCE(SUM(${schema.authAttempts.count}), 0)` })
    .from(schema.authAttempts)
    .where(and(eq(schema.authAttempts.key, hashKey(key)), gte(schema.authAttempts.windowStart, windowStart(1))));
  return Number(row?.n ?? 0);
}

async function bump(key: string, by: number) {
  await db
    .insert(schema.authAttempts)
    .values({ key: hashKey(key), windowStart: windowStart(), count: Math.max(by, 0) })
    .onDuplicateKeyUpdate({ set: { count: sql`GREATEST(${schema.authAttempts.count} + ${by}, 0)` } });
}

/**
 * Counts an attempt against every key first, then checks the limits. Recording before checking
 * means parallel requests can't all slip under the limit. Returns true when any limit is exceeded.
 */
export async function hit(limits: [key: string, max: number][]): Promise<boolean> {
  for (const [key] of limits) await bump(key, 1);
  // Prune now and then instead of running a cron.
  if (Math.random() < 0.02) {
    await db.delete(schema.authAttempts).where(lt(schema.authAttempts.windowStart, new Date(Date.now() - 24 * 3600 * 1000))).catch(() => {});
  }
  for (const [key, max] of limits) if ((await count(key)) > max) return true;
  return false;
}

/** Takes back one attempt (e.g. a successful sign-in shouldn't count against the email). */
export async function forgive(...keys: string[]) {
  for (const key of keys) await bump(key, -1);
}

export async function clear(...keys: string[]) {
  for (const key of keys) await db.delete(schema.authAttempts).where(eq(schema.authAttempts.key, hashKey(key)));
}

export const THROTTLED = "Too many attempts. Wait 15 minutes and try again.";
