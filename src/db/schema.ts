import {
  mysqlTable,
  varchar,
  text,
  longtext,
  int,
  bigint,
  boolean,
  datetime,
  mysqlEnum,
  index,
  uniqueIndex,
  customType,
  decimal,
  primaryKey,
} from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";

// MariaDB stores JSON as LONGTEXT and mysql2 hands it back as a string,
// so (de)serialise explicitly instead of relying on the driver.
const jsonText = <T>(name: string) =>
  customType<{ data: T; driverData: string }>({
    dataType: () => "longtext",
    toDriver: (value) => JSON.stringify(value),
    fromDriver: (value) => (typeof value === "string" ? JSON.parse(value) : value) as T,
  })(name);

const id = () =>
  varchar("id", { length: 36 })
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const createdAt = () =>
  datetime("created_at").notNull().default(sql`CURRENT_TIMESTAMP`);

export const users = mysqlTable("users", {
  id: id(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 100 }).notNull(),
  // Embedded in the session JWT. Bumping it signs the user out everywhere (password change, suspension).
  sessionVersion: int("session_version").notNull().default(0),
  // Set when an admin issues a temporary password; the app asks for a new one before anything else.
  mustChangePassword: boolean("must_change_password").notNull().default(false),
  role: mysqlEnum("role", ["user", "admin"]).notNull().default("user"),
  // Billing (only used when PAYPAL_CLIENT_ID is set; self-hosted installs ignore all of these).
  plan: mysqlEnum("plan", ["free", "pro"]).notNull().default("free"),
  planSource: mysqlEnum("plan_source", ["subscription", "lifetime", "admin"]),
  // Paid-through date after a cancellation, or the end of an admin-granted plan. Null = no expiry.
  planExpiresAt: datetime("plan_expires_at"),
  // Admin override of the monthly email limit.
  customMonthlyLimit: int("custom_monthly_limit"),
  suspendedAt: datetime("suspended_at"),
  suspendedReason: varchar("suspended_reason", { length: 255 }),
  lastLoginAt: datetime("last_login_at"),
  lastSeenAt: datetime("last_seen_at"),
  createdAt: createdAt(),
});

// Sign-in, sign-up and re-auth attempts per key and fixed window. The key is the sha256 of
// e.g. "login:email:a@b.co", so client input never overflows the column. Old rows are pruned.
export const authAttempts = mysqlTable(
  "auth_attempts",
  {
    key: varchar("attempt_key", { length: 64 }).notNull(),
    windowStart: datetime("window_start").notNull(),
    count: int("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.key, t.windowStart] })],
);

// Emails sent per user per calendar month (UTC). A ledger: incremented as mail goes out,
// never recomputed from campaigns, so deleting a campaign can't reset the quota.
export const userUsage = mysqlTable(
  "user_usage",
  {
    userId: varchar("user_id", { length: 36 }).notNull(),
    period: varchar("period", { length: 7 }).notNull(),
    emailsSent: int("emails_sent").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.period] })],
);

export const subscriptions = mysqlTable(
  "subscriptions",
  {
    id: id(),
    userId: varchar("user_id", { length: 36 }).notNull(),
    paypalSubscriptionId: varchar("paypal_subscription_id", { length: 64 }).notNull(),
    status: varchar("status", { length: 32 }).notNull(),
    nextBillingAt: datetime("next_billing_at"),
    createdAt: createdAt(),
    updatedAt: datetime("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`).$onUpdate(() => new Date()),
  },
  (t) => [uniqueIndex("sub_paypal_uq").on(t.paypalSubscriptionId), index("sub_user_idx").on(t.userId)],
);

export const payments = mysqlTable(
  "payments",
  {
    id: id(),
    userId: varchar("user_id", { length: 36 }).notNull(),
    kind: mysqlEnum("kind", ["subscription", "lifetime"]).notNull(),
    paypalSubscriptionId: varchar("paypal_subscription_id", { length: 64 }),
    paypalOrderId: varchar("paypal_order_id", { length: 64 }),
    // PayPal sale id (subscriptions) or capture id (lifetime orders).
    paypalPaymentId: varchar("paypal_payment_id", { length: 64 }).notNull(),
    amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
    currency: varchar("currency", { length: 3 }).notNull(),
    refundedAt: datetime("refunded_at"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("pay_paypal_uq").on(t.paypalPaymentId), index("pay_user_idx").on(t.userId)],
);

export const paypalEvents = mysqlTable("paypal_events", {
  eventId: varchar("event_id", { length: 64 }).primaryKey(),
  type: varchar("type", { length: 64 }).notNull(),
  receivedAt: datetime("received_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const adminActions = mysqlTable(
  "admin_actions",
  {
    id: bigint("id", { mode: "number", unsigned: true }).autoincrement().primaryKey(),
    adminId: varchar("admin_id", { length: 36 }).notNull(),
    targetUserId: varchar("target_user_id", { length: 36 }),
    action: varchar("action", { length: 48 }).notNull(),
    detail: text("detail"),
    createdAt: createdAt(),
  },
  (t) => [index("aa_target_idx").on(t.targetUserId)],
);

export const mailgunAccounts = mysqlTable(
  "mailgun_accounts",
  {
    id: id(),
    userId: varchar("user_id", { length: 36 }).notNull(),
    label: varchar("label", { length: 120 }).notNull(),
    domain: varchar("domain", { length: 255 }).notNull(),
    region: mysqlEnum("region", ["us", "eu"]).notNull(),
    apiKeyEnc: text("api_key_enc").notNull(),
    apiKeyHint: varchar("api_key_hint", { length: 12 }).notNull(),
    defaultFromName: varchar("default_from_name", { length: 120 }).notNull(),
    defaultFromLocal: varchar("default_from_local", { length: 64 }).notNull(),
    verifiedAt: datetime("verified_at"),
    createdAt: createdAt(),
  },
  (t) => [index("mg_user_idx").on(t.userId)],
);

export type Column = { key: string; label: string };

export const lists = mysqlTable(
  "lists",
  {
    id: id(),
    userId: varchar("user_id", { length: 36 }).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    columns: jsonText<Column[]>("columns").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("list_user_idx").on(t.userId)],
);

export const contacts = mysqlTable(
  "contacts",
  {
    id: bigint("id", { mode: "number", unsigned: true }).autoincrement().primaryKey(),
    listId: varchar("list_id", { length: 36 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    data: jsonText<Record<string, string>>("data").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("contact_list_email_uq").on(t.listId, t.email)],
);

export const suppressions = mysqlTable(
  "suppressions",
  {
    id: bigint("id", { mode: "number", unsigned: true }).autoincrement().primaryKey(),
    userId: varchar("user_id", { length: 36 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    reason: mysqlEnum("reason", ["unsubscribe", "bounce", "complaint", "manual"]).notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("supp_user_email_uq").on(t.userId, t.email)],
);

export const CAMPAIGN_STATUSES = [
  "draft",
  "queued",
  "sending",
  "paused",
  "completed",
  "canceled",
  "failed",
] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export const campaigns = mysqlTable(
  "campaigns",
  {
    id: id(),
    userId: varchar("user_id", { length: 36 }).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    accountId: varchar("account_id", { length: 36 }),
    listId: varchar("list_id", { length: 36 }),
    fromName: varchar("from_name", { length: 120 }).notNull().default(""),
    fromLocal: varchar("from_local", { length: 64 }).notNull().default(""),
    // When on, every 100 recipients get a freshly generated address (random local part @domain).
    // The sender name never changes.
    rotateFromLocal: boolean("rotate_from_local").notNull().default(false),
    replyTo: varchar("reply_to", { length: 255 }).notNull().default(""),
    subject: varchar("subject", { length: 500 }).notNull().default(""),
    editorMode: mysqlEnum("editor_mode", ["design", "html"]).notNull().default("design"),
    html: longtext("html").notNull().default(""),
    design: jsonText<object | null>("design"),
    // Per-recipient attachments, e.g. "certificate {{order}}.jpg" renamed to "{{name}}.jpg"
    recipientFilePattern: varchar("recipient_file_pattern", { length: 255 }).notNull().default(""),
    recipientFileRename: varchar("recipient_file_rename", { length: 255 }).notNull().default(""),
    status: mysqlEnum("status", CAMPAIGN_STATUSES).notNull().default("draft"),
    total: int("total").notNull().default(0),
    sent: int("sent").notNull().default(0),
    failed: int("failed").notNull().default(0),
    skipped: int("skipped").notNull().default(0),
    lastError: text("last_error"),
    lockedBy: varchar("locked_by", { length: 64 }),
    lockedAt: datetime("locked_at"),
    startedAt: datetime("started_at"),
    finishedAt: datetime("finished_at"),
    createdAt: createdAt(),
    updatedAt: datetime("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`).$onUpdate(() => new Date()),
  },
  (t) => [index("camp_user_idx").on(t.userId), index("camp_status_idx").on(t.status)],
);

export const campaignFiles = mysqlTable(
  "campaign_files",
  {
    id: id(),
    campaignId: varchar("campaign_id", { length: 36 }).notNull(),
    kind: mysqlEnum("kind", ["shared", "bundle"]).notNull(),
    filename: varchar("filename", { length: 255 }).notNull(),
    size: int("size").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("cf_campaign_kind_name_uq").on(t.campaignId, t.kind, t.filename)],
);

export const RECIPIENT_STATUSES = ["pending", "sent", "failed", "skipped"] as const;

export const campaignRecipients = mysqlTable(
  "campaign_recipients",
  {
    id: bigint("id", { mode: "number", unsigned: true }).autoincrement().primaryKey(),
    campaignId: varchar("campaign_id", { length: 36 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    data: jsonText<Record<string, string>>("data").notNull(),
    status: mysqlEnum("status", RECIPIENT_STATUSES).notNull().default("pending"),
    attempts: int("attempts").notNull().default(0),
    messageId: varchar("message_id", { length: 255 }),
    error: text("error"),
    sentAt: datetime("sent_at"),
  },
  (t) => [
    uniqueIndex("cr_campaign_email_uq").on(t.campaignId, t.email),
    index("cr_campaign_status_idx").on(t.campaignId, t.status),
  ],
);

export type User = typeof users.$inferSelect;
export type MailgunAccount = typeof mailgunAccounts.$inferSelect;
export type List = typeof lists.$inferSelect;
export type Campaign = typeof campaigns.$inferSelect;
export type CampaignFile = typeof campaignFiles.$inferSelect;
export type CampaignRecipient = typeof campaignRecipients.$inferSelect;
export type Payment = typeof payments.$inferSelect;
