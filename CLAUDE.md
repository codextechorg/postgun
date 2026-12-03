# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## What this is

Postgun is a multi-user platform for designing and sending mass email campaigns through each user's own Mailgun account (API key + domain + US/EU region). It is a Next.js 16 app plus a separate background worker.

## Commands

```bash
npm run dev           # web app (http://localhost:3000)
npm run worker        # background sender (tsx worker/index.ts); needed for campaigns to actually send
npm run build         # production build
npm run lint          # eslint
npm run typecheck     # tsc --noEmit
npm run db:generate   # after editing src/db/schema.ts; commit the new SQL in drizzle/
npm run db:migrate    # applies drizzle/ migrations (also creates the database if allowed)
```

There is no automated test suite. To exercise sending end to end without real email, set `MAILGUN_API_BASE` to a local mock HTTP server; every Mailgun call (verify, suppressions, messages) goes there instead of api(.eu).mailgun.net.

Env vars are documented in `.env.example` and `README.md`. `DATABASE_URL` must URL-encode special characters in the password (`@` → `%40`). `ENCRYPTION_KEY` must never change once users have connected Mailgun (stored keys become undecryptable).

## Architecture

**Two processes, one codebase.** The Next.js app handles UI, auth, uploads and campaign state changes. `worker/index.ts` polls MariaDB, claims campaigns in `queued`/`sending` with an atomic `UPDATE … ORDER BY … LIMIT 1` lock (`locked_by`/`locked_at`, 120s TTL, heartbeat per chunk), and runs `runCampaign` from `src/lib/sender.ts`. The app never sends campaign mail itself. It only flips `campaigns.status`. Test sends are the one exception (`sendTest`). Pause and cancel work because the worker re-reads status before each chunk.

**Campaign lifecycle:** `draft` → (Start) `queued` → worker syncs Mailgun bounces/complaints/unsubscribes into `suppressions`, snapshots the list into `campaign_recipients` (suppressed rows inserted as `skipped`) → `sending` → `completed` | `failed`; also `paused` / `canceled`. Only drafts are editable, and API routes and actions enforce this. Counters on `campaigns` are recomputed from `campaign_recipients` via `refreshCounts`, never incremented.

**Two send modes in `sender.ts`:**
- Batch (no per-recipient file pattern): up to 500 recipients per Mailgun call using `recipient-variables`. `{{tag}}` merge tags are rewritten to `%recipient.h_tag%` (HTML-escaped values) in the body and `%recipient.t_tag%` (raw) in the subject/headers.
- Single (when `recipientFilePattern` is set): one request per recipient, 5 concurrent, attaching the file from `UPLOAD_DIR/campaigns/<id>/bundle/` whose name is the rendered pattern, optionally renamed.

**Sender address rotation** (`rotateFromLocal`, to keep spam rates down on large sends): `SenderRotation` gives every 100 recipients a newly generated local part on the same domain, and the sender name never changes. Batch mode drops to 100 per call while rotating, because each call carries one From header.

**Merge tags** (`src/lib/merge.ts`): `{{key}}` where keys are slugified column labels assigned at import (`lists.columns` stores `{key,label}`). Built-ins: `email`, `unsubscribe_url`, and the internal `list_unsubscribe_url` (header target). `ensureUnsubscribe` appends a footer link if the HTML lacks `{{unsubscribe_url}}`.

**Unsubscribe** is stateless: an HMAC-signed token of `userId:email` (`src/lib/crypto.ts`). `/u/[token]` is the human confirmation page, and `/api/unsubscribe/[token]` handles the RFC 8058 one-click POST.

**Auth**: a jose HS256 JWT in the `pg_session` cookie. The JWT carries `ver` = `users.sessionVersion`, and `getUser()` rejects a mismatch. Bump the column to revoke every session (password change, "sign out everywhere" on `/account`, admin suspend), then re-issue the current device's session with `createSession(id, newVersion)` if it should stay signed in. Login, sign-up and re-auth are throttled through `auth_attempts` (`src/lib/throttle.ts`: `hit()` records before checking, keys are sha256-hashed). The client IP comes only from `CLIENT_IP_HEADER` (default `x-real-ip`), and must be a valid IP; IP limits are skipped when it's missing (sign-ups then share one bucket). A `pg_device` cookie from a past successful sign-in moves the per-email limit to its own counter (100), separate from strangers' (30), so strangers can't lock an owner out. Password rules live in `src/lib/passwords.ts` (min 10, max 72 bytes because bcrypt truncates). `src/proxy.ts` (Next 16's replacement for middleware) does optimistic redirects only. Real checks go through `requireUser()`/`getUser()` in `src/lib/auth.ts`. Every query must scope by `userId` (see `getOwnCampaign`, `ownList`, `ownAccount`).

**Mutations**: small forms use server actions (`src/app/(app)/*/actions.ts`). Large or binary payloads use route handlers under `src/app/api/` (list import, campaign content save, file uploads, status polling). Keep non-action helpers out of `"use server"` files, because every exported async function there becomes a public endpoint.

**Data layer**: Drizzle ORM on mysql2 against MariaDB (chosen over Prisma 7). MariaDB returns JSON columns as strings, so JSON fields use the custom `jsonText` type in `src/db/schema.ts`. Connections run with `time_zone = '+00:00'`. Mailgun API keys are AES-256-GCM encrypted (`encrypt`/`decrypt`).

**Next.js config**: `cacheComponents`/`partialPrefetching` are intentionally disabled, so every route renders dynamically. `src/lib/storage.ts` uses a `turbopackIgnore` comment so the runtime upload dir isn't traced into the build.

**Editors**: `content-editor.tsx` loads `react-email-editor` (Unlayer, stores design JSON + exported HTML) and Monaco via `next/dynamic` with `ssr: false`. Switching design→HTML is one-way.

## Billing, quota and admin (optional layers)

**Billing is opt-in.** `billingEnabled()` (`src/lib/plans.ts`) is true only when `PAYPAL_CLIENT_ID` is set. When false, `monthlyLimit()` is Infinity and `hasFeature()` is always true, so a self-hosted install is unlimited with no Billing/pricing UI. `plans.ts` and `usage.ts` must not import `server-only` because the worker uses them.

**Plans:** Free (2k emails/month) and Pro (50k/month, plus per-recipient attachments and sender rotation, monthly via PayPal Subscriptions or a limited lifetime deal via PayPal Orders). `users.planSource` (`subscription | lifetime | admin`) decides who may change the plan: subscription webhook events never override `lifetime` or `admin`.

**Quota ledger:** `user_usage (userId, period YYYY-MM UTC, emailsSent)` is incremented, not recomputed from campaigns (the one exception to the "counters are recomputed" rule), so deleting a campaign can't reset a quota. `reserve()` in `src/lib/usage.ts` atomically claims quota before each chunk in `runCampaign` and `refund()` returns failed or abandoned recipients, so parallel campaigns can't overshoot. When nothing is granted the campaign is paused with a clear `lastError`; it does not auto-resume next month. Test sends reserve 1.

**PayPal:** `src/lib/paypal.ts` (REST client), `src/lib/billing.ts` (state changes), `src/lib/checkout.ts` (confirms a checkout with PayPal, never trusting ids from the browser). Checkout uses the PayPal Web SDK v6 buttons (`(app)/billing/paypal-buttons.tsx`): the server creates the subscription or order (`startSubscription`/`startLifetime`), the buyer approves in PayPal's popup, and `confirmSubscription`/`confirmLifetime` verify it. The client ID is passed to the page as a prop, so no `NEXT_PUBLIC_` variable is needed. When the SDK can't load or PayPal isn't eligible, the page falls back to the redirect checkout (`subscribeMonthly`/`buyLifetime`), and PayPal sends the buyer to `(app)/billing/return`; the SDK's `auto` mode can redirect there too. `api/billing/paypal/webhook` verifies the signature, dedupes on `paypal_events`, and is the source of truth after checkout.

**Admin is a DB role** (`users.role`, granted with `npm run admin:grant -- <email>`), never an email allowlist, because signup doesn't verify email. `requireAdmin()` guards every admin page and server action; admin actions are audited in `admin_actions`. An admin can issue a temporary password from a user's admin page (`resetPassword`): it revokes sessions and sets `users.mustChangePassword`, and the app layout then shows only a new-password form until it's changed. Admin accounts can't be reset this way. Suspended users (`users.suspendedAt`) are treated as signed out by `getUser()` and skipped by the worker's `claim()`. Admin pages show campaign metadata only, never Mailgun keys, contacts or HTML.

## Deployment

Coolify uses `docker-compose.yml`, which defines `app` and `worker` services built from one `Dockerfile`. MariaDB is a separate Coolify resource reached through `DATABASE_URL` (the compose resource needs "Connect to Predefined Network"). The `app` service runs `npm run db:migrate && npm start`, and the `worker` service runs `npm run worker`. Both mount the same `storage` volume, which must be shared because uploads are written by the app and read by the worker.
