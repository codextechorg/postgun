// Campaign send engine. Runs inside the worker process (and for test sends in the app).
import { randomInt } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Campaign, CampaignRecipient, MailgunAccount } from "@/db/schema";
import { decrypt, oneClickUnsubscribeUrl, unsubscribeUrl } from "./crypto";
import {
  type Attachment,
  type MailgunCredentials,
  MailgunError,
  fetchSuppressions,
  sendMessage,
} from "./mailgun";
import { UNSUBSCRIBE_TAG, ensureUnsubscribe, render, renderFilename, toMailgunTemplate } from "./merge";
import { campaignDir } from "./storage";

const BATCH_SIZE = 500; // Mailgun allows up to 1000 recipients per batch call
const SINGLE_CHUNK = 50;
const SINGLE_CONCURRENCY = 5;
const MAX_ATTEMPTS = 3;
const MAX_MESSAGE_BYTES = 24 * 1024 * 1024; // Mailgun limit is 25MB including the body
const ROTATE_EVERY = 100; // recipients per sender address when rotation is on

export class FatalSendError extends Error {}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function credentials(account: MailgunAccount): MailgunCredentials {
  return { apiKey: decrypt(account.apiKeyEnc), domain: account.domain, region: account.region };
}

const cleanName = (name: string) => name.replace(/["<>\r\n]/g, "").trim();

export function fromHeader(
  campaign: Pick<Campaign, "fromName" | "fromLocal">,
  account: MailgunAccount,
  local = campaign.fromLocal || account.defaultFromLocal,
) {
  const name = cleanName(campaign.fromName || account.defaultFromName);
  return `"${name}" <${local}@${account.domain}>`;
}

const LOCAL_CHARS = "abcdefghijklmnopqrstuvwxyz0123456789";

// e.g. "k3f9x2qa": starts with a letter so it reads like a mailbox, not an id.
function randomLocal() {
  let local = LOCAL_CHARS[randomInt(26)];
  for (let i = 1; i < 8; i++) local += LOCAL_CHARS[randomInt(LOCAL_CHARS.length)];
  return local;
}

// Hands out the address (part before @) to send from, switching every ROTATE_EVERY recipients.
// With rotation on, it picks a different address from the campaign's pool, or generates a random one
// when the pool only holds the main address.
class SenderRotation {
  private readonly pool: string[];
  private readonly generate: boolean;
  private current = "";
  private left = 0;

  constructor(campaign: Pick<Campaign, "fromLocal" | "rotateFromLocal" | "fromLocals">, account: MailgunAccount) {
    const main = campaign.fromLocal || account.defaultFromLocal;
    const extra = campaign.rotateFromLocal ? (campaign.fromLocals ?? []) : [];
    this.pool = [...new Set([main, ...extra])];
    this.generate = campaign.rotateFromLocal && this.pool.length === 1;
  }

  get rotating() {
    return this.generate || this.pool.length > 1;
  }

  take(count: number) {
    if (this.left <= 0) {
      const choices = this.pool.filter((l) => l !== this.current);
      if (this.generate) this.current = randomLocal();
      else this.current = choices.length ? choices[randomInt(choices.length)] : this.pool[0];
      this.left = ROTATE_EVERY;
    }
    this.left -= count;
    return this.current;
  }
}

async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (err instanceof MailgunError && (err.status === 401 || err.status === 403)) {
        throw new FatalSendError(`Mailgun rejected the API key or domain (${err.status}). Check the connection.`);
      }
      if (err instanceof MailgunError && err.permanent) throw err;
      if (attempt >= MAX_ATTEMPTS) throw err;
      const rateLimited = err instanceof MailgunError && err.status === 429;
      await sleep(rateLimited ? 15_000 * attempt : 2_000 * attempt);
    }
  }
}

async function loadSharedAttachments(campaignId: string): Promise<Attachment[]> {
  const files = await db
    .select()
    .from(schema.campaignFiles)
    .where(and(eq(schema.campaignFiles.campaignId, campaignId), eq(schema.campaignFiles.kind, "shared")));
  const dir = campaignDir(campaignId, "shared");
  return Promise.all(
    files.map(async (f) => ({
      filename: f.filename,
      data: new Blob([new Uint8Array(await fs.readFile(path.join(dir, f.filename)))]),
    })),
  );
}

const LIST_UNSUBSCRIBE = "list_unsubscribe_url";

function recipientData(userId: string, email: string, data: Record<string, string>) {
  return {
    ...data,
    email,
    [UNSUBSCRIBE_TAG]: unsubscribeUrl(userId, email),
    [LIST_UNSUBSCRIBE]: oneClickUnsubscribeUrl(userId, email),
  };
}

function unsubscribeHeaders(url: string) {
  return { "List-Unsubscribe": `<${url}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" };
}

// Pulls Mailgun bounces/complaints/unsubscribes into our suppression list.
export async function syncSuppressions(userId: string, account: MailgunAccount) {
  const creds = credentials(account);
  const kinds = [
    ["bounces", "bounce"],
    ["complaints", "complaint"],
    ["unsubscribes", "unsubscribe"],
  ] as const;
  let added = 0;
  for (const [kind, reason] of kinds) {
    const emails = await fetchSuppressions(creds, kind);
    for (let i = 0; i < emails.length; i += 1000) {
      const rows = emails.slice(i, i + 1000).map((email) => ({ userId, email, reason }));
      const [res] = await db.insert(schema.suppressions).ignore().values(rows);
      added += res.affectedRows;
    }
  }
  return added;
}

// Snapshots the list into campaign_recipients, marking suppressed addresses as skipped.
async function buildRecipients(campaign: Campaign) {
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(schema.campaignRecipients)
    .where(eq(schema.campaignRecipients.campaignId, campaign.id));
  if (Number(count) > 0 || !campaign.listId) return;

  await db.execute(sql`
    INSERT IGNORE INTO campaign_recipients (campaign_id, email, data, status, error)
    SELECT ${campaign.id}, c.email, c.data,
      IF(s.id IS NULL, 'pending', 'skipped'),
      IF(s.id IS NULL, NULL, CONCAT('Suppressed: ', s.reason))
    FROM contacts c
    LEFT JOIN suppressions s ON s.user_id = ${campaign.userId} AND s.email = c.email
    WHERE c.list_id = ${campaign.listId}
    ORDER BY c.id`);
}

export async function refreshCounts(campaignId: string) {
  const rows = await db
    .select({ status: schema.campaignRecipients.status, n: sql<number>`count(*)` })
    .from(schema.campaignRecipients)
    .where(eq(schema.campaignRecipients.campaignId, campaignId))
    .groupBy(schema.campaignRecipients.status);
  const by = Object.fromEntries(rows.map((r) => [r.status, Number(r.n)]));
  const counts = {
    total: rows.reduce((a, r) => a + Number(r.n), 0),
    sent: by.sent ?? 0,
    failed: by.failed ?? 0,
    skipped: by.skipped ?? 0,
  };
  await db.update(schema.campaigns).set(counts).where(eq(schema.campaigns.id, campaignId));
  return { ...counts, pending: by.pending ?? 0 };
}

async function markSent(ids: number[], messageId: string) {
  await db
    .update(schema.campaignRecipients)
    .set({ status: "sent", messageId, error: null, sentAt: new Date(), attempts: sql`attempts + 1` })
    .where(inArray(schema.campaignRecipients.id, ids));
}

async function markFailed(ids: number[], error: string) {
  await db
    .update(schema.campaignRecipients)
    .set({ status: "failed", error: error.slice(0, 1000), attempts: sql`attempts + 1` })
    .where(inArray(schema.campaignRecipients.id, ids));
}

type Ctx = {
  campaign: Campaign;
  account: MailgunAccount;
  creds: MailgunCredentials;
  shared: Attachment[];
  html: string;
  sender: SenderRotation;
};

async function sendBatch(ctx: Ctx, recipients: CampaignRecipient[]) {
  // Body values are HTML-escaped (h_ prefix), subject values are raw (t_ prefix).
  const vars: Record<string, Record<string, string>> = {};
  for (const r of recipients) {
    const data = recipientData(ctx.campaign.userId, r.email, r.data);
    const entry: Record<string, string> = {};
    for (const [k, v] of Object.entries(data)) {
      entry[`t_${k}`] = v;
      entry[`h_${k}`] = render(`{{${k}}}`, data, { html: true });
    }
    vars[r.email] = entry;
  }
  // Make sure every referenced tag exists for every recipient, or Mailgun prints it literally.
  const keys = new Set(Object.values(vars).flatMap(Object.keys));
  for (const entry of Object.values(vars)) for (const k of keys) entry[k] ??= "";

  const ids = recipients.map((r) => r.id);
  try {
    const messageId = await withRetry(() =>
      sendMessage(ctx.creds, {
        from: fromHeader(ctx.campaign, ctx.account, ctx.sender.take(recipients.length)),
        to: recipients.map((r) => r.email),
        subject: toMailgunTemplate(ctx.campaign.subject, "t_"),
        html: toMailgunTemplate(ctx.html, "h_"),
        replyTo: ctx.campaign.replyTo || undefined,
        attachments: ctx.shared,
        recipientVariables: vars,
        headers: unsubscribeHeaders(`%recipient.t_${LIST_UNSUBSCRIBE}%`),
        tags: [`campaign-${ctx.campaign.id}`],
        variables: { campaign_id: ctx.campaign.id },
      }),
    );
    await markSent(ids, messageId);
  } catch (err) {
    if (err instanceof FatalSendError) throw err;
    await markFailed(ids, (err as Error).message);
  }
}

async function sendOne(ctx: Ctx, r: CampaignRecipient) {
  const from = ctx.sender.take(1);
  const data = recipientData(ctx.campaign.userId, r.email, r.data);
  const attachments = [...ctx.shared];

  if (ctx.campaign.recipientFilePattern) {
    const source = renderFilename(ctx.campaign.recipientFilePattern, data);
    const filePath = path.join(campaignDir(ctx.campaign.id, "bundle"), source);
    let buf: Buffer;
    try {
      buf = await fs.readFile(filePath);
    } catch {
      await markFailed([r.id], `Attachment not found: ${source}`);
      return;
    }
    const renamed = ctx.campaign.recipientFileRename
      ? renderFilename(ctx.campaign.recipientFileRename, data)
      : "";
    attachments.push({ filename: renamed || source, data: new Blob([new Uint8Array(buf)]) });
  }

  try {
    const messageId = await withRetry(() =>
      sendMessage(ctx.creds, {
        from: fromHeader(ctx.campaign, ctx.account, from),
        to: r.email,
        subject: render(ctx.campaign.subject, data, { html: false }),
        html: render(ctx.html, data, { html: true }),
        replyTo: ctx.campaign.replyTo || undefined,
        attachments,
        headers: unsubscribeHeaders(data[LIST_UNSUBSCRIBE]),
        tags: [`campaign-${ctx.campaign.id}`],
        variables: { campaign_id: ctx.campaign.id },
      }),
    );
    await markSent([r.id], messageId);
  } catch (err) {
    if (err instanceof FatalSendError) throw err;
    await markFailed([r.id], (err as Error).message);
  }
}

async function currentStatus(campaignId: string) {
  const [row] = await db
    .select({ status: schema.campaigns.status })
    .from(schema.campaigns)
    .where(eq(schema.campaigns.id, campaignId));
  return row?.status;
}

/**
 * Sends a claimed campaign until it finishes, is paused/canceled, or loses its lock.
 * `heartbeat` refreshes the lock and returns false when another worker took over.
 */
export async function runCampaign(campaignId: string, heartbeat: () => Promise<boolean>, log: (m: string) => void) {
  const [campaign] = await db.select().from(schema.campaigns).where(eq(schema.campaigns.id, campaignId));
  if (!campaign) return;

  const fail = async (message: string) => {
    log(`campaign ${campaignId} failed: ${message}`);
    await db
      .update(schema.campaigns)
      .set({ status: "failed", lastError: message, finishedAt: new Date() })
      .where(eq(schema.campaigns.id, campaignId));
  };

  const [account] = campaign.accountId
    ? await db.select().from(schema.mailgunAccounts).where(eq(schema.mailgunAccounts.id, campaign.accountId))
    : [];
  if (!account) return fail("The Mailgun connection for this campaign no longer exists.");

  try {
    const creds = credentials(account);

    if (campaign.status === "queued") {
      log(`preparing campaign ${campaignId}`);
      try {
        await syncSuppressions(campaign.userId, account);
      } catch (err) {
        // Best effort: keys restricted to sending get 401 on the suppression endpoints
        // but can still send. A truly bad key fails on the first send in withRetry.
        log(`suppression sync skipped: ${(err as Error).message}`);
      }
      await buildRecipients(campaign);
      await db
        .update(schema.campaigns)
        .set({ status: "sending", startedAt: campaign.startedAt ?? new Date(), lastError: null })
        .where(eq(schema.campaigns.id, campaignId));
    }

    const shared = await loadSharedAttachments(campaignId);
    const sharedBytes = shared.reduce((a, f) => a + f.data.size, 0);
    if (sharedBytes > MAX_MESSAGE_BYTES) throw new FatalSendError("Shared attachments exceed Mailgun's 25MB limit.");

    const ctx: Ctx = {
      campaign,
      account,
      creds,
      shared,
      html: ensureUnsubscribe(campaign.html),
      sender: new SenderRotation(campaign, account),
    };
    const single = Boolean(campaign.recipientFilePattern);

    while (true) {
      if ((await currentStatus(campaignId)) !== "sending" || !(await heartbeat())) {
        log(`campaign ${campaignId} stopped (paused, canceled or lock lost)`);
        return;
      }
      const batch = await db
        .select()
        .from(schema.campaignRecipients)
        .where(and(eq(schema.campaignRecipients.campaignId, campaignId), eq(schema.campaignRecipients.status, "pending")))
        .orderBy(schema.campaignRecipients.id)
        .limit(single ? SINGLE_CHUNK : BATCH_SIZE);
      if (!batch.length) break;

      if (single) {
        let next = 0;
        await Promise.all(
          Array.from({ length: SINGLE_CONCURRENCY }, async () => {
            while (next < batch.length) await sendOne(ctx, batch[next++]);
          }),
        );
      } else if (ctx.sender.rotating) {
        // One Mailgun call carries one From header, so split the batch at each address change.
        for (let i = 0; i < batch.length; i += ROTATE_EVERY) await sendBatch(ctx, batch.slice(i, i + ROTATE_EVERY));
      } else {
        await sendBatch(ctx, batch);
      }
      const counts = await refreshCounts(campaignId);
      log(`campaign ${campaignId}: ${counts.sent} sent, ${counts.failed} failed, ${counts.pending} pending`);
    }

    await refreshCounts(campaignId);
    await db
      .update(schema.campaigns)
      .set({ status: "completed", finishedAt: new Date() })
      .where(and(eq(schema.campaigns.id, campaignId), eq(schema.campaigns.status, "sending")));
    log(`campaign ${campaignId} completed`);
  } catch (err) {
    await refreshCounts(campaignId).catch(() => {});
    await fail(err instanceof Error ? err.message : String(err));
  }
}

// One-off preview email with the first contact's data (or sample values).
export async function sendTest(campaign: Campaign, account: MailgunAccount, to: string, sample: Record<string, string>) {
  const data = recipientData(campaign.userId, to, { ...sample });
  const shared = await loadSharedAttachments(campaign.id);
  return sendMessage(credentials(account), {
    from: fromHeader(campaign, account),
    to,
    subject: `[Test] ${render(campaign.subject, data, { html: false })}`,
    html: render(ensureUnsubscribe(campaign.html), data, { html: true }),
    replyTo: campaign.replyTo || undefined,
    attachments: shared,
    tags: ["test"],
  });
}
