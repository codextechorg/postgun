import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { Badge, Card, EmptyState, Input, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { createCampaign } from "./actions";

export const metadata = { title: "Campaigns" };

export default async function CampaignsPage() {
  const user = await requireUser();
  const campaigns = await db
    .select()
    .from(schema.campaigns)
    .where(eq(schema.campaigns.userId, user.id))
    .orderBy(desc(schema.campaigns.createdAt));

  return (
    <>
      <PageHeader title="Campaigns" />
      <form action={createCampaign} className="mb-6 flex max-w-lg gap-2">
        <Input name="name" placeholder="Campaign name, e.g. Summit certificates" required />
        <SubmitButton pendingText="Creating…">New campaign</SubmitButton>
      </form>
      {campaigns.length === 0 ? (
        <EmptyState title="No campaigns yet">Create one above. You&apos;ll pick the list, design the email and send.</EmptyState>
      ) : (
        <Card className="divide-y divide-stone-100">
          {campaigns.map((c) => (
            <Link key={c.id} href={`/campaigns/${c.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-stone-50">
              <div className="min-w-0">
                <p className="truncate font-medium">{c.name}</p>
                <p className="truncate text-sm text-stone-500">{c.subject || "No subject yet"}</p>
              </div>
              <div className="flex items-center gap-4 text-sm text-stone-500">
                {c.total > 0 && (
                  <span className="tabular-nums">
                    {c.sent.toLocaleString()} / {c.total.toLocaleString()} sent
                  </span>
                )}
                <Badge>{c.status}</Badge>
              </div>
            </Link>
          ))}
        </Card>
      )}
    </>
  );
}
