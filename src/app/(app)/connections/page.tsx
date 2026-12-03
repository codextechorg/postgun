import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { Badge, Card, PageHeader } from "@/components/ui";
import { ConfirmButton } from "@/components/confirm-button";
import { deleteConnection } from "./actions";
import { AddConnectionForm, ConnectionActions } from "./forms";

export const metadata = { title: "Mailgun" };

export default async function ConnectionsPage() {
  const user = await requireUser();
  const accounts = await db
    .select()
    .from(schema.mailgunAccounts)
    .where(eq(schema.mailgunAccounts.userId, user.id))
    .orderBy(desc(schema.mailgunAccounts.createdAt));

  return (
    <>
      <PageHeader
        title="Mailgun connections"
        description="Campaigns send through these domains. API keys are encrypted and never shown again."
      />
      <div className="space-y-4">
        {accounts.map((a) => (
          <Card key={a.id} className="p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-wide text-lg font-bold wrap-anywhere">{a.label}</h2>
                  <Badge tone={a.verifiedAt ? "verified" : "failed"}>{a.verifiedAt ? "verified" : "unverified"}</Badge>
                </div>
                <dl className="mt-3 grid gap-x-8 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
                  <dt className="text-muted">Domain</dt>
                  <dd className="font-semibold wrap-anywhere">{a.domain} ({a.region.toUpperCase()} region)</dd>
                  <dt className="text-muted">API key</dt>
                  <dd className="font-mono text-xs leading-5">••••{a.apiKeyHint}</dd>
                  <dt className="text-muted">Default sender</dt>
                  <dd className="wrap-anywhere">
                    {a.defaultFromName} &lt;{a.defaultFromLocal}@{a.domain}&gt;
                  </dd>
                </dl>
              </div>
              <form action={deleteConnection}>
                <input type="hidden" name="id" value={a.id} />
                <ConfirmButton variant="danger" message={`Remove ${a.domain}? Draft campaigns using it will need another connection.`}>
                  Remove
                </ConfirmButton>
              </form>
            </div>
            <div className="mt-5 border-t border-rule pt-4">
              <ConnectionActions id={a.id} />
            </div>
          </Card>
        ))}

        <Card className="p-4 sm:p-8">
          <h2 className="font-wide mb-1 text-lg font-bold">{accounts.length ? "Add another domain" : "Connect your first domain"}</h2>
          <p className="mb-6 text-sm text-muted">We check the key against Mailgun before saving. You&apos;ll find these values in your Mailgun dashboard.</p>
          <AddConnectionForm />
        </Card>
      </div>
    </>
  );
}
