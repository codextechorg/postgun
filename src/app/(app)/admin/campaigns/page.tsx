import Link from "next/link";
import { CAMPAIGN_STATUSES } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { listAllCampaigns } from "@/lib/admin";
import { Badge, Card, PageHeader, Pager, SendBar, cx } from "@/components/ui";

export const metadata = { title: "Admin · Campaigns" };

export default async function AdminCampaigns({ searchParams }: PageProps<"/admin/campaigns">) {
  await requireAdmin();
  const sp = await searchParams;
  const status = typeof sp.status === "string" && (CAMPAIGN_STATUSES as readonly string[]).includes(sp.status) ? sp.status : null;
  const page = Math.max(1, Number(sp.page) || 1);
  const { rows, pages } = await listAllCampaigns(status, page);

  return (
    <>
      <PageHeader title="Campaigns" description="Every campaign across all users, newest activity first. Metadata only: bodies, contacts and Mailgun keys aren't shown." />
      <div className="mb-4 flex flex-wrap gap-1.5 text-sm">
        {[null, ...CAMPAIGN_STATUSES].map((s) => (
          <Link
            key={s ?? "all"}
            href={s ? `/admin/campaigns?status=${s}` : "/admin/campaigns"}
            className={cx(
              "rounded-md px-3 py-1.5 font-semibold capitalize transition-colors",
              s === status ? "bg-ink text-paper" : "text-muted hover:bg-well hover:text-ink",
            )}
          >
            {s ?? "all"}
          </Link>
        ))}
      </div>
      <Card className="divide-y divide-rule overflow-hidden">
        {rows.length === 0 && <p className="px-5 py-8 text-sm text-muted">Nothing here.</p>}
        {rows.map((c) => (
          <div key={c.id} className="grid gap-2 px-5 py-4 text-sm sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] sm:items-center sm:gap-6">
            <div className="min-w-0">
              <p className="truncate font-semibold">{c.name}</p>
              <p className="truncate text-xs text-muted">{c.subject || "No subject"}</p>
              <Link href={`/admin/users/${c.userId}`} className="text-xs font-semibold text-brand-600 hover:underline">
                {c.userEmail}
              </Link>
            </div>
            <div className="text-muted tabular-nums">
              {c.total > 0 ? (
                <>
                  {c.sent.toLocaleString()} sent · {c.failed.toLocaleString()} failed of {c.total.toLocaleString()}
                  <SendBar total={c.total} sent={c.sent} failed={c.failed} skipped={c.skipped} className="mt-1.5" />
                </>
              ) : (
                "Not started"
              )}
            </div>
            <Badge>{c.status}</Badge>
            {c.lastError && <p className="text-xs wrap-break-word text-stamp-700 sm:col-span-3">{c.lastError}</p>}
          </div>
        ))}
      </Card>
      <div className="mt-4">
        <Pager page={page} pages={pages} href={(p) => `/admin/campaigns?page=${p}${status ? `&status=${status}` : ""}`} />
      </div>
    </>
  );
}
