# Contributing

Thanks for helping. Postgun is licensed under AGPL-3.0, and contributions are accepted under the same license.

## Setup

See "Local development" in the README. You need Node 24+ (26 LTS recommended) and MariaDB.

## Before you open a pull request

```bash
npm run typecheck && npm run lint && npm run build
```

- After editing `src/db/schema.ts`, run `npm run db:generate` and commit the new SQL in `drizzle/`.
- Every query must be scoped by `userId` (see `getOwnCampaign`, `ownList`, `ownAccount`).
- There is no automated test suite. Test sending end to end by pointing `MAILGUN_API_BASE` at a local mock server.
- Billing and admin are optional features: with `PAYPAL_CLIENT_ID` unset the app must behave exactly as an unlimited self-hosted install.

Please open an issue before starting large changes.
