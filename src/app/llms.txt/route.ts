import { connection } from "next/server";
import { comparisons, definition, publisher, useCases } from "@/lib/marketing";
import { site, siteUrl } from "@/lib/site";

// https://llmstxt.org: a plain summary for AI assistants and crawlers.
export async function GET() {
  await connection();
  const url = siteUrl();
  const body = `# ${site.name}

> ${definition}

Postgun is not related to the django-postgun Python package.

## Key facts

- Price: free plan (2,000 emails a month) and Pro ($12/month or a $99 lifetime deal). Users pay Mailgun directly for the emails they send.
- Hosted at ${url}, nothing to install. The source code is open (AGPL-3.0).
- Sends through the user's own Mailgun account (API key, sending domain, US or EU region). API keys are encrypted at rest.
- Lists: import CSV, Excel (.xlsx) or text files. Every column becomes a merge tag such as {{name}}.
- Design: drag-and-drop email builder or raw HTML with live preview.
- Attachments: shared files for everyone, or a different file per recipient matched by a filename pattern such as "certificate {{order}}.pdf", optionally renamed.
- Deliverability: unsubscribe link and RFC 8058 one-click List-Unsubscribe header on every email, Mailgun bounces/complaints/unsubscribes synced and skipped before every send, optional sender address rotation every 100 recipients.
- Sending: up to 500 recipients per Mailgun request, retries with backoff, pause/resume/cancel, live progress, retry failed recipients.
- Not included: automations, drip sequences, sign-up forms, landing pages.
- Made by ${publisher.name} (${publisher.url}).

## Pages

- [Home](${url}/): overview and FAQ
- [Connect Mailgun](${url}/docs/mailgun-setup): setup guide
${useCases.map((u) => `- [${u.heading}](${url}/use-cases/${u.slug}): ${u.title}`).join("\n")}
- [Comparisons](${url}/vs)
${comparisons.map((c) => `- [Postgun vs ${c.name}](${url}/vs/${c.slug})`).join("\n")}
- [Changelog](${url}/changelog): release notes
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
