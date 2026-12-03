import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, desc, eq, like, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { Button, Card, Input, PageHeader, Pager, Tag } from "@/components/ui";
import { ConfirmButton } from "@/components/confirm-button";
import { clearList, deleteContacts, deleteList, renameList } from "../actions";
import { Importer } from "./importer";

const PAGE_SIZE = 50;

export async function generateMetadata({ params }: PageProps<"/lists/[id]">): Promise<Metadata> {
  const user = await requireUser();
  const [list] = await db
    .select({ name: schema.lists.name })
    .from(schema.lists)
    .where(and(eq(schema.lists.id, (await params).id), eq(schema.lists.userId, user.id)));
  return { title: list?.name ?? "List" };
}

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
            <ConfirmButton variant="danger" message={`Delete “${list.name}” and all its contacts? Campaigns using it can't be sent.`}>
              Delete list
            </ConfirmButton>
          </form>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="p-5">
          <h2 className="font-wide mb-4 text-lg font-bold">Import recipients</h2>
          <Importer listId={list.id} />
        </Card>
        <Card className="space-y-4 p-5">
          <h2 className="font-wide text-lg font-bold">Merge tags</h2>
          <p className="text-sm text-muted">Use these in the subject, body or attachment names.</p>
          <ul className="flex flex-wrap gap-1.5">
            {["email", ...list.columns.map((c) => c.key), "unsubscribe_url"].map((k) => (
              <li key={k}>
                <Tag>{`{{${k}}}`}</Tag>
              </li>
            ))}
          </ul>
          <form action={renameList} className="flex gap-2 border-t border-rule pt-4">
            <input type="hidden" name="id" value={list.id} />
            <Input name="name" defaultValue={list.name} aria-label="List name" />
            <Button variant="secondary">Rename</Button>
          </form>
        </Card>
      </div>

      <div className="mt-8 mb-3 flex flex-wrap items-center justify-between gap-3">
        <form className="flex w-full gap-2 sm:w-auto" role="search">
          <Input name="q" type="search" aria-label="Search by email" defaultValue={q} placeholder="Search email" className="sm:w-64" />
          <Button variant="secondary">Search</Button>
        </form>
        {Number(total) > 0 && (
          <form action={clearList}>
            <input type="hidden" name="id" value={list.id} />
            <ConfirmButton variant="ghost" className="text-stamp-700" message={`Remove all ${Number(total).toLocaleString()} contacts from this list?`}>
              Remove all contacts
            </ConfirmButton>
          </form>
        )}
      </div>

      <Card className="overflow-hidden overflow-x-auto">
        <form action={deleteContacts}>
          <input type="hidden" name="listId" value={list.id} />
          <table className="w-full text-left text-sm">
            <thead className="border-b border-rule bg-sunken text-xs text-muted">
              <tr>
                <th className="w-10 px-4 py-2" />
                <th className="px-4 py-2.5 font-semibold">Email</th>
                {cols.map((c) => (
                  <th key={c.key} className="px-4 py-2.5 font-semibold">{c.label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {rows.map((r) => (
                <tr key={r.id} className="has-checked:bg-brand-50">
                  <td className="px-4 py-2">
                    <input type="checkbox" name="contactId" value={r.id} aria-label={`Select ${r.email}`} className="h-4 w-4 accent-brand-500" />
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap">{r.email}</td>
                  {cols.map((c) => (
                    <td key={c.key} className="max-w-56 truncate px-4 py-2 text-muted">{r.data[c.key]}</td>
                  ))}
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={cols.length + 2} className="px-4 py-10 text-center text-muted">
                    {q ? `No contacts match “${q}”` : "No contacts yet. Import a file above."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          {rows.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule px-4 py-3">
              <ConfirmButton variant="danger" className="py-1.5 text-xs" message="Delete the selected contacts?">
                Delete selected
              </ConfirmButton>
              <Pager page={page} pages={pages} href={(p) => `?q=${encodeURIComponent(q)}&page=${p}`} />
            </div>
          )}
        </form>
      </Card>
    </>
  );
}
