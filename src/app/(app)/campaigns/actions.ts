"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import type { Campaign } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { firstContact, getOwnCampaign, readinessIssues } from "@/lib/campaigns";
import { FEATURE_LABELS, hasFeature, monthlyLimit } from "@/lib/plans";
import { refreshCounts, sendTest } from "@/lib/sender";
import { refund, reserve } from "@/lib/usage";
import { removeCampaignStorage } from "@/lib/storage";
import { isEmail } from "@/lib/spreadsheet";

export type FormState = { error?: string; ok?: string } | undefined;

async function load(id: string) {
  const user = await requireUser();
  const campaign = await getOwnCampaign(user.id, id);
  if (!campaign) throw new Error("Campaign not found");
  return { user, campaign };
}

export async function createCampaign(form: FormData) {
  const user = await requireUser();
  const [account] = await db
    .select()
    .from(schema.mailgunAccounts)
    .where(eq(schema.mailgunAccounts.userId, user.id))
    .orderBy(desc(schema.mailgunAccounts.createdAt))
    .limit(1);
  const [list] = await db
    .select({ id: schema.lists.id })
    .from(schema.lists)
    .where(eq(schema.lists.userId, user.id))
    .orderBy(desc(schema.lists.createdAt))
    .limit(1);
  const id = crypto.randomUUID();
  await db.insert(schema.campaigns).values({
    id,
    userId: user.id,
    name: String(form.get("name") ?? "").trim().slice(0, 160) || "Untitled campaign",
    accountId: account?.id ?? null,
    listId: list?.id ?? null,
    fromName: account?.defaultFromName ?? "",
    fromLocal: account?.defaultFromLocal ?? "",
  });
  redirect(`/campaigns/${id}`);
}

const setupSchema = z.object({
  id: z.string(),
  name: z.string().trim().min(1, "Name the campaign").max(160),
  accountId: z.string().min(1, "Choose a Mailgun connection"),
  listId: z.string().min(1, "Choose a list"),
  fromName: z.string().trim().min(1, "Enter a sender name").max(120),
  fromLocal: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9._+-]+$/, "Sender address: only the part before @"),
  rotateFromLocal: z
    .literal("on")
    .optional()
    .transform((v) => v === "on"),
  replyTo: z.union([z.literal(""), z.email("Reply-to must be an email")]),
  subject: z.string().trim().min(1, "Enter a subject").max(500),
});

export async function saveSetup(_: FormState, form: FormData): Promise<FormState> {
  const parsed = setupSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, ...values } = parsed.data;
  const { user, campaign } = await load(id);
  if (campaign.status !== "draft") return { error: "Only drafts can be edited" };

  const [account] = await db
    .select({ id: schema.mailgunAccounts.id })
    .from(schema.mailgunAccounts)
    .where(and(eq(schema.mailgunAccounts.id, values.accountId), eq(schema.mailgunAccounts.userId, user.id)));
  const [list] = await db
    .select({ id: schema.lists.id })
    .from(schema.lists)
    .where(and(eq(schema.lists.id, values.listId), eq(schema.lists.userId, user.id)));
  if (!account || !list) return { error: "Connection or list not found" };
  if (values.rotateFromLocal && !campaign.rotateFromLocal && !hasFeature(user, "rotation"))
    return { error: `${FEATURE_LABELS.rotation} is a Pro feature. Upgrade on the Billing page.` };

  await db.update(schema.campaigns).set(values).where(eq(schema.campaigns.id, id));
  revalidatePath(`/campaigns/${id}`);
  return { ok: "Saved" };
}

export async function saveAttachmentRules(_: FormState, form: FormData): Promise<FormState> {
  const { user, campaign } = await load(String(form.get("id")));
  if (campaign.status !== "draft") return { error: "Only drafts can be edited" };
  if (String(form.get("pattern") ?? "").trim() && !hasFeature(user, "recipientFiles"))
    return { error: `${FEATURE_LABELS.recipientFiles} is a Pro feature. Upgrade on the Billing page.` };
  await db
    .update(schema.campaigns)
    .set({
      recipientFilePattern: String(form.get("pattern") ?? "").trim().slice(0, 255),
      recipientFileRename: String(form.get("rename") ?? "").trim().slice(0, 255),
    })
    .where(eq(schema.campaigns.id, campaign.id));
  revalidatePath(`/campaigns/${campaign.id}`);
  return { ok: "Saved" };
}

export async function sendTestEmail(_: FormState, form: FormData): Promise<FormState> {
  const { user, campaign } = await load(String(form.get("id")));
  const to = String(form.get("to") ?? "").trim();
  if (!isEmail(to)) return { error: "Enter a valid email" };
  if (!campaign.accountId) return { error: "Choose a Mailgun connection first" };
  const [account] = await db.select().from(schema.mailgunAccounts).where(eq(schema.mailgunAccounts.id, campaign.accountId));
  if (!account) return { error: "Mailgun connection not found" };
  const sample = (await firstContact(campaign.listId))?.data ?? {};
  if (!(await reserve(user.id, 1, monthlyLimit(user)))) return { error: "Monthly email limit reached. Upgrade your plan." };
  try {
    await sendTest(campaign, account, to, sample);
    return { ok: `Test sent to ${to}` };
  } catch (err) {
    await refund(user.id, 1);
    return { error: (err as Error).message };
  }
}

export async function startCampaign(_: FormState, form: FormData): Promise<FormState> {
  const { user, campaign } = await load(String(form.get("id")));
  if (campaign.status !== "draft") return { error: "This campaign was already started" };
  const issues = await readinessIssues(campaign, user);
  if (issues.length) return { error: issues.join(" · ") };
  await db
    .update(schema.campaigns)
    .set({ status: "queued", lastError: null })
    .where(and(eq(schema.campaigns.id, campaign.id), eq(schema.campaigns.status, "draft")));
  revalidatePath(`/campaigns/${campaign.id}`);
  return { ok: "Queued" };
}

// Pro-only features a campaign uses that its owner no longer has (e.g. after a downgrade).
function lockedFeature(user: Parameters<typeof hasFeature>[0], campaign: Campaign) {
  if (campaign.recipientFilePattern && !hasFeature(user, "recipientFiles")) return FEATURE_LABELS.recipientFiles;
  if (campaign.rotateFromLocal && !hasFeature(user, "rotation")) return FEATURE_LABELS.rotation;
  return null;
}

// Refuses to restart a campaign that needs a feature the owner lost; records why on the campaign.
async function blockedByPlan(user: Parameters<typeof hasFeature>[0], campaign: Campaign) {
  const locked = lockedFeature(user, campaign);
  if (!locked) return false;
  await db
    .update(schema.campaigns)
    .set({ lastError: `${locked} needs the Pro plan. Upgrade, or turn it off in Setup, to continue.` })
    .where(eq(schema.campaigns.id, campaign.id));
  revalidatePath(`/campaigns/${campaign.id}`);
  return true;
}

async function setStatus(form: FormData, from: Campaign["status"][], to: Campaign["status"]) {
  const { campaign } = await load(String(form.get("id")));
  if (from.includes(campaign.status)) {
    await db.update(schema.campaigns).set({ status: to }).where(eq(schema.campaigns.id, campaign.id));
  }
  revalidatePath(`/campaigns/${campaign.id}`);
}

export async function pauseCampaign(form: FormData) {
  await setStatus(form, ["queued", "sending"], "paused");
}

export async function resumeCampaign(form: FormData) {
  const { user, campaign } = await load(String(form.get("id")));
  if (["paused", "failed"].includes(campaign.status) && (await blockedByPlan(user, campaign))) return;
  // A campaign paused before the worker built recipients goes back to the queue.
  const to = campaign.total > 0 ? "sending" : "queued";
  await setStatus(form, ["paused", "failed"], to);
}

export async function cancelCampaign(form: FormData) {
  await setStatus(form, ["queued", "sending", "paused", "failed"], "canceled");
}

export async function retryFailed(form: FormData) {
  const { user, campaign } = await load(String(form.get("id")));
  if (!["completed", "failed", "paused"].includes(campaign.status)) return;
  if (await blockedByPlan(user, campaign)) return;
  await db
    .update(schema.campaignRecipients)
    .set({ status: "pending", error: null })
    .where(and(eq(schema.campaignRecipients.campaignId, campaign.id), eq(schema.campaignRecipients.status, "failed")));
  await refreshCounts(campaign.id);
  await db
    .update(schema.campaigns)
    .set({ status: "sending", finishedAt: null, lastError: null })
    .where(eq(schema.campaigns.id, campaign.id));
  revalidatePath(`/campaigns/${campaign.id}`);
}

export async function duplicateCampaign(form: FormData) {
  const { user, campaign } = await load(String(form.get("id")));
  const id = crypto.randomUUID();
  await db.insert(schema.campaigns).values({
    id,
    userId: user.id,
    name: `${campaign.name} (copy)`.slice(0, 160),
    accountId: campaign.accountId,
    listId: campaign.listId,
    fromName: campaign.fromName,
    fromLocal: campaign.fromLocal,
    rotateFromLocal: campaign.rotateFromLocal,
    replyTo: campaign.replyTo,
    subject: campaign.subject,
    editorMode: campaign.editorMode,
    html: campaign.html,
    design: campaign.design,
  });
  redirect(`/campaigns/${id}`);
}

export async function deleteCampaign(form: FormData) {
  const { campaign } = await load(String(form.get("id")));
  if (["queued", "sending"].includes(campaign.status)) throw new Error("Pause or cancel the campaign first");
  await db.delete(schema.campaignRecipients).where(eq(schema.campaignRecipients.campaignId, campaign.id));
  await db.delete(schema.campaignFiles).where(eq(schema.campaignFiles.campaignId, campaign.id));
  await db.delete(schema.campaigns).where(eq(schema.campaigns.id, campaign.id));
  await removeCampaignStorage(campaign.id);
  redirect("/campaigns");
}
