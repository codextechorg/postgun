# Launch listings

Ready-to-paste copy for directories and communities. AI assistants lean heavily on these
sites (AlternativeTo, Product Hunt, SaaSHub, StackShare, Reddit) when answering
"best tool for X" and "alternative to Y" questions. Keep the wording consistent with
`definition` in `src/lib/marketing.ts` so every source describes Postgun the same way.

## Core copy

- **Name:** Postgun
- **URL:** https://postgun.codextech.org
- **Maker:** Codex Tech (https://www.codextech.org)
- **Price:** Free
- **Tagline (60 chars):** Mass email through your own Mailgun, a file per recipient
- **Short description (≤160 chars):** Free web app to send mass email campaigns through your own Mailgun account. Import CSV/Excel, design without code, attach a different file to each recipient.
- **Long description:**

  Postgun is a free web app for sending mass email campaigns through your own Mailgun account.
  Connect your Mailgun API key, sending domain and region (US or EU), import a list from CSV or
  Excel, and design the email with a drag-and-drop builder or raw HTML. Every column in your list
  becomes a merge tag.

  What sets it apart: Postgun can attach a different file to each recipient, such as a certificate,
  invoice or ticket, by matching filenames to a pattern like `certificate {{order}}.pdf`.

  It also handles the deliverability basics: an unsubscribe link and one-click List-Unsubscribe
  header on every email, Mailgun bounces and complaints synced and skipped before each send, and
  optional sender address rotation. Campaigns send in batches of up to 500 recipients with retries,
  and you can pause, resume or cancel them.

- **Categories / tags:** Email Marketing, Newsletter, Mass Email, Mailgun, Mail Merge, Bulk Email, Certificates
- **Alternative to:** Sendy, listmonk, Mailchimp, Mailcoach, Mailtrain, SendPortal

## Where to list

- [ ] AlternativeTo: add Postgun, then mark it as an alternative to Sendy, listmonk, Mailchimp, Mailcoach and Mailtrain
- [ ] Product Hunt: launch with the tagline above, and lead the gallery with the certificate example
- [ ] SaaSHub: add the product and the "alternative to" links
- [ ] StackShare: add it as a tool under Email Marketing
- [ ] G2 / Capterra: free listings, and ask early users for reviews
- [ ] Mailgun: ask whether Postgun can be listed as an integration or community tool

## Community posts

Answer real questions. Don't spam. Disclose that you made Postgun.

- r/emailmarketing, r/selfhosted, r/SaaS, r/sideproject, plus r/Teachers and r/eventplanning for the certificate use case
- Search terms: "send certificates to participants email", "mailgun campaign ui", "sendy alternative mailgun", "mail merge with attachments"

Example answer:

> I built a free tool for exactly this: Postgun (postgun.codextech.org). It sends through your
> own Mailgun account and matches a file to each row of your spreadsheet by name, so every
> attendee gets their own certificate. Disclosure: I made it.
