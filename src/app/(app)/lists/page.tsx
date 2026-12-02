import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { Card, EmptyState, Input, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { createList } from "./actions";

export const metadata = { title: "Lists" };
const dateFmt = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export default async function ListsPage() {
  const user = await requireUser();
  const lists = await db
    .select({
      id: schema.lists.id,
      name: schema.lists.name,
      createdAt: schema.lists.createdAt,
      count: sql<number>`(SELECT COUNT(*) FROM contacts c WHERE c.list_id = ${schema.lists.id})`,
    })
    .from(schema.lists)
    .where(eq(schema.lists.userId, user.id))
    .orderBy(desc(schema.lists.createdAt));

  return (
    <>
      <PageHeader title="Lists" description="Import recipients from CSV or Excel. Every column becomes a merge tag." />
      <form action={createList} className="mb-8 flex max-w-xl flex-col gap-2 sm:flex-row">
        <Input name="name" aria-label="List name" placeholder="Name it, e.g. Summit attendees" required />
        <SubmitButton pendingText="Creating…" className="shrink-0">Create list</SubmitButton>
      </form>
      {lists.length === 0 ? (
        <EmptyState title="No lists yet">
          Name a list above, then upload a CSV or Excel file. Any column, like name or order number, can go into the email.
        </EmptyState>
      ) : (
        <Card className="divide-y divide-rule overflow-hidden">
          {lists.map((l) => (
            <Link key={l.id} href={`/lists/${l.id}`} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-sunken">
              <span className="min-w-0">
                <span className="block truncate font-semibold">{l.name}</span>
                <span className="block text-sm text-muted">Created {dateFmt.format(l.createdAt)}</span>
              </span>
              <span className="shrink-0 text-sm font-semibold tabular-nums">
                {Number(l.count).toLocaleString()} <span className="font-normal text-muted">contacts</span>
              </span>
            </Link>
          ))}
        </Card>
      )}
    </>
  );
}
