import "server-only";
import fs from "node:fs/promises";
import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Campaign } from "@/db/schema";
import { renderFilename } from "./merge";
import { FEATURE_LABELS, type PlanUser, hasFeature, monthlyLimit } from "./plans";
import { remaining } from "./usage";
import { campaignDir } from "./storage";

export async function getOwnCampaign(userId: string, id: string) {
  const [campaign] = await db
    .select()
    .from(schema.campaigns)
    .where(and(eq(schema.campaigns.id, id), eq(schema.campaigns.userId, userId)));
  return campaign ?? null;
}

export async function listContactCount(listId: string | null) {
  if (!listId) return 0;
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)` })
    .from(schema.contacts)
    .where(eq(schema.contacts.listId, listId));
  return Number(n);
}

export async function firstContact(listId: string | null) {
  if (!listId) return null;
  const [c] = await db.select().from(schema.contacts).where(eq(schema.contacts.listId, listId)).orderBy(schema.contacts.id).limit(1);
  return c ?? null;
}

// For per-recipient attachments: how many contacts have a matching file in the bundle.
export async function checkBundle(campaign: Campaign) {
  if (!campaign.recipientFilePattern || !campaign.listId) return null;
  let files: string[] = [];
  try {
    files = await fs.readdir(campaignDir(campaign.id, "bundle"));
  } catch {}
  const available = new Set(files);
  const contacts = await db
    .select({ email: schema.contacts.email, data: schema.contacts.data })
    .from(schema.contacts)
    .where(eq(schema.contacts.listId, campaign.listId));
  const missing: { email: string; file: string }[] = [];
  for (const c of contacts) {
    const file = renderFilename(campaign.recipientFilePattern, { ...c.data, email: c.email });
    if (!available.has(file)) missing.push({ email: c.email, file });
  }
  return { total: contacts.length, matched: contacts.length - missing.length, missing: missing.slice(0, 20), missingCount: missing.length };
}

// Everything that must be true before a campaign can go out.
export async function readinessIssues(campaign: Campaign, user?: PlanUser & { id: string }) {
  const issues: string[] = [];
  if (!campaign.accountId) issues.push("Choose a Mailgun connection");
  if (!campaign.listId) issues.push("Choose a recipient list");
  if (!campaign.subject) issues.push("Add a subject line");
  if (!campaign.fromName || !campaign.fromLocal) issues.push("Set the sender");
  if (!campaign.html.trim()) issues.push("Design the email content");
  if (campaign.listId && (await listContactCount(campaign.listId)) === 0) issues.push("The list has no contacts");
  if (user) {
    if (campaign.recipientFilePattern && !hasFeature(user, "recipientFiles"))
      issues.push(`${FEATURE_LABELS.recipientFiles} needs the Pro plan`);
    if (campaign.rotateFromLocal && !hasFeature(user, "rotation"))
      issues.push(`${FEATURE_LABELS.rotation} needs the Pro plan`);
    const limit = monthlyLimit(user);
    if (Number.isFinite(limit) && campaign.listId) {
      const left = await remaining(user.id, limit);
      const contacts = await listContactCount(campaign.listId);
      if (contacts > left)
        issues.push(`This list has ${contacts.toLocaleString()} contacts but you have ${left.toLocaleString()} emails left this month. Upgrade your plan`);
    }
  }
  const bundle = await checkBundle(campaign);
  if (bundle && bundle.matched === 0) issues.push("No recipient has a matching attachment file");
  return issues;
}
