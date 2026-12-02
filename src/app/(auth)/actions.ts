"use server";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { createSession, destroySession, isKnownDevice, rememberDevice } from "@/lib/session";
import { hashPassword, passwordProblem, verifyPassword } from "@/lib/passwords";
import { THROTTLED, clear, clientIp, forgive, hit } from "@/lib/throttle";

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
  // Every attempt counts, successful or not: this limits mass sign-ups from one address.
  const ip = await clientIp();
  // Without a client IP, all such sign-ups share one generous bucket rather than going unlimited.
  if (await hit([ip ? [`register:ip:${ip}`, 20] : ["register:ip:unknown", 200]])) return { error: THROTTLED };

  const parsed = registerSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, email, password } = parsed.data;

  const [existing] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, email));
  if (existing) return { error: "An account with this email already exists" };

  const id = crypto.randomUUID();
  await db.insert(schema.users).values({ id, name, email, passwordHash: await hashPassword(password) });
  await createSession(id, 0);
  await rememberDevice(email);
  redirect("/dashboard");
}

export async function login(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").toLowerCase().trim().slice(0, 255);
  const password = String(form.get("password") ?? "").slice(0, 200);
  const ip = await clientIp();
  // Strict per email+IP; looser per email (much looser on a device that signed in to this email
  // before, so a stranger can't lock the owner out) and per IP. IP limits are skipped when the IP is unknown.
  const pairKey = ip ? `login:pair:${email}:${ip}` : null;
  const limits: [string, number][] = [];
  if (pairKey) limits.push([pairKey, 5]);
  // A device that signed in to this email before gets a higher (not unlimited) per-email limit.
  limits.push([`login:email:${email}`, (await isKnownDevice(email)) ? 100 : 30]);
  if (ip) limits.push([`login:ip:${ip}`, 50]);
  if (await hit(limits)) return { error: THROTTLED };

  const [user] = email ? await db.select().from(schema.users).where(eq(schema.users.email, email)) : [];
  if (!(await verifyPassword(password, user?.passwordHash))) return { error: "Incorrect email or password" };
  if (user.suspendedAt) return { error: "This account is suspended. Contact support." };
  // A successful sign-in shouldn't count against the email or IP.
  if (pairKey) await clear(pairKey);
  await forgive(...limits.map(([key]) => key).filter((key) => key !== pairKey));
  await rememberDevice(email);
  await db.update(schema.users).set({ lastLoginAt: new Date(), lastSeenAt: new Date() }).where(eq(schema.users.id, user.id));
  await createSession(user.id, user.sessionVersion);
  redirect("/dashboard");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
