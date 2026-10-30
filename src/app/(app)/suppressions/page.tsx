import Link from "next/link";
import { and, desc, eq, like, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { Badge, Button, Card, Input, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { addSuppressions, removeSuppression } from "./actions";

export const metadata = { title: "Suppressions" };
const PAGE_SIZE = 50;

export default async function SuppressionsPage({ searchParams }: PageProps<"/suppressions">) {
  const user = await requireUser();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const where = and(eq(schema.suppressions.userId, user.id), q ? like(schema.suppressions.email, `%${q}%`) : undefined);

  const [{ total }] = await db.select({ total: sql<number>`count(*)` }).from(schema.suppressions).where(where);
  const rows = await db
    .select()
    .from(schema.suppressions)
    .where(where)
    .orderBy(desc(schema.suppressions.id))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  const pages = Math.max(1, Math.ceil(Number(total) / PAGE_SIZE));

  return (
    <>
      <PageHeader
        title="Suppressions"
        description="These addresses are never emailed. Unsubscribes land here automatically; Mailgun bounces and complaints are imported before every send."
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div>
          <form className="mb-3 flex gap-2">
            <Input name="q" defaultValue={q} placeholder="Search email" className="w-64" />
            <Button variant="secondary">Search</Button>
          </form>
          <Card className="divide-y divide-stone-100">
            {rows.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <span className="truncate">{r.email}</span>
                <div className="flex items-center gap-3">
                  <Badge tone={r.reason === "unsubscribe" ? "paused" : r.reason === "manual" ? "draft" : "failed"}>{r.reason}</Badge>
                  <form action={removeSuppression}>
                    <input type="hidden" name="id" value={r.id} />
                    <button className="text-xs text-stone-500 hover:text-red-700">Remove</button>
                  </form>
                </div>
              </div>
            ))}
            {rows.length === 0 && <p className="px-4 py-10 text-center text-sm text-stone-500">Nothing suppressed yet</p>}
          </Card>
          {pages > 1 && (
            <div className="mt-3 flex justify-end gap-3 text-sm text-stone-500">
              {page > 1 && <Link href={`?q=${encodeURIComponent(q)}&page=${page - 1}`}>← Prev</Link>}
              <span>Page {page} of {pages}</span>
              {page < pages && <Link href={`?q=${encodeURIComponent(q)}&page=${page + 1}`}>Next →</Link>}
            </div>
          )}
        </div>
        <Card className="h-fit p-5">
          <h2 className="font-semibold">Add addresses</h2>
          <p className="mt-1 mb-3 text-sm text-stone-500">One per line, or separated by commas.</p>
          <form action={addSuppressions} className="space-y-3">
            <textarea
              name="emails"
              rows={6}
              className="w-full rounded-lg border border-stone-300 p-3 font-mono text-xs outline-none focus:border-brand-500"
              placeholder={"someone@example.com\nanother@example.com"}
            />
            <SubmitButton variant="secondary">Suppress</SubmitButton>
          </form>
        </Card>
      </div>
    </>
  );
}
