import "server-only";
import { headers } from "next/headers";
import { and, eq, gte, lt, sql } from "drizzle-orm";
import { db, schema } from "@/db";

// Fixed 15-minute windows; a key's count is the current window plus the previous one,
// which approximates a 15–30 minute sliding window.
const WINDOW_MS = 15 * 60 * 1000;

const windowStart = (offset = 0) => new Date((Math.floor(Date.now() / WINDOW_MS) - offset) * WINDOW_MS);

/** Best-effort client IP. Spoofable headers only feed secondary limits; email keys carry the weight. */
export async function clientIp() {
  const h = await headers();
  const xff = h.get("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean);
  return h.get("x-real-ip") ?? xff?.at(-1) ?? "unknown";
}

async function count(key: string) {
  const [row] = await db
    .select({ n: sql<number>`COALESCE(SUM(${schema.authAttempts.count}), 0)` })
    .from(schema.authAttempts)
    .where(and(eq(schema.authAttempts.key, key), gte(schema.authAttempts.windowStart, windowStart(1))));
  return Number(row?.n ?? 0);
}

/** True when any key has reached its limit. */
export async function isThrottled(limits: [key: string, max: number][]) {
  for (const [key, max] of limits) if ((await count(key)) >= max) return true;
  return false;
}

export async function recordFailure(...keys: string[]) {
  const start = windowStart();
  for (const key of keys) {
    await db
      .insert(schema.authAttempts)
      .values({ key, windowStart: start, count: 1 })
      .onDuplicateKeyUpdate({ set: { count: sql`${schema.authAttempts.count} + 1` } });
  }
  // Prune now and then instead of running a cron.
  if (Math.random() < 0.02) {
    await db.delete(schema.authAttempts).where(lt(schema.authAttempts.windowStart, new Date(Date.now() - 24 * 3600 * 1000))).catch(() => {});
  }
}

export async function clearFailures(...keys: string[]) {
  for (const key of keys) await db.delete(schema.authAttempts).where(eq(schema.authAttempts.key, key));
}

export const THROTTLED = "Too many attempts. Wait 15 minutes and try again.";
