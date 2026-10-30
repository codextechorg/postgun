import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { Badge, Button, Card, PageHeader } from "@/components/ui";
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
          <Card key={a.id} className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold">{a.label}</h2>
                  <Badge tone={a.verifiedAt ? "verified" : "failed"}>{a.verifiedAt ? "verified" : "unverified"}</Badge>
                </div>
                <p className="mt-1 text-sm text-stone-500">
                  {a.domain} · {a.region.toUpperCase()} region · key ••••{a.apiKeyHint}
                </p>
                <p className="mt-1 text-sm text-stone-500">
                  Sends as {a.defaultFromName} &lt;{a.defaultFromLocal}@{a.domain}&gt;
                </p>
              </div>
              <form action={deleteConnection}>
                <input type="hidden" name="id" value={a.id} />
                <Button variant="danger">Remove</Button>
              </form>
            </div>
            <div className="mt-4">
              <ConnectionActions id={a.id} />
            </div>
          </Card>
        ))}

        <Card className="p-6">
          <h2 className="mb-1 font-semibold">{accounts.length ? "Add another domain" : "Connect your first domain"}</h2>
          <p className="mb-5 text-sm text-stone-500">We check the key against Mailgun before saving.</p>
          <AddConnectionForm />
        </Card>
      </div>
    </>
  );
}
