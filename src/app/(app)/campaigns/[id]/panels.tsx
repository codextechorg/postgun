"use client";
import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Field, Input, Notice, Select, Tag, Textarea, cx } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import type { Campaign, CampaignFile } from "@/db/schema";
import { saveAttachmentRules, saveSetup, sendTestEmail, startCampaign, type FormState } from "../actions";

function Result({ state }: { state: FormState }) {
  if (state?.error) return <Notice>{state.error}</Notice>;
  if (state?.ok) return <Notice tone="success">{state.ok}</Notice>;
  return null;
}

type Account = { id: string; label: string; domain: string; defaultFromName: string; defaultFromLocal: string };

export function SetupForm({
  campaign,
  accounts,
  lists,
}: {
  campaign: Campaign;
  accounts: Account[];
  lists: { id: string; name: string; count: number }[];
}) {
  const [state, action] = useActionState<FormState, FormData>(saveSetup, undefined);
  const [accountId, setAccountId] = useState(campaign.accountId ?? accounts[0]?.id ?? "");
  const account = accounts.find((a) => a.id === accountId);
  const [rotate, setRotate] = useState(campaign.rotateFromLocal);

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="id" value={campaign.id} />
      <Result state={state} />
      <Field label="Campaign name" hint="Only you see this">
        <Input name="name" defaultValue={campaign.name} required />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Send through">
          <Select name="accountId" value={accountId} onChange={(e) => setAccountId(e.target.value)} required>
            {!accounts.length && <option value="">Connect Mailgun first</option>}
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label} ({a.domain})
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Recipients">
          <Select name="listId" defaultValue={campaign.listId ?? ""} required>
            <option value="" disabled>
              Choose a list
            </option>
            {lists.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name} ({l.count.toLocaleString()})
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Sender name">
          <Input name="fromName" defaultValue={campaign.fromName || account?.defaultFromName} required />
        </Field>
        <Field label="Sender address">
          <div className="flex">
            <Input name="fromLocal" defaultValue={campaign.fromLocal || account?.defaultFromLocal} required className="rounded-r-none" />
            <span className="flex shrink-0 items-center rounded-r-md border border-l-0 border-rule bg-slate-50 px-3 text-sm text-slate-600">
              @{account?.domain ?? "domain"}
            </span>
          </div>
        </Field>
      </div>
      <div className="space-y-3 rounded-md border border-rule bg-slate-50 p-4">
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            name="rotateFromLocal"
            checked={rotate}
            onChange={(e) => setRotate(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-brand-500"
          />
          <span>
            <span className="block text-sm font-semibold text-ink">Rotate sender address</span>
            <span className="block text-xs text-slate-500">
              Every 100 recipients get a different address @{account?.domain ?? "domain"}. The sender name stays the
              same. Set a reply-to so replies reach a mailbox you read.
            </span>
          </span>
        </label>
        <div className={cx(!rotate && "hidden")}>
          <Field
            label="Alternate sender addresses (optional)"
            hint="Only the part before @, one per line, up to 50. Leave empty to use random addresses like k3f9x2qa."
          >
            <Textarea
              name="fromLocals"
              rows={4}
              defaultValue={(campaign.fromLocals ?? []).join("\n")}
              placeholder={"hello\nteam\nupdates"}
              className="font-mono text-xs"
            />
          </Field>
        </div>
      </div>
      <Field label="Reply-to (optional)" hint="Where replies go, if not the sender address">
        <Input name="replyTo" type="email" defaultValue={campaign.replyTo} placeholder="team@example.com" />
      </Field>
      <Field label="Subject" hint="Merge tags work here too, e.g. Your certificate, {{name}}">
        <Input name="subject" defaultValue={campaign.subject} required />
      </Field>
      <SubmitButton>Save setup</SubmitButton>
    </form>
  );
}

function FileDrop({ campaignId, kind, label, accept }: { campaignId: string; kind: "shared" | "bundle"; label: string; accept?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError("");
    const body = new FormData();
    body.set("kind", kind);
    for (const f of files) body.append("files", f);
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/files`, { method: "POST", body });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Upload failed");
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const [over, setOver] = useState(false);

  return (
    <div className="space-y-2">
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          if (!busy) upload(e.dataTransfer.files);
        }}
        className={cx(
          "flex cursor-pointer flex-col items-center rounded-lg border-2 border-dashed px-4 py-7 text-center text-sm transition-colors focus-within:border-brand-500",
          over ? "border-brand-500 bg-brand-50" : "border-slate-300 bg-slate-50 hover:border-brand-500",
        )}
      >
        <span className="font-semibold text-ink">{busy ? "Uploading…" : label}</span>
        <span className="mt-1 text-xs text-slate-500">Drop files here or click to browse</span>
        <input type="file" multiple accept={accept} className="sr-only" disabled={busy} onChange={(e) => upload(e.target.files)} />
      </label>
      {error && <Notice>{error}</Notice>}
    </div>
  );
}

async function removeFiles(campaignId: string, query: string) {
  await fetch(`/api/campaigns/${campaignId}/files?${query}`, { method: "DELETE" });
}

export function AttachmentsPanel({
  campaign,
  shared,
  bundleCount,
  bundleSample,
  check,
  tags,
}: {
  campaign: Campaign;
  shared: CampaignFile[];
  bundleCount: number;
  bundleSample: string[];
  check: { total: number; matched: number; missing: { email: string; file: string }[]; missingCount: number } | null;
  tags: string[];
}) {
  const router = useRouter();
  const [state, action] = useActionState<FormState, FormData>(saveAttachmentRules, undefined);
  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <div>
          <h3 className="text-lg font-bold tracking-tight">Same file for everyone</h3>
          <p className="text-sm text-slate-500">A brochure, PDF or invite attached to every email. Keep the total under 20MB.</p>
        </div>
        {shared.length > 0 && (
          <ul className="divide-y divide-slate-100 rounded-md border border-rule bg-white">
            {shared.map((f) => (
              <li key={f.id} className="flex items-center justify-between px-4 py-2 text-sm">
                <span className="min-w-0 truncate">
                  {f.filename} <span className="text-slate-400 tabular-nums">({(f.size / 1024).toFixed(0)} KB)</span>
                </span>
                <button
                  className="shrink-0 text-xs font-semibold text-slate-500 hover:text-stamp-700"
                  onClick={async () => {
                    await removeFiles(campaign.id, `fileId=${f.id}`);
                    router.refresh();
                  }}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
        <FileDrop campaignId={campaign.id} kind="shared" label="Add files" />
      </section>

      <section className="space-y-4 border-t border-rule pt-8">
        <div>
          <h3 className="text-lg font-bold tracking-tight">A different file for each recipient</h3>
          <p className="text-sm text-slate-500">
            For certificates and tickets. Upload all files (or one ZIP), then tell us how to find each person&apos;s file using
            their list columns. Emails are sent one by one in this mode.
          </p>
        </div>

        <form action={action} className="space-y-4">
          <input type="hidden" name="id" value={campaign.id} />
          <Result state={state} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="File name pattern" hint={<>e.g. <code>certificate {"{{order}}"}.jpg</code>. Leave empty to turn off.</>}>
              <Input name="pattern" defaultValue={campaign.recipientFilePattern} placeholder="certificate {{order}}.jpg" />
            </Field>
            <Field label="Rename attachment to (optional)" hint={<>e.g. <code>{"{{name}}"}.jpg</code></>}>
              <Input name="rename" defaultValue={campaign.recipientFileRename} placeholder="{{name}}.jpg" />
            </Field>
          </div>
          <p className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            Available tags:
            {tags.map((t) => (
              <Tag key={t}>{`{{${t}}}`}</Tag>
            ))}
          </p>
          <SubmitButton variant="secondary">Save pattern</SubmitButton>
        </form>

        <div className="flex items-center justify-between text-sm">
          <span>
            {bundleCount.toLocaleString()} file{bundleCount === 1 ? "" : "s"} uploaded
            {bundleSample.length > 0 && <span className="text-slate-400">, e.g. {bundleSample.join(", ")}{bundleCount > bundleSample.length ? "…" : ""}</span>}
          </span>
          {bundleCount > 0 && (
            <button
              className="text-xs font-semibold text-slate-500 hover:text-stamp-700"
              onClick={async () => {
                if (!confirm("Remove all per-recipient files?")) return;
                await removeFiles(campaign.id, "kind=bundle");
                router.refresh();
              }}
            >
              Remove all
            </button>
          )}
        </div>
        <FileDrop campaignId={campaign.id} kind="bundle" label="Upload files or a .zip" />

        {check && (
          <Notice tone={check.missingCount === 0 ? "success" : "error"}>
            {check.matched.toLocaleString()} of {check.total.toLocaleString()} recipients have a matching file.
            {check.missingCount > 0 && (
              <>
                {" "}Recipients without one will be marked failed. Examples:
                <ul className="mt-1 list-inside list-disc font-mono text-xs">
                  {check.missing.slice(0, 5).map((m) => (
                    <li key={m.email}>
                      {m.email}: {m.file || "(empty name)"}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Notice>
        )}
      </section>
    </div>
  );
}

export function ReviewPanel({
  campaign,
  issues,
  summary,
  defaultTestEmail,
}: {
  campaign: Campaign;
  issues: string[];
  summary: [string, string][];
  defaultTestEmail: string;
}) {
  const [testState, test] = useActionState<FormState, FormData>(sendTestEmail, undefined);
  const [startState, start] = useActionState<FormState, FormData>(startCampaign, undefined);
  const router = useRouter();
  useEffect(() => {
    if (startState?.ok) router.refresh();
  }, [startState, router]);

  return (
    <div className="space-y-8">
      <dl className="divide-y divide-slate-100 text-sm">
        {summary.map(([k, v]) => (
          <div key={k} className="grid gap-1 py-2.5 first:pt-0 sm:grid-cols-[170px_1fr] sm:gap-6">
            <dt className="text-slate-500">{k}</dt>
            <dd className="font-semibold break-words">{v}</dd>
          </div>
        ))}
      </dl>

      <section className="space-y-3 border-t border-rule pt-6">
        <h3 className="text-lg font-bold tracking-tight">Send a test</h3>
        <form action={test} className="flex max-w-md flex-col gap-2 sm:flex-row">
          <input type="hidden" name="id" value={campaign.id} />
          <Input name="to" type="email" aria-label="Test recipient" defaultValue={defaultTestEmail} required />
          <SubmitButton variant="secondary" pendingText="Sending…" className="shrink-0">Send test</SubmitButton>
        </form>
        <p className="text-xs text-slate-500">Uses the first contact&apos;s data for merge tags.</p>
        <Result state={testState} />
      </section>

      <section className="space-y-3 border-t border-rule pt-6">
        <h3 className="text-lg font-bold tracking-tight">Send campaign</h3>
        {issues.length > 0 ? (
          <Notice>
            Fix these before sending:
            <ul className="mt-1 list-inside list-disc">
              {issues.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </Notice>
        ) : (
          <form
            action={start}
            onSubmit={(e) => {
              if (!confirm("Start sending now? This can be paused but emails already sent can't be recalled.")) e.preventDefault();
            }}
          >
            <input type="hidden" name="id" value={campaign.id} />
            <SubmitButton pendingText="Starting…" className="px-5 py-2.5">Send campaign now</SubmitButton>
            <p className="mt-2 text-xs text-slate-500">You can pause or cancel while it sends. Emails already delivered can&apos;t be recalled.</p>
          </form>
        )}
        <Result state={startState} />
      </section>
    </div>
  );
}

type Progress = { status: string; total: number; sent: number; failed: number; skipped: number; lastError: string | null };

export function LiveProgress({ campaignId, initial }: { campaignId: string; initial: Progress }) {
  const [p, setP] = useState(initial);
  const router = useRouter();
  const live = p.status === "queued" || p.status === "sending";

  useEffect(() => {
    if (!live) return;
    const t = setInterval(async () => {
      const res = await fetch(`/api/campaigns/${campaignId}/status`, { cache: "no-store" });
      if (!res.ok) return;
      const next: Progress = await res.json();
      setP(next);
      if (next.status !== "queued" && next.status !== "sending") router.refresh();
    }, 2500);
    return () => clearInterval(t);
  }, [campaignId, live, router]);

  const done = p.sent + p.failed + p.skipped;
  const pct = p.total ? Math.round((done / p.total) * 100) : 0;
  const stats: [string, number, string][] = [
    ["Recipients", p.total, "text-ink"],
    ["Sent", p.sent, "text-brand-700"],
    ["Failed", p.failed, p.failed ? "text-stamp-700" : "text-ink"],
    ["Skipped", p.skipped, "text-slate-500"],
  ];

  return (
    <div className="rounded-lg border border-rule bg-white">
      <dl className="grid grid-cols-2 sm:grid-cols-4 sm:divide-x sm:divide-rule">
        {stats.map(([label, n, color]) => (
          <div key={label} className="px-5 py-4">
            <dt className="text-sm text-slate-500">{label}</dt>
            <dd className={`mt-1 text-3xl font-extrabold tracking-tight tabular-nums ${color}`}>{n.toLocaleString()}</dd>
          </div>
        ))}
      </dl>
      <div className="border-t border-rule px-5 py-4">
        <div
          className="h-4 overflow-hidden rounded-sm bg-slate-100"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Campaign progress"
        >
          <div
            className={cx("cancel-lines h-full bg-brand-500 transition-[width] duration-700", live && "cancel-lines-live")}
            style={{ width: `${Math.max(pct, live ? 2 : 0)}%` }}
          />
        </div>
        <p className="mt-2 text-sm text-slate-600" aria-live="polite">
          {p.status === "queued"
            ? "Waiting for the sender to pick this up and check suppressions…"
            : `${pct}% processed${live ? ", updating live" : ""}`}
        </p>
        {p.lastError && (
          <div className="mt-3">
            <Notice>{p.lastError}</Notice>
          </div>
        )}
      </div>
    </div>
  );
}
