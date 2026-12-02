"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { createSession, destroySession } from "@/lib/session";
import { hashPassword, passwordProblem, verifyPassword } from "@/lib/passwords";
import { THROTTLED, clearFailures, isThrottled, recordFailure } from "@/lib/throttle";

export type FormState = { error?: string; ok?: string } | undefined;

/** Checks the current password for sensitive changes, throttled per user. */
async function confirmCurrentPassword(userId: string, password: string): Promise<string | null> {
  const key = `reauth:user:${userId}`;
  if (await isThrottled([[key, 5]])) return THROTTLED;
  const [row] = await db.select({ hash: schema.users.passwordHash }).from(schema.users).where(eq(schema.users.id, userId));
  if (!(await verifyPassword(password.slice(0, 200), row?.hash))) {
    await recordFailure(key);
    return "Your current password is incorrect";
  }
  await clearFailures(key);
  return null;
}

export async function updateName(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const name = z.string().trim().min(1).max(120).safeParse(form.get("name"));
  if (!name.success) return { error: "Enter your name (up to 120 characters)" };
  await db.update(schema.users).set({ name: name.data }).where(eq(schema.users.id, user.id));
  revalidatePath("/", "layout");
  return { ok: "Name saved" };
}

export async function updateEmail(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const email = z.email().safeParse(String(form.get("email") ?? "").toLowerCase().trim());
  if (!email.success) return { error: "Enter a valid email" };
  if (email.data === user.email) return { error: "That's already your email" };
  const problem = await confirmCurrentPassword(user.id, String(form.get("current") ?? ""));
  if (problem) return { error: problem };
  const [taken] = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(and(eq(schema.users.email, email.data), ne(schema.users.id, user.id)));
  if (taken) return { error: "An account with this email already exists" };
  await db.update(schema.users).set({ email: email.data }).where(eq(schema.users.id, user.id));
  revalidatePath("/account");
  return { ok: "Email updated. Use it the next time you sign in." };
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const next = String(form.get("password") ?? "");
  const issue = passwordProblem(next, user.email);
  if (issue) return { error: issue };
  if (next !== String(form.get("confirm") ?? "")) return { error: "New passwords don't match" };
  const problem = await confirmCurrentPassword(user.id, String(form.get("current") ?? ""));
  if (problem) return { error: problem };

  // New hash and a new session version: every other device is signed out, this one gets a fresh session.
  await db
    .update(schema.users)
    .set({ passwordHash: await hashPassword(next), sessionVersion: sql`${schema.users.sessionVersion} + 1` })
    .where(eq(schema.users.id, user.id));
  const [row] = await db.select({ v: schema.users.sessionVersion }).from(schema.users).where(eq(schema.users.id, user.id));
  await createSession(user.id, row.v);
  return { ok: "Password changed. Other devices have been signed out." };
}

export async function signOutEverywhere() {
  const user = await requireUser();
  await db
    .update(schema.users)
    .set({ sessionVersion: sql`${schema.users.sessionVersion} + 1` })
    .where(eq(schema.users.id, user.id));
  await destroySession();
  redirect("/login");
}
