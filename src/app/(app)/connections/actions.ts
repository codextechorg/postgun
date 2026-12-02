"use server";
import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { billingEnabled, effectivePlan } from "@/lib/plans";
import { encrypt } from "@/lib/crypto";
import { verifyDomain } from "@/lib/mailgun";
import { credentials, syncSuppressions } from "@/lib/sender";

export type FormState = { error?: string; ok?: string } | undefined;

const connectionSchema = z.object({
  label: z.string().trim().max(120).optional(),
  domain: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9.-]+\.[a-z]{2,}$/, "Enter a domain like mg.example.com"),
  region: z.enum(["us", "eu"]),
  apiKey: z.string().trim().min(10, "Paste your Mailgun API key"),
  fromName: z.string().trim().min(1, "Enter a sender name").max(120),
  fromLocal: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9._+-]+$/, "Use only the part before @, e.g. news"),
});

export async function addConnection(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = connectionSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { label, domain, region, apiKey, fromName, fromLocal } = parsed.data;

  // Free plans can't be multiplied: refuse a domain another free account already uses.
  if (billingEnabled()) {
    const others = await db
      .select({ id: schema.users.id, plan: schema.users.plan, planExpiresAt: schema.users.planExpiresAt })
      .from(schema.mailgunAccounts)
      .innerJoin(schema.users, eq(schema.users.id, schema.mailgunAccounts.userId))
      .where(and(eq(schema.mailgunAccounts.domain, domain), ne(schema.mailgunAccounts.userId, user.id)));
    if (others.some((o) => effectivePlan({ ...o, customMonthlyLimit: null }) === "free")) {
      return { error: "This domain is already connected to another account." };
    }
  }

  try {
    await verifyDomain({ apiKey, domain, region });
  } catch (err) {
    return { error: `Couldn't verify with Mailgun: ${(err as Error).message}. Check the key, domain and region.` };
  }

  await db.insert(schema.mailgunAccounts).values({
    userId: user.id,
    label: label || domain,
    domain,
    region,
    apiKeyEnc: encrypt(apiKey),
    apiKeyHint: apiKey.slice(-4),
    defaultFromName: fromName,
    defaultFromLocal: fromLocal,
    verifiedAt: new Date(),
  });
  revalidatePath("/connections");
  return { ok: `${domain} connected` };
}

async function ownAccount(userId: string, id: string) {
  const [account] = await db
    .select()
    .from(schema.mailgunAccounts)
    .where(and(eq(schema.mailgunAccounts.id, id), eq(schema.mailgunAccounts.userId, userId)));
  if (!account) throw new Error("Connection not found");
  return account;
}

export async function deleteConnection(form: FormData) {
  const user = await requireUser();
  const account = await ownAccount(user.id, String(form.get("id")));
  await db.delete(schema.mailgunAccounts).where(eq(schema.mailgunAccounts.id, account.id));
  revalidatePath("/connections");
}

export async function testConnection(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const account = await ownAccount(user.id, String(form.get("id")));
  try {
    const domain = await verifyDomain(credentials(account));
    await db.update(schema.mailgunAccounts).set({ verifiedAt: new Date() }).where(eq(schema.mailgunAccounts.id, account.id));
    revalidatePath("/connections");
    return { ok: `Working. Domain state: ${domain.state}` };
  } catch (err) {
    return { error: (err as Error).message };
  }
}

export async function importSuppressions(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const account = await ownAccount(user.id, String(form.get("id")));
  try {
    const added = await syncSuppressions(user.id, account);
    revalidatePath("/suppressions");
    return { ok: `Imported ${added} new address${added === 1 ? "" : "es"} from Mailgun` };
  } catch (err) {
    return { error: (err as Error).message };
  }
}
