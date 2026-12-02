import "server-only";
import { and, desc, eq, gte, isNull, like, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { PLANS } from "./plans";
import { currentPeriod } from "./usage";
import { lifetimeDealLimit, lifetimeDealEnabled } from "./plans";

const n = (v: unknown) => Number(v ?? 0);
const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000);

export async function overview() {
  const proActive = and(
    eq(schema.users.plan, "pro"),
    or(isNull(schema.users.planExpiresAt), gte(schema.users.planExpiresAt, new Date())),
  );
  const period = currentPeriod();
  const monthStart = new Date(`${period}-01T00:00:00Z`);
  const [[u], [usage], bySource, [rev], [revMonth], [lifetime], [sending]] = await Promise.all([
    db
      .select({
        total: sql<number>`count(*)`,
        week: sql<number>`coalesce(sum(${schema.users.createdAt} >= ${daysAgo(7)}), 0)`,
        month: sql<number>`coalesce(sum(${schema.users.createdAt} >= ${daysAgo(30)}), 0)`,
        active: sql<number>`coalesce(sum(${schema.users.lastSeenAt} >= ${daysAgo(30)}), 0)`,
        suspended: sql<number>`coalesce(sum(${schema.users.suspendedAt} is not null), 0)`,
      })
      .from(schema.users),
    db
      .select({ sent: sql<number>`coalesce(sum(${schema.userUsage.emailsSent}), 0)` })
      .from(schema.userUsage)
      .where(eq(schema.userUsage.period, period)),
    db
      .select({ source: schema.users.planSource, count: sql<number>`count(*)` })
      .from(schema.users)
      .where(proActive)
      .groupBy(schema.users.planSource),
    db
      .select({ total: sql<number>`coalesce(sum(${schema.payments.amount}), 0)` })
      .from(schema.payments)
      .where(isNull(schema.payments.refundedAt)),
    db
      .select({ total: sql<number>`coalesce(sum(${schema.payments.amount}), 0)` })
      .from(schema.payments)
      .where(and(isNull(schema.payments.refundedAt), gte(schema.payments.createdAt, monthStart))),
    db
      .select({ sold: sql<number>`count(*)` })
      .from(schema.payments)
      .where(and(eq(schema.payments.kind, "lifetime"), isNull(schema.payments.refundedAt))),
    db.select({ c: sql<number>`count(*)` }).from(schema.campaigns).where(eq(schema.campaigns.status, "sending")),
  ]);
  const src = Object.fromEntries(bySource.map((r) => [r.source ?? "none", n(r.count)]));
  return {
    users: { total: n(u.total), week: n(u.week), month: n(u.month), active: n(u.active), suspended: n(u.suspended) },
    emailsThisMonth: n(usage.sent),
    pro: { subscription: src.subscription ?? 0, lifetime: src.lifetime ?? 0, admin: src.admin ?? 0 },
    mrr: (src.subscription ?? 0) * PLANS.pro.priceMonthlyUsd,
    revenueAllTime: n(rev.total),
    revenueThisMonth: n(revMonth.total),
    lifetime: { sold: n(lifetime.sold), limit: lifetimeDealLimit(), enabled: lifetimeDealEnabled() },
    sendingNow: n(sending.c),
  };
}

export const USERS_PAGE_SIZE = 25;

export async function listUsers(q: string, page: number) {
  const where = q ? or(like(schema.users.email, `%${q}%`), like(schema.users.name, `%${q}%`)) : undefined;
  const period = currentPeriod();
  const [{ total }] = await db.select({ total: sql<number>`count(*)` }).from(schema.users).where(where);
  const rows = await db
    .select({
      id: schema.users.id,
      name: schema.users.name,
      email: schema.users.email,
      role: schema.users.role,
      plan: schema.users.plan,
      planSource: schema.users.planSource,
      planExpiresAt: schema.users.planExpiresAt,
      customMonthlyLimit: schema.users.customMonthlyLimit,
      suspendedAt: schema.users.suspendedAt,
      lastSeenAt: schema.users.lastSeenAt,
      createdAt: schema.users.createdAt,
      used: sql<number>`coalesce((select emails_sent from user_usage uu where uu.user_id = ${schema.users.id} and uu.period = ${period}), 0)`,
      campaigns: sql<number>`(select count(*) from campaigns c where c.user_id = ${schema.users.id})`,
    })
    .from(schema.users)
    .where(where)
    .orderBy(desc(schema.users.createdAt))
    .limit(USERS_PAGE_SIZE)
    .offset((page - 1) * USERS_PAGE_SIZE);
  return { rows, total: n(total), pages: Math.max(1, Math.ceil(n(total) / USERS_PAGE_SIZE)) };
}

export async function userDetail(id: string) {
  const [user] = await db
    .select({
      id: schema.users.id,
      name: schema.users.name,
      email: schema.users.email,
      role: schema.users.role,
      plan: schema.users.plan,
      planSource: schema.users.planSource,
      planExpiresAt: schema.users.planExpiresAt,
      customMonthlyLimit: schema.users.customMonthlyLimit,
      suspendedAt: schema.users.suspendedAt,
      suspendedReason: schema.users.suspendedReason,
      lastLoginAt: schema.users.lastLoginAt,
      lastSeenAt: schema.users.lastSeenAt,
      createdAt: schema.users.createdAt,
    })
    .from(schema.users)
    .where(eq(schema.users.id, id));
  if (!user) return null;
  const [subs, pays, usage, campaigns, [accounts], actions] = await Promise.all([
    db.select().from(schema.subscriptions).where(eq(schema.subscriptions.userId, id)),
    db.select().from(schema.payments).where(eq(schema.payments.userId, id)).orderBy(desc(schema.payments.createdAt)),
    db.select().from(schema.userUsage).where(eq(schema.userUsage.userId, id)).orderBy(desc(schema.userUsage.period)).limit(6),
    db
      .select({
        id: schema.campaigns.id,
        name: schema.campaigns.name,
        status: schema.campaigns.status,
        total: schema.campaigns.total,
        sent: schema.campaigns.sent,
        failed: schema.campaigns.failed,
        updatedAt: schema.campaigns.updatedAt,
      })
      .from(schema.campaigns)
      .where(eq(schema.campaigns.userId, id))
      .orderBy(desc(schema.campaigns.updatedAt))
      .limit(15),
    db.select({ c: sql<number>`count(*)` }).from(schema.mailgunAccounts).where(eq(schema.mailgunAccounts.userId, id)),
    db.select().from(schema.adminActions).where(eq(schema.adminActions.targetUserId, id)).orderBy(desc(schema.adminActions.id)).limit(10),
  ]);
  return { user, subs, pays, usage, campaigns, accounts: n(accounts.c), actions };
}

export const CAMPAIGNS_PAGE_SIZE = 30;

// Metadata only: never the HTML body, contacts or Mailgun keys.
export async function listAllCampaigns(status: string | null, page: number) {
  const where = status ? eq(schema.campaigns.status, status as (typeof schema.CAMPAIGN_STATUSES)[number]) : undefined;
  const [{ total }] = await db.select({ total: sql<number>`count(*)` }).from(schema.campaigns).where(where);
  const rows = await db
    .select({
      id: schema.campaigns.id,
      name: schema.campaigns.name,
      subject: schema.campaigns.subject,
      status: schema.campaigns.status,
      total: schema.campaigns.total,
      sent: schema.campaigns.sent,
      failed: schema.campaigns.failed,
      skipped: schema.campaigns.skipped,
      lastError: schema.campaigns.lastError,
      updatedAt: schema.campaigns.updatedAt,
      userId: schema.users.id,
      userEmail: schema.users.email,
    })
    .from(schema.campaigns)
    .innerJoin(schema.users, eq(schema.users.id, schema.campaigns.userId))
    .where(where)
    .orderBy(desc(schema.campaigns.updatedAt))
    .limit(CAMPAIGNS_PAGE_SIZE)
    .offset((page - 1) * CAMPAIGNS_PAGE_SIZE);
  return { rows, pages: Math.max(1, Math.ceil(n(total) / CAMPAIGNS_PAGE_SIZE)) };
}

