"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";

async function ownList(userId: string, id: string) {
  const [list] = await db
    .select()
    .from(schema.lists)
    .where(and(eq(schema.lists.id, id), eq(schema.lists.userId, userId)));
  if (!list) throw new Error("List not found");
  return list;
}

export async function createList(form: FormData) {
  const user = await requireUser();
  const name = String(form.get("name") ?? "").trim() || "Untitled list";
  const id = crypto.randomUUID();
  await db.insert(schema.lists).values({ id, userId: user.id, name: name.slice(0, 160), columns: [] });
  redirect(`/lists/${id}`);
}

export async function renameList(form: FormData) {
  const user = await requireUser();
  const list = await ownList(user.id, String(form.get("id")));
  const name = String(form.get("name") ?? "").trim();
  if (name) await db.update(schema.lists).set({ name: name.slice(0, 160) }).where(eq(schema.lists.id, list.id));
  revalidatePath(`/lists/${list.id}`);
}

export async function deleteList(form: FormData) {
  const user = await requireUser();
  const list = await ownList(user.id, String(form.get("id")));
  await db.delete(schema.contacts).where(eq(schema.contacts.listId, list.id));
  await db.delete(schema.lists).where(eq(schema.lists.id, list.id));
  redirect("/lists");
}

export async function deleteContacts(form: FormData) {
  const user = await requireUser();
  const list = await ownList(user.id, String(form.get("listId")));
  const ids = form.getAll("contactId").map(Number).filter(Boolean);
  if (ids.length) {
    await db
      .delete(schema.contacts)
      .where(and(eq(schema.contacts.listId, list.id), inArray(schema.contacts.id, ids)));
  }
  revalidatePath(`/lists/${list.id}`);
}

export async function clearList(form: FormData) {
  const user = await requireUser();
  const list = await ownList(user.id, String(form.get("id")));
  await db.delete(schema.contacts).where(eq(schema.contacts.listId, list.id));
  revalidatePath(`/lists/${list.id}`);
}
