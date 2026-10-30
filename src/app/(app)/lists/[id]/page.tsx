import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, like, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { Button, Card, Input, PageHeader } from "@/components/ui";
import { clearList, deleteContacts, deleteList, renameList } from "../actions";
import { Importer } from "./importer";

const PAGE_SIZE = 50;

export default async function ListPage({ params, searchParams }: PageProps<"/lists/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const page = Math.max(1, Number(sp.page) || 1);

  const [list] = await db
    .select()
    .from(schema.lists)
    .where(and(eq(schema.lists.id, id), eq(schema.lists.userId, user.id)));
  if (!list) notFound();

  const where = and(eq(schema.contacts.listId, id), q ? like(schema.contacts.email, `%${q}%`) : undefined);
  const [{ total }] = await db.select({ total: sql<number>`count(*)` }).from(schema.contacts).where(where);
  const rows = await db
    .select()
    .from(schema.contacts)
    .where(where)
    .orderBy(desc(schema.contacts.id))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  const pages = Math.max(1, Math.ceil(Number(total) / PAGE_SIZE));
  const cols = list.columns.slice(0, 4);

  return (
    <>
      <PageHeader
        title={list.name}
        description={`${Number(total).toLocaleString()} contacts${q ? ` matching “${q}”` : ""}`}
        actions={
          <form action={deleteList}>
            <input type="hidden" name="id" value={list.id} />
            <Button variant="danger">Delete list</Button>
          </form>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="p-5">
          <h2 className="mb-4 font-semibold">Import recipients</h2>
          <Importer listId={list.id} />
        </Card>
        <Card className="space-y-4 p-5">
          <h2 className="font-semibold">Merge tags</h2>
          <p className="text-sm text-stone-500">Use these in the subject, body or attachment names.</p>
          <ul className="flex flex-wrap gap-1.5">
            {["email", ...list.columns.map((c) => c.key), "unsubscribe_url"].map((k) => (
              <li key={k} className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-xs">{`{{${k}}}`}</li>
            ))}
          </ul>
          <form action={renameList} className="flex gap-2 border-t border-stone-100 pt-4">
            <input type="hidden" name="id" value={list.id} />
            <Input name="name" defaultValue={list.name} aria-label="List name" />
            <Button variant="secondary">Rename</Button>
          </form>
        </Card>
      </div>

      <div className="mt-8 mb-3 flex flex-wrap items-center justify-between gap-3">
        <form className="flex gap-2">
          <Input name="q" defaultValue={q} placeholder="Search email" className="w-64" />
          <Button variant="secondary">Search</Button>
        </form>
        {Number(total) > 0 && (
          <form action={clearList}>
            <input type="hidden" name="id" value={list.id} />
            <Button variant="ghost" className="text-red-700">Remove all contacts</Button>
          </form>
        )}
      </div>

      <Card className="overflow-x-auto">
        <form action={deleteContacts}>
          <input type="hidden" name="listId" value={list.id} />
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs text-stone-500">
              <tr>
                <th className="w-10 px-4 py-2" />
                <th className="px-4 py-2 font-medium">Email</th>
                {cols.map((c) => (
                  <th key={c.key} className="px-4 py-2 font-medium">{c.label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2">
                    <input type="checkbox" name="contactId" value={r.id} aria-label={`Select ${r.email}`} />
                  </td>
                  <td className="px-4 py-2">{r.email}</td>
                  {cols.map((c) => (
                    <td key={c.key} className="max-w-56 truncate px-4 py-2 text-stone-600">{r.data[c.key]}</td>
                  ))}
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={cols.length + 2} className="px-4 py-10 text-center text-stone-500">No contacts</td>
                </tr>
              )}
            </tbody>
          </table>
          {rows.length > 0 && (
            <div className="flex items-center justify-between border-t border-stone-100 px-4 py-3">
              <Button variant="danger" className="py-1.5 text-xs">Delete selected</Button>
              <div className="flex items-center gap-3 text-sm text-stone-500">
                {page > 1 && <Link href={`?q=${encodeURIComponent(q)}&page=${page - 1}`}>← Prev</Link>}
                <span>Page {page} of {pages}</span>
                {page < pages && <Link href={`?q=${encodeURIComponent(q)}&page=${page + 1}`}>Next →</Link>}
              </div>
            </div>
          )}
        </form>
      </Card>
    </>
  );
}
