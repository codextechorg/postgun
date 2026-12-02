"use server";
import { revalidatePath } from "next/cache";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { hashPassword, temporaryPassword } from "@/lib/passwords";

export type FormState = { error?: string; ok?: string; secret?: string } | undefined;

async function audit(adminId: string, targetUserId: string, action: string, detail: unknown) {
  await db.insert(schema.adminActions).values({ adminId, targetUserId, action, detail: JSON.stringify(detail) });
}

const planSchema = z.object({
  userId: z.string().min(1),
  plan: z.enum(["free", "pro"]),
  expires: z.string().optional(),
  customLimit: z.string().optional(),
});

export async function setPlan(_: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = planSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Invalid input" };
  const { userId, plan, expires, customLimit } = parsed.data;

  const limit = customLimit?.trim() ? Number(customLimit) : null;
  if (limit !== null && (!Number.isInteger(limit) || limit < 0)) return { error: "Monthly limit must be a whole number" };
  const expiresAt = expires?.trim() ? new Date(`${expires}T23:59:59Z`) : null;
  if (expiresAt && Number.isNaN(expiresAt.getTime())) return { error: "Invalid expiry date" };

  const [target] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.id, userId));
  if (!target) return { error: "User not found" };

  await db
    .update(schema.users)
    .set(
      plan === "pro"
        ? { plan: "pro", planSource: "admin", planExpiresAt: expiresAt, customMonthlyLimit: limit }
        : // Free hands control back to PayPal: no admin marker, so they can subscribe normally.
          { plan: "free", planSource: null, planExpiresAt: null, customMonthlyLimit: limit },
    )
    .where(eq(schema.users.id, userId));
  await audit(admin.id, userId, "set_plan", { plan, expires: expiresAt, customLimit: limit });
  revalidatePath(`/admin/users/${userId}`);
  return { ok: "Plan updated" };
}

export async function suspendUser(_: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const userId = String(form.get("userId") ?? "");
  const reason = String(form.get("reason") ?? "").trim().slice(0, 255);
  if (userId === admin.id) return { error: "You can't suspend yourself" };
  const [target] = await db.select({ id: schema.users.id, role: schema.users.role }).from(schema.users).where(eq(schema.users.id, userId));
  if (!target) return { error: "User not found" };
  if (target.role === "admin") return { error: "Revoke admin first (npm run admin:revoke)" };

  // Bumping sessionVersion also revokes their sessions, so unsuspending later doesn't revive them.
  await db
    .update(schema.users)
    .set({ suspendedAt: new Date(), suspendedReason: reason || null, sessionVersion: sql`${schema.users.sessionVersion} + 1` })
    .where(eq(schema.users.id, userId));
  // Stop anything of theirs that is queued or sending. The worker also refuses suspended users.
  await db
    .update(schema.campaigns)
    .set({ status: "paused", lastError: "Account suspended" })
    .where(and(eq(schema.campaigns.userId, userId), inArray(schema.campaigns.status, ["queued", "sending"])));
  await audit(admin.id, userId, "suspend", { reason });
  revalidatePath(`/admin/users/${userId}`);
  return { ok: "User suspended and their running campaigns paused" };
}

export async function unsuspendUser(_: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const userId = String(form.get("userId") ?? "");
  await db.update(schema.users).set({ suspendedAt: null, suspendedReason: null }).where(eq(schema.users.id, userId));
  await audit(admin.id, userId, "unsuspend", {});
  revalidatePath(`/admin/users/${userId}`);
  return { ok: "User reinstated. Their paused campaigns stay paused until they resume them." };
}

// Issues a temporary password (shown to the admin once) for a user who is locked out.
// Their sessions are revoked and they must choose a new password after signing in.
export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const userId = String(form.get("userId") ?? "");
  if (userId === admin.id) return { error: "Change your own password on the Account page" };
  const [target] = await db.select({ id: schema.users.id, role: schema.users.role }).from(schema.users).where(eq(schema.users.id, userId));
  if (!target) return { error: "User not found" };
  // An admin account is a bigger prize; reset those from the server instead.
  if (target.role === "admin") return { error: "Admins can't reset another admin's password here" };

  const temp = temporaryPassword();
  await db
    .update(schema.users)
    .set({ passwordHash: await hashPassword(temp), mustChangePassword: true, sessionVersion: sql`${schema.users.sessionVersion} + 1` })
    .where(eq(schema.users.id, userId));
  // Never store the temporary password itself, not even in the audit log.
  await audit(admin.id, userId, "reset_password", {});
  revalidatePath(`/admin/users/${userId}`);
  return { ok: "Temporary password created. Share it privately; it is shown only once.", secret: temp };
}
