import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { listUsers } from "@/lib/admin";
import { effectivePlan, monthlyLimit } from "@/lib/plans";
import { Badge, Button, Card, Input, PageHeader, Pager } from "@/components/ui";

export const metadata = { title: "Admin · Users" };
const date = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "—");

export default async function AdminUsers({ searchParams }: PageProps<"/admin/users">) {
  await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const { rows, total, pages } = await listUsers(q, page);

  return (
    <>
      <PageHeader title="Users" description={`${total.toLocaleString()} ${q ? "matching" : "total"}`} />
      <form className="mb-4 flex gap-2" role="search">
        <Input name="q" type="search" aria-label="Search users" defaultValue={q} placeholder="Name or email" className="sm:max-w-72" />
        <Button variant="secondary">Search</Button>
      </form>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b border-rule text-xs text-muted">
            <tr>
              {["User", "Plan", "Usage this month", "Campaigns", "Last seen", "Joined"].map((h) => (
                <th key={h} className="px-4 py-3 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {rows.map((u) => {
              const limit = monthlyLimit(u);
              return (
                <tr key={u.id} className="transition-colors hover:bg-sunken">
                  <td className="px-4 py-3">
                    <Link href={`/admin/users/${u.id}`} className="block font-semibold text-ink hover:text-brand-600">
                      {u.name} {u.role === "admin" && <span className="text-xs text-brand-600">admin</span>}
                    </Link>
                    <span className="text-xs text-muted">{u.email}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={effectivePlan(u) === "pro" ? "completed" : "draft"}>{effectivePlan(u)}</Badge>
                      {u.suspendedAt && <Badge tone="failed">suspended</Badge>}
                    </div>
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {Number(u.used).toLocaleString()}
                    <span className="text-muted"> / {Number.isFinite(limit) ? limit.toLocaleString() : "∞"}</span>
                  </td>
                  <td className="px-4 py-3 tabular-nums">{Number(u.campaigns)}</td>
                  <td className="px-4 py-3 text-muted">{date(u.lastSeenAt)}</td>
                  <td className="px-4 py-3 text-muted">{date(u.createdAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      <div className="mt-4">
        <Pager page={page} pages={pages} href={(p) => `/admin/users?page=${p}${q ? `&q=${encodeURIComponent(q)}` : ""}`} />
      </div>
    </>
  );
}
