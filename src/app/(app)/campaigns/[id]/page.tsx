import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { RECIPIENT_STATUSES } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { hasFeature } from "@/lib/plans";
import { checkBundle, firstContact, getOwnCampaign, listContactCount, readinessIssues } from "@/lib/campaigns";
import { Badge, Button, ButtonLink, Card, PageHeader, Pager, SectionTitle, Segmented, cx, segment } from "@/components/ui";
import { ConfirmButton } from "@/components/confirm-button";
import {
  cancelCampaign,
  deleteCampaign,
  duplicateCampaign,
  pauseCampaign,
  resumeCampaign,
  retryFailed,
} from "../actions";
import { ContentEditor } from "./content-editor";
import { AttachmentsPanel, LiveProgress, ReviewPanel, SetupForm } from "./panels";

const TABS = [
  ["setup", "Setup"],
  ["content", "Content"],
  ["attachments", "Attachments"],
  ["review", "Review & send"],
] as const;
type Tab = (typeof TABS)[number][0];

export async function generateMetadata({ params }: PageProps<"/campaigns/[id]">): Promise<Metadata> {
  const user = await requireUser();
  const campaign = await getOwnCampaign(user.id, (await params).id);
  return { title: campaign?.name ?? "Campaign" };
}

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
  const next = TABS[TABS.findIndex(([t]) => t === tab) + 1];
  const stepState: Record<Tab, "done" | "todo" | "optional" | "last"> = {
    setup: campaign.accountId && campaign.listId && campaign.subject && campaign.fromName && campaign.fromLocal ? "done" : "todo",
    content: campaign.html.trim() ? "done" : "todo",
    attachments: campaign.recipientFilePattern ? "done" : "optional",
    review: "last",
  };

  const header = (
    <PageHeader
      title={campaign.name}
      description={
        <span className="flex min-w-0 items-center gap-2">
          <Badge>{campaign.status}</Badge>
          {campaign.subject && <span className="min-w-0 truncate">Subject: {campaign.subject}</span>}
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
      {/* Four stops on one route: the current stop is filled cobalt, finished ones turn green. */}
      <nav aria-label="Campaign steps" className="mb-10">
        <ol className="grid grid-cols-2 gap-1 rounded-2xl border border-rule bg-surface p-1.5 shadow-panel lg:flex lg:gap-0">
          {TABS.map(([key, label], i) => {
            const current = tab === key;
            const state = stepState[key];
            return (
              <li key={key} className="min-w-0 lg:flex-1">
                <Link
                  href={`?tab=${key}`}
                  aria-current={current ? "step" : undefined}
                  className={cx(
                    "flex h-full items-center gap-2 rounded-xl px-2 py-2.5 transition-colors sm:gap-3 sm:px-3.5",
                    current ? "bg-brand-50" : "hover:bg-sunken",
                  )}
                >
                  <span
                    className={cx(
                      "font-wide flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold sm:h-7 sm:w-7",
                      state === "done" ? "bg-ok-100 text-ok-700" : current ? "bg-brand-500 text-white" : "border border-rule-strong text-muted",
                    )}
                    aria-hidden
                  >
                    {state === "done" ? "✓" : i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className={cx("block text-sm leading-tight", current ? "font-bold text-brand-700" : "font-semibold text-ink-soft")}>{label}</span>
                    <span className="mt-0.5 block text-xs whitespace-nowrap text-muted">
                      {state === "done" ? "Done" : state === "optional" ? "Optional" : state === "todo" ? "To do" : "Last step"}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </nav>

      {tab === "setup" && <SetupTab campaign={campaign} userId={user.id} rotationLocked={!hasFeature(user, "rotation")} />}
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
      {tab === "attachments" && <AttachmentsTab campaign={campaign} tags={tags.map((t) => t.key)} locked={!hasFeature(user, "recipientFiles")} />}
      {tab === "review" && <ReviewTab campaign={campaign} listName={list?.name} user={user} />}
      {next && (
        <div className="mt-8 flex max-w-3xl justify-end border-t border-rule pt-6">
          <ButtonLink href={`?tab=${next[0]}`} variant="secondary">
            Continue to {next[1].toLowerCase()}
          </ButtonLink>
        </div>
      )}
    </>
  );
}

async function SetupTab({ campaign, userId, rotationLocked }: { campaign: schema.Campaign; userId: string; rotationLocked: boolean }) {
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
    <Card className="max-w-3xl p-4 sm:p-6">
      {!accounts.length && (
        <p className="mb-4 text-sm text-muted">
          You need a Mailgun connection first. <Link href="/connections" className="font-semibold text-brand-600 underline">Connect Mailgun</Link>
        </p>
      )}
      <SetupForm
        campaign={campaign}
        rotationLocked={rotationLocked}
        accounts={accounts.map(({ id, label, domain, defaultFromName, defaultFromLocal }) => ({ id, label, domain, defaultFromName, defaultFromLocal }))}
        lists={lists.map((l) => ({ ...l, count: Number(l.count) }))}
      />
    </Card>
  );
}

async function AttachmentsTab({ campaign, tags, locked }: { campaign: schema.Campaign; tags: string[]; locked: boolean }) {
  const files = await db.select().from(schema.campaignFiles).where(eq(schema.campaignFiles.campaignId, campaign.id));
  const shared = files.filter((f) => f.kind === "shared");
  const bundle = files.filter((f) => f.kind === "bundle");
  return (
    <Card className="max-w-3xl p-4 sm:p-6">
      <AttachmentsPanel
        campaign={campaign}
        locked={locked}
        shared={shared}
        bundleCount={bundle.length}
        bundleSample={bundle.slice(0, 3).map((f) => f.filename)}
        check={await checkBundle(campaign)}
        tags={tags.filter((t) => t !== "unsubscribe_url")}
      />
    </Card>
  );
}

async function ReviewTab({ campaign, listName, user }: { campaign: schema.Campaign; listName?: string; user: Awaited<ReturnType<typeof requireUser>> }) {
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
    ["Sender address rotation", campaign.rotateFromLocal ? "New random address every 100 recipients, to keep spam rates down" : "Off"],
    ["Reply-to", campaign.replyTo || "Sender address"],
    ["Subject", campaign.subject || "—"],
    ["Recipients", listName ? `${listName}: ${count.toLocaleString()} contacts, ${Number(suppressed).toLocaleString()} suppressed` : "—"],
    ["Shared attachments", String(files.filter((f) => f.kind === "shared").length)],
    ["Per-recipient files", campaign.recipientFilePattern ? `${campaign.recipientFilePattern}${campaign.recipientFileRename ? `, renamed to ${campaign.recipientFileRename}` : ""}` : "Off"],
    ["Sending mode", campaign.recipientFilePattern ? "One by one (per-recipient files)" : `Mailgun batch, ${campaign.rotateFromLocal ? 100 : 500} per request`],
  ];

  return (
    <Card className="max-w-3xl p-4 sm:p-6">
      <ReviewPanel campaign={campaign} issues={await readinessIssues(campaign, user)} summary={summary} defaultTestEmail={user.email} />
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
            <ConfirmButton variant="danger" message="Cancel this campaign? Unsent emails will not go out.">Cancel campaign</ConfirmButton>
          </form>
        )}
      </div>

      <LiveProgress
        key={s}
        campaignId={campaign.id}
        initial={{ status: s, total: campaign.total, sent: campaign.sent, failed: campaign.failed, skipped: campaign.skipped, lastError: campaign.lastError }}
      />

      <div className="mt-12">
      <SectionTitle
        aside={
        <Segmented>
          {[undefined, ...RECIPIENT_STATUSES].map((st) => (
            <Link key={st ?? "all"} href={st ? `?status=${st}` : "?"} aria-current={status === st ? "true" : undefined} className={segment(status === st)}>
              {st ?? "All"}
            </Link>
          ))}
        </Segmented>
        }
      >
        Recipients
      </SectionTitle>
      </div>
      <Card className="overflow-hidden overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-rule bg-sunken text-xs text-muted max-lg:hidden">
            <tr>
              <th className="px-4 py-2.5 font-semibold">Email</th>
              <th className="px-4 py-2.5 font-semibold">Status</th>
              <th className="px-4 py-2.5 font-semibold">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {rows.slice(0, REPORT_PAGE).map((r) => (
              <tr key={r.id} className="max-lg:grid max-lg:grid-cols-[minmax(0,1fr)_auto] max-lg:items-center max-lg:gap-x-3 max-lg:gap-y-1 max-lg:px-4 max-lg:py-3">
                <td className="px-4 py-2 max-lg:truncate max-lg:p-0 lg:whitespace-nowrap">{r.email}</td>
                <td className="px-4 py-2 max-lg:p-0"><Badge>{r.status}</Badge></td>
                <td className="max-w-md truncate px-4 py-2 text-xs text-muted max-lg:col-span-2 max-lg:empty:hidden max-lg:max-w-none max-lg:p-0 lg:min-w-40" title={r.error ?? r.messageId ?? ""}>
                  {r.error ?? (r.sentAt ? `Sent ${r.sentAt.toISOString().replace("T", " ").slice(0, 19)} UTC` : "")}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-10 text-center text-muted">
                  {s === "queued" ? "Recipients appear once sending starts" : "No recipients"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {(page > 1 || hasNext) && (
          <div className="flex justify-end border-t border-rule px-4 py-3">
            <Pager page={page} hasNext={hasNext} href={(p) => `?${status ? `status=${status}&` : ""}page=${p}`} />
          </div>
        )}
      </Card>

      <div className="mt-12">
        <SectionTitle>Email content</SectionTitle>
      </div>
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
