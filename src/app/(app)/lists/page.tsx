import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { Card, EmptyState, Input, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { createList } from "./actions";

export const metadata = { title: "Lists" };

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
      <form action={createList} className="mb-6 flex max-w-lg gap-2">
        <Input name="name" placeholder="New list name, e.g. Summit attendees" required />
        <SubmitButton pendingText="Creating…">Create list</SubmitButton>
      </form>
      {lists.length === 0 ? (
        <EmptyState title="No lists yet">Create a list, then upload your recipients file.</EmptyState>
      ) : (
        <Card className="divide-y divide-stone-100">
          {lists.map((l) => (
            <Link key={l.id} href={`/lists/${l.id}`} className="flex items-center justify-between px-5 py-4 hover:bg-stone-50">
              <span className="font-medium">{l.name}</span>
              <span className="text-sm text-stone-500">{Number(l.count).toLocaleString()} contacts</span>
            </Link>
          ))}
        </Card>
      )}
    </>
  );
}
