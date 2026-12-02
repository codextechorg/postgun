import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { Badge, Card, EmptyState, Input, PageHeader, SendBar } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { createCampaign } from "./actions";

export const metadata = { title: "Campaigns" };
const dateFmt = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export default async function CampaignsPage() {
  const user = await requireUser();
  const campaigns = await db
    .select()
    .from(schema.campaigns)
    .where(eq(schema.campaigns.userId, user.id))
    .orderBy(desc(schema.campaigns.createdAt));

  return (
    <>
      <PageHeader title="Campaigns" description="Each campaign sends one email design to one list. Drafts stay editable until you send." />
      <form action={createCampaign} className="mb-8 flex max-w-xl flex-col gap-2 sm:flex-row">
        <Input name="name" aria-label="Campaign name" placeholder="Name it, e.g. Summit certificates" required />
        <SubmitButton pendingText="Creating…" className="shrink-0">Create campaign</SubmitButton>
      </form>
      {campaigns.length === 0 ? (
        <EmptyState title="No campaigns yet">
          Name your first campaign above. Next you&apos;ll choose a list, design the email and send yourself a test.
        </EmptyState>
      ) : (
        <Card className="divide-y divide-rule overflow-hidden">
          {campaigns.map((c) => (
            <Link
              key={c.id}
              href={`/campaigns/${c.id}`}
              className="grid gap-3 px-5 py-4 transition-colors hover:bg-sunken md:grid-cols-[minmax(0,1fr)_200px_100px] md:items-center md:gap-6"
            >
              <div className="min-w-0">
                <p className="truncate font-semibold">{c.name}</p>
                <p className="truncate text-sm text-muted">{c.subject || "No subject yet"}</p>
              </div>
              <div className="text-sm text-muted tabular-nums">
                {c.total > 0 ? (
                  <>
                    <span>
                      {c.sent.toLocaleString()} of {c.total.toLocaleString()} sent
                      {c.failed > 0 && <span className="text-stamp-700">, {c.failed.toLocaleString()} failed</span>}
                    </span>
                    <SendBar {...c} className="mt-1.5" />
                  </>
                ) : (
                  <span>Created {dateFmt.format(c.createdAt)}</span>
                )}
              </div>
              <div className="md:justify-self-end">
                <Badge>{c.status}</Badge>
              </div>
            </Link>
          ))}
        </Card>
      )}
    </>
  );
}
