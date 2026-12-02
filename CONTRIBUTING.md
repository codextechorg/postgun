# Contributing

Thanks for helping. Postgun is licensed under the Functional Source License (FSL-1.1-ALv2). Every contribution also requires agreeing to the Contributor License Agreement below.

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

## Contributor License Agreement (CLA)

Postgun is owned by Kerolos Gad (the "Maintainer"). To keep the option of offering Postgun under other licenses, including commercial ones, the Maintainer needs rights to every contribution beyond what the project license alone grants. You keep the copyright to your work.

### How to agree

Add this line to your first pull request description, or post it as a comment on the pull request:

> I have read the Contributor License Agreement in CONTRIBUTING.md and I agree to it.

Pull requests without it can't be merged. Agreeing once covers all your future contributions.

### Agreement

By agreeing, you ("You") accept these terms for every Contribution You submit to the Postgun project (the "Project"), now or in the future.

1. **Definitions.** A "Contribution" is any original work of authorship, including code, documentation and assets, together with any changes to it, that You intentionally submit to the Project, for example through a pull request, a patch or an issue.

2. **Copyright license.** You grant the Maintainer, and anyone who receives software from the Maintainer, a perpetual, worldwide, non-exclusive, royalty-free, irrevocable license to:
   - reproduce, modify, prepare derivative works of, publicly display, publicly perform and distribute Your Contributions and derivative works of them;
   - sublicense all of these rights under any license terms, including proprietary or commercial licenses and licenses other than FSL-1.1-ALv2 or the Apache License 2.0.

3. **Patent license.** You grant the Maintainer, and anyone who receives software from the Maintainer, a perpetual, worldwide, non-exclusive, royalty-free, irrevocable license under any patent claims You can license to make, use, sell, offer for sale, import and otherwise transfer Your Contributions. The license covers only claims that Your Contribution infringes, alone or combined with the Project. If anyone sues claiming that the Project or a Contribution infringes a patent, every patent license granted to them under this Agreement ends on the date the suit is filed.

4. **Your rights.** You keep all right, title and interest in Your Contributions. You may use them for any other purpose.

5. **Your representations.**
   - Each Contribution is Your original work, and You have the right to grant these licenses.
   - If Your employer or anyone else has rights to Your work, You have their permission to contribute, or they have waived those rights.
   - If any part of a Contribution is not Your original work, You will say so in the pull request and give its source and license.

6. **No obligation and no warranty.** The Maintainer doesn't have to use Your Contribution. Unless required by law, You provide Contributions "as is", without warranties or conditions of any kind.

7. **Transfer.** The Maintainer may transfer this Agreement and the rights under it to any successor in ownership of the Project.

8. **Notification.** You will tell the Maintainer if any statement in section 5 stops being true.
