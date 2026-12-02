// Monthly sending quota ledger. Shared by the app (test sends, start checks) and the worker.
import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";

const NO_LIMIT = 2_000_000_000;

export const currentPeriod = (d = new Date()) => d.toISOString().slice(0, 7); // "YYYY-MM" (UTC)

export function nextPeriodStart(d = new Date()) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
}

export async function getUsed(userId: string, period = currentPeriod()) {
  const [row] = await db
    .select({ n: schema.userUsage.emailsSent })
    .from(schema.userUsage)
    .where(and(eq(schema.userUsage.userId, userId), eq(schema.userUsage.period, period)));
  return row?.n ?? 0;
}

export async function remaining(userId: string, limit: number) {
  if (!Number.isFinite(limit)) return Infinity;
  return Math.max(0, limit - (await getUsed(userId)));
}

/**
 * Atomically claims up to `n` sends from this month's quota and returns how many were granted
 * (0 when the limit is reached). Atomic so campaigns running in parallel can't overshoot.
 */
export async function reserve(userId: string, n: number, limit: number): Promise<number> {
  if (n <= 0) return 0;
  const cap = Number.isFinite(limit) ? limit : NO_LIMIT;
  const period = currentPeriod();
  await db.execute(sql`INSERT IGNORE INTO user_usage (user_id, period, emails_sent) VALUES (${userId}, ${period}, 0)`);
  for (let attempt = 0; attempt < 3; attempt++) {
    const [res] = (await db.execute(sql`
      UPDATE user_usage SET emails_sent = emails_sent + ${n}
      WHERE user_id = ${userId} AND period = ${period} AND emails_sent + ${n} <= ${cap}`)) as unknown as [
      { affectedRows: number },
    ];
    if (res.affectedRows) return n;
    const room = Math.max(0, cap - (await getUsed(userId, period)));
    if (room === 0) return 0;
    n = Math.min(n, room);
  }
  return 0;
}

/** Gives back reservations for recipients whose send failed. */
export async function refund(userId: string, n: number) {
  if (n <= 0) return;
  const period = currentPeriod();
  await db.execute(sql`
    UPDATE user_usage SET emails_sent = GREATEST(0, emails_sent - ${n})
    WHERE user_id = ${userId} AND period = ${period}`);
}
