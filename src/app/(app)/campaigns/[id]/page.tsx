import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { RECIPIENT_STATUSES } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { checkBundle, firstContact, getOwnCampaign, listContactCount, readinessIssues } from "@/lib/campaigns";
import { Badge, Button, Card, PageHeader, cx } from "@/components/ui";
import {
  cancelCampaign,
  deleteCampaign,
  duplicateCampaign,
  pauseCampaign,
  resumeCampaign,
  retryFailed,
} from "../actions";
import { ContentEditor } from "./content-editor";
import { AttachmentsPanel, ConfirmButton, LiveProgress, ReviewPanel, SetupForm } from "./panels";

const TABS = [
  ["setup", "1. Setup"],
  ["content", "2. Content"],
  ["attachments", "3. Attachments"],
  ["review", "4. Review & send"],
] as const;
type Tab = (typeof TABS)[number][0];

export default async function CampaignPage({ params, searchParams }: PageProps<"/campaigns/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const campaign = await getOwnCampaign(user.id, id);
  if (!campaign) notFound();

  const [list] = campaign.listId ? await db.select().from(schema.lists).where(eq(schema.lists.id, campaign.listId)) : [];
  const tags = [
    { key: "email", label: "Email" },
    ...(list?.columns ?? []),
    { key: "unsubscribe_url", label: "Unsubscribe link" },
  ];
  const sampleContact = await firstContact(campaign.listId);
  const sample: Record<string, string> = {
    ...(sampleContact?.data ?? {}),
    email: sampleContact?.email ?? user.email,
    unsubscribe_url: "#",
  };

  const isDraft = campaign.status === "draft";
  const tab: Tab = TABS.some(([t]) => t === sp.tab) ? (sp.tab as Tab) : "setup";

  const header = (
    <PageHeader
      title={campaign.name}
      description={
        <span className="inline-flex items-center gap-2">
          <Badge>{campaign.status}</Badge>
          {campaign.subject && <span className="truncate">{campaign.subject}</span>}
        </span>
      }
      actions={
        <>
          <form action={duplicateCampaign}>
            <input type="hidden" name="id" value={campaign.id} />
            <Button variant="secondary">Duplicate</Button>
          </form>
          {!["queued", "sending"].includes(campaign.status) && (
            <form action={deleteCampaign}>
              <input type="hidden" name="id" value={campaign.id} />
              <ConfirmButton variant="danger" message="Delete this campaign and its send history?">
                Delete
              </ConfirmButton>
            </form>
          )}
        </>
      }
    />
  );

  if (!isDraft) return <Report campaign={campaign} header={header} sample={sample} filter={sp.status} page={Number(sp.page) || 1} />;

  return (
    <>
      {header}
      <nav className="mb-6 flex gap-1 overflow-x-auto border-b border-stone-200">
        {TABS.map(([key, label]) => (
          <Link
            key={key}
            href={`?tab=${key}`}
            className={cx(
              "-mb-px border-b-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap",
              tab === key ? "border-brand-500 text-ink" : "border-transparent text-stone-500 hover:text-ink",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>

      {tab === "setup" && <SetupTab campaign={campaign} userId={user.id} />}
      {tab === "content" && (
        <ContentEditor
          campaignId={campaign.id}
          initialMode={campaign.editorMode}
          initialHtml={campaign.html}
          initialDesign={campaign.design}
          tags={tags}
          sample={sample}
          readOnly={false}
        />
      )}
      {tab === "attachments" && <AttachmentsTab campaign={campaign} tags={tags.map((t) => t.key)} />}
      {tab === "review" && <ReviewTab campaign={campaign} listName={list?.name} userEmail={user.email} />}
    </>
  );
}

async function SetupTab({ campaign, userId }: { campaign: schema.Campaign; userId: string }) {
  const accounts = await db
    .select()
    .from(schema.mailgunAccounts)
    .where(eq(schema.mailgunAccounts.userId, userId))
    .orderBy(desc(schema.mailgunAccounts.createdAt));
  const lists = await db
    .select({
      id: schema.lists.id,
      name: schema.lists.name,
      count: sql<number>`(SELECT COUNT(*) FROM contacts c WHERE c.list_id = ${schema.lists.id})`,
    })
    .from(schema.lists)
    .where(eq(schema.lists.userId, userId))
    .orderBy(desc(schema.lists.createdAt));
  return (
    <Card className="max-w-3xl p-6">
      {!accounts.length && (
        <p className="mb-4 text-sm text-stone-600">
          You need a Mailgun connection first. <Link href="/connections" className="font-medium text-brand-600 underline">Connect Mailgun</Link>
        </p>
      )}
      <SetupForm
        campaign={campaign}
        accounts={accounts.map(({ id, label, domain, defaultFromName, defaultFromLocal }) => ({ id, label, domain, defaultFromName, defaultFromLocal }))}
        lists={lists.map((l) => ({ ...l, count: Number(l.count) }))}
      />
    </Card>
  );
}

async function AttachmentsTab({ campaign, tags }: { campaign: schema.Campaign; tags: string[] }) {
  const files = await db.select().from(schema.campaignFiles).where(eq(schema.campaignFiles.campaignId, campaign.id));
  const shared = files.filter((f) => f.kind === "shared");
  const bundle = files.filter((f) => f.kind === "bundle");
  return (
    <Card className="max-w-3xl p-6">
      <AttachmentsPanel
        campaign={campaign}
        shared={shared}
        bundleCount={bundle.length}
        bundleSample={bundle.slice(0, 3).map((f) => f.filename)}
        check={await checkBundle(campaign)}
        tags={tags.filter((t) => t !== "unsubscribe_url")}
      />
    </Card>
  );
}

async function ReviewTab({ campaign, listName, userEmail }: { campaign: schema.Campaign; listName?: string; userEmail: string }) {
  const [account] = campaign.accountId
    ? await db.select().from(schema.mailgunAccounts).where(eq(schema.mailgunAccounts.id, campaign.accountId))
    : [];
  const count = await listContactCount(campaign.listId);
  const [{ suppressed }] = campaign.listId
    ? await db
        .select({ suppressed: sql<number>`count(*)` })
        .from(schema.contacts)
        .innerJoin(
          schema.suppressions,
          and(eq(schema.suppressions.email, schema.contacts.email), eq(schema.suppressions.userId, campaign.userId)),
        )
        .where(eq(schema.contacts.listId, campaign.listId))
    : [{ suppressed: 0 }];
  const files = await db.select().from(schema.campaignFiles).where(eq(schema.campaignFiles.campaignId, campaign.id));

  const summary: [string, string][] = [
    ["From", account ? `${campaign.fromName} <${campaign.fromLocal}@${account.domain}>` : "—"],
    ["Reply-to", campaign.replyTo || "Sender address"],
    ["Subject", campaign.subject || "—"],
    ["Recipients", listName ? `${listName} · ${count.toLocaleString()} contacts, ${Number(suppressed).toLocaleString()} suppressed` : "—"],
    ["Shared attachments", String(files.filter((f) => f.kind === "shared").length)],
    ["Per-recipient files", campaign.recipientFilePattern ? `${campaign.recipientFilePattern}${campaign.recipientFileRename ? ` → ${campaign.recipientFileRename}` : ""}` : "Off"],
    ["Sending mode", campaign.recipientFilePattern ? "One by one (per-recipient files)" : "Mailgun batch, 500 per request"],
  ];

  return (
    <Card className="max-w-3xl p-6">
      <ReviewPanel campaign={campaign} issues={await readinessIssues(campaign)} summary={summary} defaultTestEmail={userEmail} />
    </Card>
  );
}

const REPORT_PAGE = 50;

async function Report({
  campaign,
  header,
  sample,
  filter,
  page,
}: {
  campaign: schema.Campaign;
  header: React.ReactNode;
  sample: Record<string, string>;
  filter: string | string[] | undefined;
  page: number;
}) {
  const status = RECIPIENT_STATUSES.find((s) => s === filter);
  const where = and(
    eq(schema.campaignRecipients.campaignId, campaign.id),
    status ? eq(schema.campaignRecipients.status, status) : undefined,
  );
  const rows = await db
    .select()
    .from(schema.campaignRecipients)
    .where(where)
    .orderBy(schema.campaignRecipients.id)
    .limit(REPORT_PAGE + 1)
    .offset((page - 1) * REPORT_PAGE);
  const hasNext = rows.length > REPORT_PAGE;
  const s = campaign.status;
  const idField = <input type="hidden" name="id" value={campaign.id} />;

  return (
    <>
      {header}
      <div className="mb-6 flex flex-wrap gap-2">
        {["queued", "sending"].includes(s) && (
          <form action={pauseCampaign}>{idField}<Button variant="secondary">Pause</Button></form>
        )}
        {["paused", "failed"].includes(s) && (
          <form action={resumeCampaign}>{idField}<Button>Resume</Button></form>
        )}
        {["completed", "failed", "paused"].includes(s) && campaign.failed > 0 && (
          <form action={retryFailed}>{idField}<Button variant="secondary">Retry {campaign.failed} failed</Button></form>
        )}
        {["queued", "sending", "paused", "failed"].includes(s) && (
          <form action={cancelCampaign}>
            {idField}
            <ConfirmButton variant="danger" message="Cancel this campaign? Unsent emails will not go out.">Cancel</ConfirmButton>
          </form>
        )}
      </div>

      <LiveProgress
        key={s}
        campaignId={campaign.id}
        initial={{ status: s, total: campaign.total, sent: campaign.sent, failed: campaign.failed, skipped: campaign.skipped, lastError: campaign.lastError }}
      />

      <div className="mt-10 mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Recipients</h2>
        <div className="flex gap-1 text-sm">
          {[undefined, ...RECIPIENT_STATUSES].map((st) => (
            <Link
              key={st ?? "all"}
              href={st ? `?status=${st}` : "?"}
              className={cx("rounded-md px-2.5 py-1 capitalize", status === st ? "bg-ink text-white" : "text-stone-600 hover:bg-stone-100")}
            >
              {st ?? "All"}
            </Link>
          ))}
        </div>
      </div>
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-stone-200 bg-stone-50 text-xs text-stone-500">
            <tr>
              <th className="px-4 py-2 font-medium">Email</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {rows.slice(0, REPORT_PAGE).map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-2">{r.email}</td>
                <td className="px-4 py-2"><Badge>{r.status}</Badge></td>
                <td className="max-w-md truncate px-4 py-2 text-xs text-stone-500" title={r.error ?? r.messageId ?? ""}>
                  {r.error ?? (r.sentAt ? `Sent ${r.sentAt.toISOString().replace("T", " ").slice(0, 19)} UTC` : "")}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-10 text-center text-stone-500">
                  {s === "queued" ? "Recipients appear once sending starts" : "No recipients"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {(page > 1 || hasNext) && (
          <div className="flex justify-end gap-3 border-t border-stone-100 px-4 py-3 text-sm text-stone-500">
            {page > 1 && <Link href={`?${status ? `status=${status}&` : ""}page=${page - 1}`}>← Prev</Link>}
            <span>Page {page}</span>
            {hasNext && <Link href={`?${status ? `status=${status}&` : ""}page=${page + 1}`}>Next →</Link>}
          </div>
        )}
      </Card>

      <h2 className="mt-10 mb-3 font-semibold">Email content</h2>
      <ContentEditor
        campaignId={campaign.id}
        initialMode={campaign.editorMode}
        initialHtml={campaign.html}
        initialDesign={null}
        tags={[]}
        sample={sample}
        readOnly
      />
    </>
  );
}
