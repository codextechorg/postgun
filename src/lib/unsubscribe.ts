import { db, schema } from "@/db";
import { readUnsubscribeToken } from "@/lib/crypto";

export async function unsubscribe(token: string) {
  const parsed = readUnsubscribeToken(token);
  if (!parsed) return null;
  await db
    .insert(schema.suppressions)
    .values({ userId: parsed.userId, email: parsed.email, reason: "unsubscribe" })
    .onDuplicateKeyUpdate({ set: { reason: "unsubscribe" } });
  return parsed.email;
}
