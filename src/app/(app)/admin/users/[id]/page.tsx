import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { userDetail } from "@/lib/admin";
import { effectivePlan, monthlyLimit } from "@/lib/plans";
import { Badge, Card, PageHeader, SectionTitle } from "@/components/ui";
import { PlanForm, ResetPasswordForm, SuspendForm } from "./forms";

export const metadata = { title: "Admin · User" };
const dt = (d: Date | null) => (d ? d.toISOString().slice(0, 16).replace("T", " ") + " UTC" : "—");

export default async function AdminUser({ params }: PageProps<"/admin/users/[id]">) {
  await requireAdmin();
  const data = await userDetail((await params).id);
  if (!data) notFound();
  const { user, subs, pays, usage, campaigns, accounts, actions } = data;
  const limit = monthlyLimit(user);

  const facts: [string, string][] = [
    ["Email", user.email],
    ["Plan", `${effectivePlan(user)}${user.planSource ? ` (${user.planSource})` : ""}${user.planExpiresAt ? `, until ${dt(user.planExpiresAt)}` : ""}`],
    ["Monthly limit", Number.isFinite(limit) ? limit.toLocaleString() : "Unlimited"],
    ["Joined", dt(user.createdAt)],
    ["Last login", dt(user.lastLoginAt)],
    ["Last seen", dt(user.lastSeenAt)],
    ["Mailgun connections", String(accounts)],
  ];

  return (
    <>
      <PageHeader
        title={user.name}
        description={
          <span className="flex flex-wrap items-center gap-2 wrap-anywhere">
            {user.email}
            {user.role === "admin" && <Badge tone="completed">admin</Badge>}
            {user.suspendedAt && <Badge tone="failed">suspended</Badge>}
          </span>
        }
        actions={<Link href="/admin/users" className="text-sm font-semibold text-brand-600 hover:underline">All users</Link>}
      />
      {user.suspendedAt && (
        <p className="mb-6 text-sm text-stamp-700">
          Suspended {dt(user.suspendedAt)}{user.suspendedReason ? `: ${user.suspendedReason}` : ""}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-wide mb-4 text-lg font-bold">Profile</h2>
          <dl className="space-y-2 text-sm">
            {facts.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4">
                <dt className="shrink-0 text-muted">{k}</dt>
                <dd className="min-w-0 text-right font-medium wrap-anywhere">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card className="p-6">
          <h2 className="font-wide mb-4 text-lg font-bold">Change plan</h2>
          <PlanForm
            userId={user.id}
            plan={effectivePlan(user)}
            expires={user.planSource === "admin" && user.planExpiresAt ? user.planExpiresAt.toISOString().slice(0, 10) : ""}
            customLimit={user.customMonthlyLimit?.toString() ?? ""}
          />
        </Card>
        {user.role !== "admin" && (
          <Card className="p-6 lg:col-span-2">
            <h2 className="font-wide mb-4 text-lg font-bold">Reset password</h2>
            <ResetPasswordForm userId={user.id} />
          </Card>
        )}
        {user.role !== "admin" && (
          <Card className="p-6 lg:col-span-2">
            <h2 className="font-wide mb-4 text-lg font-bold">{user.suspendedAt ? "Reinstate" : "Suspend"}</h2>
            <SuspendForm userId={user.id} suspended={Boolean(user.suspendedAt)} />
          </Card>
        )}
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <section>
          <SectionTitle>Usage</SectionTitle>
          <Card className="divide-y divide-rule text-sm">
            {usage.length === 0 && <p className="px-5 py-4 text-muted">No sends yet.</p>}
            {usage.map((u) => (
              <div key={u.period} className="flex justify-between px-5 py-3">
                <span>{u.period}</span>
                <span className="tabular-nums">{u.emailsSent.toLocaleString()} emails</span>
              </div>
            ))}
          </Card>
        </section>
        <section>
          <SectionTitle>Payments</SectionTitle>
          <Card className="divide-y divide-rule text-sm">
            {subs.map((s) => (
              <div key={s.id} className="px-5 py-3 text-muted wrap-anywhere">
                Subscription {s.paypalSubscriptionId}: {s.status}{s.nextBillingAt ? `, next ${dt(s.nextBillingAt)}` : ""}
              </div>
            ))}
            {pays.length === 0 && subs.length === 0 && <p className="px-5 py-4 text-muted">No payments.</p>}
            {pays.map((p) => (
              <div key={p.id} className="flex justify-between gap-3 px-5 py-3">
                <span>
                  {p.kind} · {dt(p.createdAt)} {p.refundedAt && <Badge tone="failed">refunded</Badge>}
                </span>
                <span className="tabular-nums">{p.amount} {p.currency}</span>
              </div>
            ))}
          </Card>
        </section>
      </div>

      <section className="mt-10">
        <SectionTitle>Campaigns</SectionTitle>
        <Card className="divide-y divide-rule text-sm">
          {campaigns.length === 0 && <p className="px-5 py-4 text-muted">None.</p>}
          {campaigns.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
              <span className="min-w-0 truncate font-semibold">{c.name}</span>
              <span className="text-muted tabular-nums">{c.sent.toLocaleString()} sent · {c.failed.toLocaleString()} failed of {c.total.toLocaleString()}</span>
              <Badge>{c.status}</Badge>
            </div>
          ))}
        </Card>
      </section>

      {actions.length > 0 && (
        <section className="mt-10">
          <SectionTitle>Admin history</SectionTitle>
          <Card className="divide-y divide-rule text-sm">
            {actions.map((a) => (
              <div key={a.id} className="flex flex-wrap justify-between gap-3 px-5 py-3">
                <span className="font-medium">{a.action}</span>
                <span className="min-w-0 text-muted wrap-break-word">{a.detail}</span>
                <span className="text-muted">{dt(a.createdAt)}</span>
              </div>
            ))}
          </Card>
        </section>
      )}
    </>
  );
}
