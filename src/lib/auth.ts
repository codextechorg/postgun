import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { and, eq, isNull, lt, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { readSession } from "./session";

// Data Access Layer: every protected page and route goes through here.
export const getUser = cache(async () => {
  const session = await readSession();
  if (!session) return null;
  const [user] = await db
    .select({
      id: schema.users.id,
      name: schema.users.name,
      email: schema.users.email,
      role: schema.users.role,
      plan: schema.users.plan,
      planSource: schema.users.planSource,
      planExpiresAt: schema.users.planExpiresAt,
      customMonthlyLimit: schema.users.customMonthlyLimit,
      suspendedAt: schema.users.suspendedAt,
      sessionVersion: schema.users.sessionVersion,
      mustChangePassword: schema.users.mustChangePassword,
    })
    .from(schema.users)
    .where(eq(schema.users.id, session.userId));
  // A suspended account, or a session revoked by a password change or "sign out everywhere",
  // is treated as signed out.
  if (!user || user.suspendedAt || user.sessionVersion !== session.version) return null;
  // Sessions last 30 days, so track activity separately from logins (at most once an hour).
  await db
    .update(schema.users)
    .set({ lastSeenAt: new Date() })
    .where(
      and(
        eq(schema.users.id, user.id),
        or(isNull(schema.users.lastSeenAt), lt(schema.users.lastSeenAt, sql`UTC_TIMESTAMP() - INTERVAL 1 HOUR`)),
      ),
    )
    .catch(() => {});
  return user;
});

export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/api/auth/logout");
  return user;
}

// Admin is a database role granted with `npm run admin:grant -- <email>`, never an email allowlist:
// signup doesn't verify email, so an allowlist could be claimed by whoever registers first.
export async function requireAdmin() {
  const user = await getUser();
  if (!user || user.role !== "admin") notFound();
  return user;
}
