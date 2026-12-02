import { requireAdmin } from "@/lib/auth";
import { overview } from "@/lib/admin";
import { Card, PageHeader, SectionTitle, Stat } from "@/components/ui";

const usd = (v: number) => `$${v.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

export default async function AdminOverview() {
  await requireAdmin();
  const o = await overview();
  const groups: { title: string; stats: [string, number, string?][] }[] = [
    {
      title: "Users",
      stats: [
        ["Total users", o.users.total],
        ["New, 7 days", o.users.week],
        ["New, 30 days", o.users.month],
        ["Active, 30 days", o.users.active],
      ],
    },
    {
      title: "Sending",
      stats: [
        ["Emails this month", o.emailsThisMonth],
        ["Campaigns sending now", o.sendingNow],
        ["Suspended users", o.users.suspended, o.users.suspended ? "text-stamp-700" : undefined],
      ],
    },
    {
      title: "Pro users",
      stats: [
        ["Monthly", o.pro.subscription],
        ["Lifetime", o.pro.lifetime],
        ["Admin-granted", o.pro.admin],
      ],
    },
  ];
  return (
    <>
      <PageHeader title="Admin" description="Everyone using this Postgun instance, at a glance." />
      <div className="space-y-10">
        {groups.map((g) => (
          <section key={g.title}>
            <SectionTitle>{g.title}</SectionTitle>
            <Card>
              <dl className="grid grid-cols-2 divide-rule sm:grid-cols-4 sm:divide-x">
                {g.stats.map(([label, value, tone]) => (
                  <Stat key={label} label={label} value={value} tone={tone} />
                ))}
              </dl>
            </Card>
          </section>
        ))}
        <section>
          <SectionTitle>Revenue</SectionTitle>
          <Card className="grid gap-px overflow-hidden bg-rule sm:grid-cols-3">
            {[
              ["Monthly recurring (est.)", usd(o.mrr)],
              ["Collected this month", usd(o.revenueThisMonth)],
              ["Collected all time", usd(o.revenueAllTime)],
            ].map(([label, value]) => (
              <div key={label} className="bg-surface px-5 py-4">
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="font-wide mt-1 text-[1.75rem] font-extrabold tabular-nums">{value}</dd>
              </div>
            ))}
          </Card>
          <p className="mt-3 text-sm text-muted">
            Lifetime deal: {o.lifetime.sold} of {o.lifetime.limit} sold ({o.lifetime.enabled ? "on sale" : "not on sale"}).
          </p>
        </section>
      </div>
    </>
  );
}
