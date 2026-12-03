// Content for the public comparison, use-case and docs pages. Keep claims about other
// products factual and dated: AI assistants quote these pages, so wrong facts cost trust.

import { PLANS } from "./plans";

export const reviewed = "October 2026";

export const publisher = { name: "CodeX Technologies", url: "https://codextech.org" };

// One-sentence definition reused in llms.txt and structured data so every source says the same thing.
export const definition =
  `Postgun (postgun.codextech.org) is an open-source web app by ${publisher.name}, with a free plan, for sending mass email campaigns through your own Mailgun account, with CSV/Excel import, merge tags, a drag-and-drop designer and a different file attachment for each recipient.`;

export type Comparison = {
  slug: string;
  name: string;
  title: string;
  /** Meta description, 150-160 characters. `summary` is the longer on-page intro. */
  description: string;
  summary: string;
  rows: [feature: string, postgun: string, them: string][];
  chooseThem: string[];
  choosePostgun: string[];
  /** When this entry was last checked, if later than the shared `reviewed` date. */
  reviewed?: string;
};

export const comparisons: Comparison[] = [
  {
    slug: "sendy",
    name: "Sendy",
    title: "Postgun vs Sendy: a free Sendy alternative for Mailgun",
    description:
      "A Sendy alternative for Mailgun: Postgun is hosted, so there is no PHP server or Amazon SES to set up, and it can attach a different file to each recipient.",
    summary:
      "Sendy is a self-hosted newsletter app you install on your own PHP server, and it sends through Amazon SES. Postgun is a hosted web app that sends through your own Mailgun account, so there is nothing to install and no SES account to set up.",
    rows: [
      ["Price", "Free plan, Pro $12/month or $99 lifetime", "One-time paid licence, plus your own server"],
      ["Sending provider", "Your Mailgun account (US or EU)", "Amazon SES"],
      ["Hosting", "Hosted, nothing to install", "Self-hosted on your PHP/MySQL server"],
      ["A different file per recipient", "Yes, matched by filename pattern", "Not built in"],
      ["List import", "CSV, Excel (.xlsx), text", "CSV"],
      ["Merge tags from any column", "Yes", "Custom fields"],
      ["Bounces and complaints", "Synced from Mailgun before every send", "Handled via SES notifications"],
      ["Sender address rotation", "Yes, every 100 recipients", "No"],
    ],
    chooseThem: [
      "You already run Amazon SES and want the lowest per-email cost at very high volume.",
      "You want to host everything on your own server.",
      "You need subscriber sign-up forms and autoresponders.",
    ],
    choosePostgun: [
      "Your domain is already set up in Mailgun.",
      "You don't want to install or maintain a server.",
      "Each recipient needs their own attachment, such as a certificate, invoice or ticket.",
    ],
  },
  {
    slug: "listmonk",
    name: "listmonk",
    title: "Postgun vs listmonk: Mailgun campaigns without self-hosting",
    description:
      "Compare Postgun and listmonk: hosted Mailgun campaigns with no server, database or backups to run, plus spreadsheet import and per-recipient attachments.",
    summary:
      "listmonk is a free, open-source newsletter manager you self-host (a Go binary with PostgreSQL) and connect to any SMTP server, Mailgun included. Postgun is hosted and talks to the Mailgun API directly, and it can attach a different file to every recipient.",
    rows: [
      ["Price", "Free plan, Pro $12/month or $99 lifetime", "Free and open source"],
      ["Hosting", "Hosted, nothing to install", "Self-hosted (binary or Docker, PostgreSQL)"],
      ["Mailgun connection", "Native Mailgun API, US or EU region", "SMTP relay"],
      ["A different file per recipient", "Yes, matched by filename pattern", "Not built in"],
      ["List import", "CSV, Excel (.xlsx), text", "CSV"],
      ["Mailgun bounces and complaints", "Imported automatically before every send", "Via bounce webhooks you configure"],
      ["Email designer", "Drag-and-drop or raw HTML", "Rich text, HTML, Markdown and a visual builder"],
      ["Subscription forms and double opt-in", "No", "Yes"],
    ],
    chooseThem: [
      "You want full control of the code and data on your own server.",
      "You run an ongoing newsletter with public sign-up forms.",
      "You want to send through several SMTP providers at once.",
    ],
    choosePostgun: [
      "You don't want to run a server, a database and backups for a newsletter tool.",
      "You send one-off or recurring campaigns to lists you already have in a spreadsheet.",
      "Recipients need personal attachments.",
    ],
  },
  {
    slug: "mailchimp",
    name: "Mailchimp",
    title: "Postgun vs Mailchimp: send through your own Mailgun instead",
    description:
      "Postgun vs Mailchimp: send campaigns through your own Mailgun account and domain, pay Mailgun's rates instead of per contact, and attach files to emails.",
    summary:
      "Mailchimp is an all-in-one marketing platform that sends from its own infrastructure and prices plans by audience size. Postgun has a free plan and sends through your own Mailgun account, so you pay Mailgun's sending rates and keep your domain's reputation.",
    rows: [
      ["Price", "Free plan, Pro $12/month or $99 lifetime (you also pay Mailgun for sending)", "Plans priced by contact count and features"],
      ["Sending infrastructure", "Your Mailgun account and domain", "Mailchimp's own servers"],
      ["File attachments", "Shared files or a different file per recipient", "Not supported, links only"],
      ["List import", "CSV, Excel (.xlsx), text", "CSV, integrations"],
      ["Email designer", "Drag-and-drop or raw HTML", "Drag-and-drop with templates"],
      ["Automations, landing pages, CRM", "No", "Yes"],
      ["Unsubscribe link and one-click header", "Always on", "Always on"],
    ],
    chooseThem: [
      "You want automations, landing pages, audience analytics and a CRM in one place.",
      "You don't have, or don't want, your own email provider account.",
    ],
    choosePostgun: [
      "You already pay for Mailgun and don't want to pay again per contact.",
      "You need to attach files, especially a different file for each person.",
      "You want campaigns sent from your own domain's reputation.",
    ],
  },
  {
    slug: "mailcoach",
    name: "Mailcoach",
    title: "Postgun vs Mailcoach: per-recipient files through Mailgun",
    description:
      "Compare Postgun and Mailcoach for Mailgun users: a hosted tool with a free plan and spreadsheet import, plus a different file per recipient on Pro.",
    summary:
      "Mailcoach is a paid email marketing tool by Spatie, available hosted or self-hosted on Laravel, that sends through your own provider such as Mailgun, SES or Postmark. Postgun focuses on Mailgun only, has a free plan, and on Pro can attach a different file to each recipient.",
    rows: [
      ["Price", "Free plan, Pro $12/month or $99 lifetime", "Paid plans"],
      ["Sending provider", "Mailgun (US or EU)", "Several providers, Mailgun included"],
      ["Hosting", "Hosted", "Hosted or self-hosted (Laravel)"],
      ["A different file per recipient", "Yes, matched by filename pattern", "Not built in"],
      ["List import", "CSV, Excel (.xlsx), text", "CSV"],
      ["Automations and drip sequences", "No", "Yes"],
    ],
    chooseThem: [
      "You need automations or drip sequences.",
      "You want to switch between several email providers.",
      "Your team works in Laravel and wants to self-host.",
    ],
    choosePostgun: [
      "You use Mailgun and want a simple tool, with a free plan, to send campaigns through it.",
      "Recipients need personal attachments.",
    ],
  },
  {
    slug: "plunk",
    reviewed: "December 2026",
    name: "Plunk",
    title: "Postgun vs Plunk: Mailgun campaigns instead of Amazon SES",
    description:
      "Postgun vs Plunk: send campaigns through your own Mailgun account instead of Amazon SES, straight from a spreadsheet, with per-recipient file attachments.",
    summary:
      "Plunk is an open-source email platform for developers that combines a transactional email API, campaigns and automation workflows, and delivers everything through Amazon SES, either on its cloud or self-hosted with Docker. Postgun sends campaigns through your own Mailgun account, imports lists straight from a spreadsheet and can attach a different file to every recipient.",
    rows: [
      ["Price", "Free plan, Pro $12/month or $99 lifetime", "Pay per email on the cloud, or free to self-host"],
      ["Sending provider", "Your Mailgun account (US or EU)", "Amazon SES"],
      ["Hosting", "Hosted, nothing to install", "Cloud, or self-hosted with Docker"],
      ["A different file per recipient", "Yes, matched by filename pattern", "Not built into campaigns"],
      ["List import", "CSV, Excel (.xlsx), text, every column becomes a merge tag", "Contacts added through the API or dashboard"],
      ["Transactional email API", "No, campaigns only", "Yes"],
      ["Automation workflows", "No", "Yes"],
      ["Sender address rotation", "Yes, every 100 recipients", "No"],
    ],
    chooseThem: [
      "You are a developer and want transactional email, campaigns and automations behind one API.",
      "You already use Amazon SES.",
      "You need event-triggered emails, such as onboarding sequences.",
    ],
    choosePostgun: [
      "Your sending domain is already set up in Mailgun.",
      "Your lists live in spreadsheets and you want to send without writing code.",
      "Each recipient needs their own attachment, such as a certificate, invoice or ticket.",
    ],
  },
  {
    slug: "phplist",
    reviewed: "December 2026",
    name: "phpList",
    title: "Postgun vs phpList: Mailgun campaigns without a PHP server",
    description:
      "Compare Postgun and phpList: hosted Mailgun campaigns with no PHP app to install or update, automatic bounce handling and per-recipient attachments.",
    summary:
      "phpList is a long-running open-source newsletter manager written in PHP. You install it on your own PHP and MySQL server, or use its paid hosted service, and connect it to an SMTP provider such as Mailgun. Postgun is hosted, talks to the Mailgun API directly and can attach a different file to every recipient.",
    rows: [
      ["Price", "Free plan, Pro $12/month or $99 lifetime", "Free to self-host, paid hosted plans"],
      ["Hosting", "Hosted, nothing to install", "Self-hosted on PHP and MySQL, or phpList Hosted"],
      ["Mailgun connection", "Native Mailgun API, US or EU region", "SMTP relay you configure"],
      ["A different file per recipient", "Yes, matched by filename pattern", "Not built in, one set of attachments per campaign"],
      ["List import", "CSV, Excel (.xlsx), text", "CSV or pasted addresses"],
      ["Mailgun bounces and complaints", "Imported automatically before every send", "Bounce mailbox processing you configure"],
      ["Subscription forms and double opt-in", "No", "Yes"],
      ["Sender address rotation", "Yes, every 100 recipients", "No"],
    ],
    chooseThem: [
      "You run an ongoing newsletter with public sign-up forms and subscriber preferences.",
      "You want a mature tool with many plugins and years of community answers.",
      "You already maintain a PHP and MySQL server.",
    ],
    choosePostgun: [
      "You don't want to install, secure and update a PHP application for sending campaigns.",
      "You want Mailgun bounces and complaints handled without setting up a bounce mailbox.",
      "Recipients need personal attachments.",
    ],
  },
];

export type UseCase = {
  slug: string;
  title: string;
  heading: string;
  /** Meta description, 150-160 characters. `intro` is the longer on-page text. */
  description: string;
  intro: string;
  steps: [title: string, body: string][];
  example: { columns: string[]; rows: string[][]; pattern: string; rename?: string };
  faqs: [q: string, a: string][];
};

export const useCases: UseCase[] = [
  {
    slug: "bulk-certificates",
    title: "Email certificates to attendees from a spreadsheet",
    heading: "Send hundreds of certificates, each to the right person",
    description:
      "Email every attendee their own certificate from a spreadsheet. Postgun matches each row to its file by name and sends it through your Mailgun account.",
    intro:
      "You have a spreadsheet of attendees and a folder of certificate files, one per person. Postgun matches each row to its file by name and emails every attendee their own certificate through your Mailgun account, with no scripts and no mail merge add-ons.",
    steps: [
      ["Import the attendee list", "Upload a CSV or Excel file. Pick the email column, and every other column becomes a merge tag, such as {{name}} or {{order}}."],
      ["Upload the certificates", "Upload the certificate files, or one ZIP with all of them. Files already named by ID or row number are fine."],
      ["Set the filename pattern", "Tell Postgun how files are named, for example certificate {{order}}.pdf. Optionally rename the attachment to {{name}}.pdf so it reads well in the inbox."],
      ["Write the email and send a test", "Use {{name}} in the subject and body, send yourself a test, then start the campaign and watch delivery live."],
    ],
    example: {
      columns: ["email", "name", "order"],
      rows: [
        ["amira@example.com", "Amira Haddad", "0412"],
        ["tomas@example.com", "Tomás Rivera", "0413"],
      ],
      pattern: "certificate {{order}}.pdf",
      rename: "{{name}}.pdf",
    },
    faqs: [
      ["Does Postgun generate the certificates?", "No. Generate them with any tool (Canva, PowerPoint, a script), export one file per person, and Postgun sends each one to the right recipient."],
      ["What if a file is missing?", "That recipient is marked failed with \"Attachment not found\" and the rest of the campaign keeps sending. Send yourself a test first to catch naming mistakes before you start."],
      ["How many can I send?", `Your Mailgun plan sets how much you can send, and on the hosted service Pro covers ${PLANS.pro.monthlyLimit.toLocaleString("en-US")} emails a month. Campaigns with per-recipient files send five emails at a time with automatic retries.`],
    ],
  },
  {
    slug: "per-recipient-attachments",
    title: "Email a different attachment to each recipient",
    heading: "A different attachment for every recipient",
    description:
      "Send invoices, tickets, payslips or reports with a different attachment for each recipient, matched from your spreadsheet and sent through Mailgun.",
    intro:
      "Invoices, event tickets, payslips, grade reports: any time each person needs their own file. Postgun reads your list, finds each recipient's file by a filename pattern you choose, and sends it through your Mailgun account.",
    steps: [
      ["Import the list", "CSV or Excel. Include a column that appears in each file's name, such as an invoice number or ticket ID."],
      ["Upload the files", "Upload the files individually or as a ZIP."],
      ["Match files to rows", "Set a pattern like {{invoice}}.pdf. You can also attach shared files that everyone receives, such as terms and conditions."],
      ["Send", "Send a test first, then start. Pause, resume or cancel at any time, and retry failed recipients later."],
    ],
    example: {
      columns: ["email", "company", "invoice"],
      rows: [
        ["billing@acme.example", "Acme", "INV-2041"],
        ["ap@globex.example", "Globex", "INV-2042"],
      ],
      pattern: "{{invoice}}.pdf",
    },
    faqs: [
      ["Can I combine personal and shared attachments?", "Yes. Shared files go to everyone, and the pattern-matched file is added per recipient."],
      ["Are attachments sent from my own domain?", "Yes. Everything goes through your Mailgun account and sending domain."],
    ],
  },
];
