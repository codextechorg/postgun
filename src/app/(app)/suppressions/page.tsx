import { and, desc, eq, like, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { Badge, Button, Card, Input, PageHeader, Pager, Textarea } from "@/components/ui";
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
        <div className="min-w-0">
          <form className="mb-3 flex gap-2" role="search">
            <Input name="q" type="search" aria-label="Search by email" defaultValue={q} placeholder="Search email" className="sm:max-w-64" />
            <Button variant="secondary">Search</Button>
          </form>
          <Card className="divide-y divide-rule overflow-hidden">
            {rows.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="min-w-0 truncate">{r.email}</span>
                <div className="flex shrink-0 items-center gap-3">
                  <Badge tone={r.reason === "unsubscribe" ? "paused" : r.reason === "manual" ? "draft" : "failed"}>{r.reason}</Badge>
                  <form action={removeSuppression}>
                    <input type="hidden" name="id" value={r.id} />
                    <button className="-my-1 py-1 text-xs font-semibold text-muted hover:text-stamp-700" aria-label={`Stop suppressing ${r.email}`}>Remove</button>
                  </form>
                </div>
              </div>
            ))}
            {rows.length === 0 && (
              <p className="px-4 py-10 text-center text-sm text-muted">
                {q ? `No suppressed address matches “${q}”` : "No suppressed addresses yet. Unsubscribes and bounces will appear here."}
              </p>
            )}
          </Card>
          <div className="mt-3 flex justify-end">
            <Pager page={page} pages={pages} href={(p) => `?q=${encodeURIComponent(q)}&page=${p}`} />
          </div>
        </div>
        <Card className="h-fit p-5">
          <h2 className="font-wide text-lg font-bold">Add addresses</h2>
          <p className="mt-1 mb-3 text-sm text-muted">One per line, or separated by commas.</p>
          <form action={addSuppressions} className="space-y-3">
            <Textarea
              name="emails"
              rows={6}
              aria-label="Addresses to suppress"
              className="font-mono"
              placeholder={"someone@example.com\nanother@example.com"}
            />
            <SubmitButton variant="secondary" pendingText="Adding…">Suppress addresses</SubmitButton>
          </form>
        </Card>
      </div>
    </>
  );
}
