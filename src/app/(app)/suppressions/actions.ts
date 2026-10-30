"use server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { isEmail } from "@/lib/spreadsheet";

export async function addSuppressions(form: FormData) {
  const user = await requireUser();
  const emails = String(form.get("emails") ?? "")
    .split(/[\s,;]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(isEmail);
  if (emails.length) {
    await db
      .insert(schema.suppressions)
      .ignore()
      .values([...new Set(emails)].map((email) => ({ userId: user.id, email, reason: "manual" as const })));
  }
  revalidatePath("/suppressions");
}

export async function removeSuppression(form: FormData) {
  const user = await requireUser();
  await db
    .delete(schema.suppressions)
    .where(and(eq(schema.suppressions.userId, user.id), eq(schema.suppressions.id, Number(form.get("id")))));
  revalidatePath("/suppressions");
}
