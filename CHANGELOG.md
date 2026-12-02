# Changelog

All notable changes to Postgun are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

<!-- The /changelog page renders this file. Keep to ## versions, ### groups, "- " bullets, **bold**, `code` and [links](url). -->

## [1.0.0] - 2026-12-03

The first stable release of Postgun. It is a multi-user web app for designing and sending mass email campaigns through your own Mailgun account.

### Added

- **Campaigns:** design emails in a drag-and-drop builder or raw HTML with live preview. Send a test, then start, pause, resume, cancel or retry the failed recipients while progress updates live.
- **Lists:** import CSV, Excel (.xlsx) or text files. Every column becomes a merge tag such as `{{name}}`.
- **Mailgun connections:** connect your own API key, sending domain and US or EU region. API keys are encrypted at rest with AES-256-GCM.
- **Background worker:** sends up to 500 recipients per Mailgun request using recipient variables, with retries and backoff. It runs as a separate process with a container healthcheck.
- **Per-recipient attachments:** attach a different file to each recipient, matched by a filename pattern such as `certificate {{order}}.pdf`, and optionally renamed. Shared attachments go to everyone.
- **Sender address rotation:** optionally switch to a newly generated sender address on your domain every 100 recipients to keep spam rates down on large sends.
- **Deliverability:** every email gets an unsubscribe link and an RFC 8058 one-click `List-Unsubscribe` header. Mailgun bounces, complaints and unsubscribes are synced and skipped before every send.
- **Plans and billing (optional):** a Free plan (2,000 emails a month) and Pro (50,000 a month, per-recipient attachments and sender rotation), paid monthly through PayPal Subscriptions or as a lifetime deal. Billing is off unless `PAYPAL_CLIENT_ID` is set, so self-hosted installs are unlimited.
- **Monthly quota:** quota is reserved before each chunk and refunded for failed recipients, so parallel campaigns can't overshoot it.
- **Admin panel:** a database role granted with `npm run admin:grant`. Admins can view users and campaign metadata, suspend accounts, change plans and issue a temporary password that must be changed at the next sign-in. Every admin action is audited.
- **Account page:** change your password, and sign out of every device.
- **Public site:** landing page, pricing aimed at certificate senders, a Mailgun setup guide, use-case and comparison pages, `llms.txt`, sitemap, Open Graph images, and terms, privacy and refund pages.
- **Changelog:** release notes on the site at `/changelog`, rendered from this file.

### Changed

- **Airmail design:** a new visual identity with light and dark themes, the Archivo typeface and the airmail stripe motif.
- **Motion:** page transitions, animated stats and progress bars, a sliding nav indicator, loading skeletons and an in-app confirm dialog. All of it is disabled under `prefers-reduced-motion`.
- **Open source:** Postgun is licensed under AGPL-3.0, and contributions are covered by a contributor license agreement.
- **Platform:** upgraded to Next.js 16 and Node 26 LTS, with every `npm audit` finding fixed.
- **Deployment:** Coolify runs the app and worker from one Docker image and connects to an external MariaDB through `DATABASE_URL`.

### Security

- Sign-in, sign-up and re-authentication are throttled per IP and per email. Known devices get their own higher limit, so strangers can't lock an owner out.
- Sessions can be revoked. Changing your password, "sign out everywhere" and admin suspension all end existing sessions.
- Passwords need at least 10 characters and must be confirmed at sign-up.
- PayPal webhooks are signature-verified and deduplicated, and the plan is validated on every subscription event.

### Fixed

- Campaigns no longer fail when the Mailgun suppression sync is refused with a 401 or 403.
- A bare host in `APP_URL` now gets `https://` added, instead of failing with "Invalid URL".
- Line breaks are stripped from sender names so they can't break the `From` header.
- Pro features are checked again when a campaign is resumed or retried.
- The pricing page renders per request, so the build no longer queries the database.

[1.0.0]: https://github.com/codextechorg/postgun/releases/tag/v1.0.0
