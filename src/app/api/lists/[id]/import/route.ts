import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { getUser } from "@/lib/auth";
import { isEmail, parseSheet } from "@/lib/spreadsheet";
import { slugify } from "@/lib/merge";
import type { Column } from "@/db/schema";

const MAX_BYTES = 50 * 1024 * 1024;

/**
 * POST multipart: file, mode=preview|import, emailColumn (header index), limit (optional).
 * Preview returns headers and sample rows; import upserts contacts into the list.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/lists/[id]/import">) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { id } = await ctx.params;
  const [list] = await db
    .select()
    .from(schema.lists)
    .where(and(eq(schema.lists.id, id), eq(schema.lists.userId, user.id)));
  if (!list) return NextResponse.json({ error: "List not found" }, { status: 404 });

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a file" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "File is larger than 50MB" }, { status: 400 });

  let sheet;
  try {
    sheet = await parseSheet(Buffer.from(await file.arrayBuffer()), file.name);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }

  if (form.get("mode") === "preview") {
    const guess = sheet.headers.findIndex((h) => /e-?mail/i.test(h));
    return NextResponse.json({
      headers: sheet.headers,
      sample: sheet.rows.slice(0, 5),
      rowCount: sheet.rows.length,
      emailColumn: guess >= 0 ? guess : 0,
    });
  }

  const emailIdx = Number(form.get("emailColumn"));
  if (!Number.isInteger(emailIdx) || emailIdx < 0 || emailIdx >= sheet.headers.length) {
    return NextResponse.json({ error: "Pick the email column" }, { status: 400 });
  }
  const limit = Number(form.get("limit")) || 0;

  // Merge the file's columns into the list's columns, reusing keys for matching labels.
  const columns: Column[] = [...list.columns];
  const keyFor = sheet.headers.map((label, i) => {
    if (i === emailIdx) return "email";
    const existing = columns.find((c) => c.label === label);
    if (existing) return existing.key;
    let key = slugify(label);
    if (["email", "unsubscribe_url", "list_unsubscribe_url"].includes(key)) key = `${key}_2`;
    while (columns.some((c) => c.key === key)) key += "_";
    columns.push({ key, label });
    return key;
  });

  let invalid = 0;
  let duplicates = 0;
  const seen = new Set<string>();
  const rows: { listId: string; email: string; data: Record<string, string> }[] = [];
  for (const cells of sheet.rows) {
    const email = (cells[emailIdx] ?? "").trim().toLowerCase();
    if (!isEmail(email)) {
      if (cells.some((c) => c)) invalid++;
      continue;
    }
    if (seen.has(email)) {
      duplicates++;
      continue;
    }
    seen.add(email);
    const data: Record<string, string> = {};
    keyFor.forEach((key, i) => {
      if (key !== "email") data[key] = cells[i] ?? "";
    });
    rows.push({ listId: list.id, email, data });
    if (limit && rows.length >= limit) break;
  }

  for (let i = 0; i < rows.length; i += 1000) {
    await db
      .insert(schema.contacts)
      .values(rows.slice(i, i + 1000))
      .onDuplicateKeyUpdate({ set: { data: sql`VALUES(data)` } });
  }
  await db.update(schema.lists).set({ columns }).where(eq(schema.lists.id, list.id));

  return NextResponse.json({ imported: rows.length, invalid, duplicates });
}
