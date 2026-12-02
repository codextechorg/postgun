import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { billingEnabled, effectivePlan, monthlyLimit, PLANS } from "@/lib/plans";
import { getUsed, nextPeriodStart } from "@/lib/usage";
import { UsageMeter } from "@/components/usage-meter";
import { Badge, ButtonLink, Card, EmptyState, PageHeader, SectionTitle, SendBar, Stat, cx } from "@/components/ui";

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
    db.select().from(schema.campaigns).where(eq(schema.campaigns.userId, user.id)).orderBy(desc(schema.campaigns.createdAt)).limit(6),
  ]);

  const steps = [
    { done: Number(accounts.n) > 0, label: "Connect a Mailgun domain", hint: "Your API key, domain and region", href: "/connections" },
    { done: Number(lists.n) > 0 && Number(contacts.n) > 0, label: "Import a recipient list", hint: "CSV or Excel with an email column", href: "/lists" },
    { done: recent.length > 0, label: "Create your first campaign", hint: "Design it, test it, send it", href: "/campaigns" },
  ];
  const stats: [string, number, string][] = [
    ["Emails sent", Number(totals.sent), "text-ink"],
    ["Failed", Number(totals.failed), Number(totals.failed) > 0 ? "text-stamp-700" : "text-ink"],
    ["Contacts", Number(contacts.n), "text-ink"],
    ["Lists", Number(lists.n), "text-ink"],
  ];

  const showUsage = billingEnabled();
  const used = showUsage ? await getUsed(user.id) : 0;
  const setupLeft = steps.filter((s) => !s.done).length;

  return (
    <>
      <PageHeader
        title={`Hi, ${user.name.split(" ")[0]}`}
        description={setupLeft ? `${setupLeft} step${setupLeft === 1 ? "" : "s"} left before your first send.` : "Here's how your sending is going."}
        actions={<ButtonLink href="/campaigns">New campaign</ButtonLink>}
      />

      {setupLeft > 0 && (
        <section className="mb-10">
          <SectionTitle>Get set up</SectionTitle>
          <ol className="grid gap-3 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.label}>
                <Link
                  href={s.href}
                  className={cx(
                    "group flex h-full items-start gap-3.5 rounded-2xl border p-5 transition-colors",
                    s.done ? "border-rule bg-surface/60 text-muted" : "border-rule bg-surface shadow-panel hover:border-brand-500",
                  )}
                >
                  <span
                    className={cx(
                      "font-wide flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold",
                      s.done ? "bg-ok-100 text-ok-700" : "bg-brand-500 text-white",
                    )}
                    aria-hidden
                  >
                    {s.done ? "✓" : i + 1}
                  </span>
                  <span>
                    <span className={cx("block font-semibold", s.done ? "line-through" : "text-ink group-hover:text-brand-600")}>{s.label}</span>
                    <span className="mt-0.5 block text-sm text-muted">{s.done ? "Done" : s.hint}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      {showUsage && (
        <Card className="mb-6 p-5">
          <div className="mb-3 flex items-center justify-between text-sm">
            <span className="font-semibold">{PLANS[effectivePlan(user)].name} plan</span>
            <Link href="/billing" className="font-semibold text-brand-600 hover:underline">
              {effectivePlan(user) === "free" ? "Upgrade" : "Manage"}
            </Link>
          </div>
          <UsageMeter
            used={used}
            limit={monthlyLimit(user)}
            resets={nextPeriodStart().toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}
          />
        </Card>
      )}

      <Card className="mb-12">
        <dl className="grid grid-cols-2 divide-rule sm:grid-cols-4 sm:divide-x">
          {stats.map(([label, n, tone]) => (
            <Stat key={label} label={label} value={n} tone={tone} />
          ))}
        </dl>
      </Card>

      <SectionTitle aside={recent.length > 0 && <Link href="/campaigns" className="text-sm font-semibold text-brand-600 hover:underline">All campaigns</Link>}>
        Recent campaigns
      </SectionTitle>
      {recent.length === 0 ? (
        <EmptyState title="No campaigns yet" action={<ButtonLink href="/campaigns">Create a campaign</ButtonLink>}>
          A campaign pairs a list with an email design. You can send yourself a test before it goes out.
        </EmptyState>
      ) : (
        <Card className="divide-y divide-rule overflow-hidden">
          {recent.map((c) => (
            <Link key={c.id} href={`/campaigns/${c.id}`} className="grid gap-2 px-5 py-4 transition-colors hover:bg-sunken sm:grid-cols-[1fr_180px_auto] sm:items-center sm:gap-6">
              <span className="truncate font-semibold">{c.name}</span>
              <span className="text-sm text-muted tabular-nums">
                {c.total > 0 ? (
                  <>
                    {c.sent.toLocaleString()} of {c.total.toLocaleString()} sent
                    <SendBar {...c} className="mt-1.5" />
                  </>
                ) : (
                  "Not sent yet"
                )}
              </span>
              <Badge>{c.status}</Badge>
            </Link>
          ))}
        </Card>
      )}
    </>
  );
}
