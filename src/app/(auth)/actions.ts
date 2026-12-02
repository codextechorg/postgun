"use server";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { createSession, destroySession } from "@/lib/session";
import { hashPassword, passwordProblem, verifyPassword } from "@/lib/passwords";
import { THROTTLED, clearFailures, clientIp, isThrottled, recordFailure } from "@/lib/throttle";

export type AuthState = { error?: string } | undefined;

const registerSchema = z
  .object({
    name: z.string().trim().min(1, "Enter your name").max(120),
    email: z.email("Enter a valid email").transform((e) => e.toLowerCase().trim()),
    password: z.string(),
    confirm: z.string(),
  })
  .superRefine((v, ctx) => {
    const problem = passwordProblem(v.password, v.email);
    if (problem) ctx.addIssue({ code: "custom", message: problem, path: ["password"] });
    else if (v.password !== v.confirm) ctx.addIssue({ code: "custom", message: "Passwords don't match", path: ["confirm"] });
  });

export async function register(_: AuthState, form: FormData): Promise<AuthState> {
  const ipKey = `register:ip:${await clientIp()}`;
  // Each attempt counts, successful or not: this limits mass sign-ups from one address.
  if (await isThrottled([[ipKey, 20]])) return { error: THROTTLED };
  await recordFailure(ipKey);

  const parsed = registerSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, email, password } = parsed.data;

  const [existing] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, email));
  if (existing) return { error: "An account with this email already exists" };

  const id = crypto.randomUUID();
  await db.insert(schema.users).values({ id, name, email, passwordHash: await hashPassword(password) });
  await createSession(id, 0);
  redirect("/dashboard");
}

export async function login(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").toLowerCase().trim().slice(0, 255);
  const password = String(form.get("password") ?? "").slice(0, 200);
  const ip = await clientIp();
  const pairKey = `login:pair:${email}:${ip}`;
  const emailKey = `login:email:${email}`;
  const ipKey = `login:ip:${ip}`;
  // The email+IP pair is strict; the email alone is looser so a stranger can't easily lock someone out.
  if (await isThrottled([[pairKey, 5], [emailKey, 30], [ipKey, 50]])) return { error: THROTTLED };

  const [user] = email ? await db.select().from(schema.users).where(eq(schema.users.email, email)) : [];
  if (!(await verifyPassword(password, user?.passwordHash))) {
    await recordFailure(pairKey, emailKey, ipKey);
    return { error: "Incorrect email or password" };
  }
  if (user.suspendedAt) return { error: "This account is suspended. Contact support." };
  await clearFailures(pairKey);
  await db.update(schema.users).set({ lastLoginAt: new Date(), lastSeenAt: new Date() }).where(eq(schema.users.id, user.id));
  await createSession(user.id, user.sessionVersion);
  redirect("/dashboard");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
