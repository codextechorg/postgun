// Background sender. Run alongside the web app: `npm run worker`.
// Claims queued/sending campaigns with a DB lock, so several workers can run safely.
import "dotenv/config";
import fs from "node:fs/promises";
import os from "node:os";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { runCampaign } from "@/lib/sender";

const CONCURRENCY = Number(process.env.WORKER_CONCURRENCY ?? 3);
const POLL_MS = 3_000;
const LOCK_TTL_SECONDS = 120;
// Touched after every poll that reaches the database; the container healthcheck reads its age.
const ALIVE_FILE = "/tmp/postgun-worker-alive";
const workerId = `${os.hostname()}-${process.pid}`.slice(0, 40);

const active = new Map<string, string>(); // campaignId -> lock token
let stopping = false;

const log = (m: string) => console.log(`[${new Date().toISOString()}] ${m}`);

async function claim(): Promise<{ id: string; token: string } | null> {
  const token = `${workerId}:${randomUUID().slice(0, 8)}`;
  // MariaDB supports UPDATE ... ORDER BY ... LIMIT, which makes the claim atomic.
  const [res] = (await db.execute(sql`
    UPDATE campaigns SET locked_by = ${token}, locked_at = UTC_TIMESTAMP()
    WHERE status IN ('queued', 'sending')
      AND user_id NOT IN (SELECT id FROM users WHERE suspended_at IS NOT NULL)
      AND (locked_at IS NULL OR locked_at < UTC_TIMESTAMP() - INTERVAL ${LOCK_TTL_SECONDS} SECOND)
    ORDER BY created_at
    LIMIT 1`)) as unknown as [{ affectedRows: number }];
  if (!res.affectedRows) return null;
  const [rows] = (await db.execute(sql`SELECT id FROM campaigns WHERE locked_by = ${token}`)) as unknown as [
    { id: string }[],
  ];
  return rows[0] ? { id: rows[0].id, token } : null;
}

async function heartbeat(id: string, token: string) {
  const [res] = (await db.execute(
    sql`UPDATE campaigns SET locked_at = UTC_TIMESTAMP() WHERE id = ${id} AND locked_by = ${token}`,
  )) as unknown as [{ affectedRows: number }];
  return res.affectedRows > 0;
}

async function release(id: string, token: string) {
  await db.execute(sql`UPDATE campaigns SET locked_by = NULL, locked_at = NULL WHERE id = ${id} AND locked_by = ${token}`);
}

async function tick() {
  while (!stopping && active.size < CONCURRENCY) {
    const job = await claim();
    if (!job) return;
    active.set(job.id, job.token);
    log(`claimed campaign ${job.id}`);
    runCampaign(job.id, () => heartbeat(job.id, job.token), log)
      .catch((err) => log(`campaign ${job.id} crashed: ${err?.stack ?? err}`))
      .finally(async () => {
        await release(job.id, job.token).catch(() => {});
        active.delete(job.id);
      });
  }
}

async function main() {
  log(`worker ${workerId} started (concurrency ${CONCURRENCY})`);
  while (!stopping) {
    try {
      await tick();
      await fs.writeFile(ALIVE_FILE, String(Date.now()));
    } catch (err) {
      log(`poll error: ${(err as Error).message}`);
    }
    await new Promise((r) => setTimeout(r, POLL_MS));
  }
}

async function shutdown() {
  if (stopping) return;
  stopping = true;
  log("shutting down, releasing locks");
  // Release locks so another worker can resume immediately instead of waiting for the TTL.
  await Promise.all([...active].map(([id, token]) => release(id, token).catch(() => {})));
  process.exit(0);
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

main();
