import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { readSession } from "./session";

// Data Access Layer: every protected page and route goes through here.
export const getUser = cache(async () => {
  const userId = await readSession();
  if (!userId) return null;
  const [user] = await db
    .select({ id: schema.users.id, name: schema.users.name, email: schema.users.email })
    .from(schema.users)
    .where(eq(schema.users.id, userId));
  return user ?? null;
});

export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/api/auth/logout");
  return user;
}
