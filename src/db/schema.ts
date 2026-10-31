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
  createdAt: createdAt(),
});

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
    // When on, the sender address changes every 100 recipients: a random pick from fromLocal + fromLocals,
    // or a freshly generated local part when fromLocals is empty. The sender name never changes.
    rotateFromLocal: boolean("rotate_from_local").notNull().default(false),
    fromLocals: jsonText<string[] | null>("from_locals"),    replyTo: varchar("reply_to", { length: 255 }).notNull().default(""),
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
