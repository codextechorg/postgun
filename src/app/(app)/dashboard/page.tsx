import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { Badge, ButtonLink, Card, PageHeader } from "@/components/ui";

export const metadata = { title: "Overview" };

export default async function Dashboard() {
  const user = await requireUser();
  const [[accounts], [lists], [contacts], [totals], recent] = await Promise.all([
    db.select({ n: sql<number>`count(*)` }).from(schema.mailgunAccounts).where(eq(schema.mailgunAccounts.userId, user.id)),
    db.select({ n: sql<number>`count(*)` }).from(schema.lists).where(eq(schema.lists.userId, user.id)),
    db
      .select({ n: sql<number>`count(*)` })
      .from(schema.contacts)
      .innerJoin(schema.lists, eq(schema.lists.id, schema.contacts.listId))
      .where(eq(schema.lists.userId, user.id)),
    db
      .select({ sent: sql<number>`coalesce(sum(sent),0)`, failed: sql<number>`coalesce(sum(failed),0)` })
      .from(schema.campaigns)
      .where(eq(schema.campaigns.userId, user.id)),
    db.select().from(schema.campaigns).where(eq(schema.campaigns.userId, user.id)).orderBy(desc(schema.campaigns.createdAt)).limit(5),
  ]);

  const steps = [
    { done: Number(accounts.n) > 0, label: "Connect a Mailgun domain", href: "/connections" },
    { done: Number(lists.n) > 0 && Number(contacts.n) > 0, label: "Import a recipient list", href: "/lists" },
    { done: recent.length > 0, label: "Create your first campaign", href: "/campaigns" },
  ];
  const stats: [string, number][] = [
    ["Emails sent", Number(totals.sent)],
    ["Failed", Number(totals.failed)],
    ["Contacts", Number(contacts.n)],
    ["Lists", Number(lists.n)],
  ];

  return (
    <>
      <PageHeader title={`Hi, ${user.name.split(" ")[0]}`} actions={<ButtonLink href="/campaigns">New campaign</ButtonLink>} />

      {steps.some((s) => !s.done) && (
        <Card className="mb-8 p-5">
          <h2 className="mb-3 font-semibold">Get set up</h2>
          <ol className="space-y-2">
            {steps.map((s, i) => (
              <li key={s.label} className="flex items-center gap-3 text-sm">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                    s.done ? "bg-emerald-100 text-emerald-700" : "bg-stone-100 text-stone-600"
                  }`}
                >
                  {s.done ? "✓" : i + 1}
                </span>
                {s.done ? (
                  <span className="text-stone-400 line-through">{s.label}</span>
                ) : (
                  <Link href={s.href} className="font-medium text-brand-600 hover:underline">
                    {s.label}
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </Card>
      )}

      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([label, n]) => (
          <Card key={label} className="p-4">
            <p className="text-xs text-stone-500">{label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{n.toLocaleString()}</p>
          </Card>
        ))}
      </div>

      <h2 className="mb-3 font-semibold">Recent campaigns</h2>
      <Card className="divide-y divide-stone-100">
        {recent.map((c) => (
          <Link key={c.id} href={`/campaigns/${c.id}`} className="flex items-center justify-between px-5 py-3 hover:bg-stone-50">
            <span className="truncate font-medium">{c.name}</span>
            <span className="flex items-center gap-3 text-sm text-stone-500">
              {c.total > 0 && <span className="tabular-nums">{c.sent.toLocaleString()} sent</span>}
              <Badge>{c.status}</Badge>
            </span>
          </Link>
        ))}
        {recent.length === 0 && <p className="px-5 py-8 text-center text-sm text-stone-500">No campaigns yet</p>}
      </Card>
    </>
  );
}
