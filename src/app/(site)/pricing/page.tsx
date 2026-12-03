import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink, Card } from "@/components/ui";
import { lifetimeDealAvailable, lifetimeSold } from "@/lib/billing";
import { PLANS, billingEnabled, lifetimeDealLimit } from "@/lib/plans";
import { pageOpenGraph, site, siteUrl } from "@/lib/site";

const title = "Pricing for sending certificates by email";
const description = `Email each attendee their own certificate from a spreadsheet. Free to try; Pro is $${PLANS.pro.priceMonthlyUsd}/month or a one-time lifetime deal. Mailgun bills sending.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/pricing" },
  openGraph: pageOpenGraph(title, description, "/pricing"),
};

const steps: [string, string][] = [
  ["Import your list", "Upload the attendee spreadsheet (CSV or Excel). Each column becomes a merge tag, like {{name}} or {{course}}."],
  ["Upload the certificates", "Drop in the files, or one ZIP with all of them, exported from Canva, PowerPoint or any generator."],
  ["Match and send", "Tell Postgun how files are named, for example certificate {{id}}.pdf. Each person gets their own file, sent through your Mailgun account."],
];

const faqs: [string, string][] = [
  [
    "Which plan do I need to send certificates?",
    "Pro. Attaching a different file to each recipient is a Pro feature. On the free plan you can import your list, design the email and send it with the same attachment for everyone, so you can try everything else first.",
  ],
  [
    "Does Postgun make the certificates?",
    "No. Generate them with any tool you already use (Canva, PowerPoint, a mail-merge script), export one file per person, and Postgun sends each file to the right person.",
  ],
  [
    "What happens if a certificate file is missing?",
    "Only that recipient is marked as failed, with the missing filename shown on the campaign page. Everyone else still gets theirs. Before you send, Postgun shows how many recipients have a matching file and lists the ones that don't, so you can fix names first.",
  ],
  [
    "How many certificates can I send?",
    `Pro covers ${PLANS.pro.monthlyLimit.toLocaleString()} emails a month, enough for most courses, conferences and graduations. The limit resets on the 1st of each month (UTC).`,
  ],
  [
    "What else will I pay?",
    "Mailgun charges for the emails you send through your own account, at their prices. Postgun never marks that up.",
  ],
  [
    "Can I cancel?",
    "Yes, any time from the Billing page. You keep Pro until the end of the month you paid for. The lifetime deal is a single payment with nothing to cancel.",
  ],
  [
    "Can I host it myself?",
    "Yes, the source code is open (AGPL-3.0). You would then run and maintain the web server, the database, the background sender, backups and updates yourself. The hosted plans include all of that, so most people start here.",
  ],
];

export default async function PricingPage() {
  // Render per request: the page reads the database (lifetime deals sold) and the billing env,
  // neither of which is available or final at build time.
  await connection();
  if (!billingEnabled()) notFound();
  const lifetime = await lifetimeDealAvailable();
  const left = lifetime ? lifetimeDealLimit() - (await lifetimeSold()) : 0;
  const url = siteUrl();
  const offer = (name: string, price: number, extra?: object) => ({
    "@type": "Offer",
    name,
    price: String(price),
    priceCurrency: "USD",
    url: `${url}/pricing`,
    availability: "https://schema.org/InStock",
    ...extra,
  });

  return (
    <article className="max-w-5xl">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            // Same @id as the homepage's SoftwareApplication, so both pages describe one entity.
            "@type": "SoftwareApplication",
            "@id": `${url}/#app`,
            name: site.name,
            url,
            applicationCategory: "BusinessApplication",
            operatingSystem: "Web",
            offers: [
              offer("Free", 0),
              offer("Pro (monthly)", PLANS.pro.priceMonthlyUsd, {
                priceSpecification: {
                  "@type": "UnitPriceSpecification",
                  price: String(PLANS.pro.priceMonthlyUsd),
                  priceCurrency: "USD",
                  billingDuration: "P1M",
                  unitCode: "MON",
                },
              }),
              ...(lifetime ? [offer("Pro (lifetime)", PLANS.pro.priceLifetimeUsd)] : []),
            ],
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Postgun", item: url },
              { "@type": "ListItem", position: 2, name: "Pricing", item: `${url}/pricing` },
            ],
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
          },
        ]}
      />

      <p className="text-sm font-semibold tracking-wide text-brand-600 uppercase">Pricing</p>
      <h1 className="font-wide mt-2 text-[2.25rem] leading-[1.03] font-black text-balance sm:text-[3rem]">
        Every attendee gets their own certificate. You don&apos;t send them one by one.
      </h1>
      <p className="mt-6 max-w-3xl text-lg leading-relaxed text-muted">
        For trainers, schools, event organisers and anyone with a spreadsheet of names and a folder of certificates.
        Postgun matches each row to its file and emails everyone in one go, through your own Mailgun account.
      </p>

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col p-6">
          <h2 className="font-wide text-xl font-bold">Free</h2>
          <p className="font-wide mt-1 text-3xl font-extrabold">$0</p>
          <p className="mt-2 text-sm text-muted">Set everything up and try it before you pay.</p>
          <ul className="mt-4 space-y-1.5 text-sm text-ink-soft">
            <li>{PLANS.free.monthlyLimit.toLocaleString()} emails a month</li>
            <li>Import attendees from CSV or Excel, with merge tags like {"{{name}}"}</li>
            <li>Drag-and-drop email designer and test sends</li>
            <li>The same attachment for everyone (a programme, a slide deck)</li>
            <li>Unsubscribe handling and bounce suppression</li>
          </ul>
          <div className="mt-auto pt-6"><ButtonLink href="/register" variant="secondary" className="w-full text-center whitespace-normal!">Create free account</ButtonLink></div>
        </Card>

        <Card className="flex flex-col border-2 border-brand-500 p-6">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-wide text-xl font-bold">Pro</h2>
            <span className="rounded-full bg-brand-500 px-2.5 py-0.5 text-xs font-bold text-white">For certificates</span>
          </div>
          <p className="font-wide mt-1 text-3xl font-extrabold">
            ${PLANS.pro.priceMonthlyUsd}<span className="text-base font-semibold text-muted"> / month</span>
          </p>
          <p className="mt-2 text-sm text-muted">Send each person their own file.</p>
          <ul className="mt-4 space-y-1.5 text-sm text-ink-soft">
            <li><strong>A different certificate for each recipient</strong>, matched by filename</li>
            <li>Rename attachments per person, e.g. {"{{name}}"}.pdf</li>
            <li>{PLANS.pro.monthlyLimit.toLocaleString()} emails a month</li>
            <li>Sender address rotation to keep large sends out of spam</li>
            <li>Everything in Free</li>
          </ul>
          {lifetime && (
            <p className="mt-4 rounded-lg bg-sunken p-3 text-sm">
              <span className="font-semibold">Lifetime deal: ${PLANS.pro.priceLifetimeUsd} once.</span>{" "}
              <span className="text-muted">Pro forever, no subscription. {left} left at this price.</span>
            </p>
          )}
          <div className="mt-auto pt-6"><ButtonLink href="/register" className="w-full text-center whitespace-normal!">Start free, upgrade when you send</ButtonLink></div>
        </Card>
      </div>
      <p className="mt-4 text-sm text-muted">
        Mailgun bills you directly for the emails you send. Postgun doesn&apos;t add anything to that.
      </p>

      <h2 className="font-wide mt-16 text-2xl font-black">How sending certificates works</h2>
      <ol className="mt-6 grid gap-6 md:grid-cols-3">
        {steps.map(([name, text], i) => (
          <li key={name}>
            <span className="font-wide flex h-8 w-8 items-center justify-center rounded-full bg-brand-500 text-sm font-extrabold text-white">{i + 1}</span>
            <h3 className="font-wide mt-3 text-lg font-bold">{name}</h3>
            <p className="mt-1 leading-relaxed text-muted">{text}</p>
          </li>
        ))}
      </ol>
      <p className="mt-6 text-sm">
        <Link href="/use-cases/bulk-certificates" className="font-semibold text-brand-600 underline underline-offset-4">
          See a full example with a sample spreadsheet
        </Link>
      </p>

      <h2 className="font-wide mt-16 text-2xl font-black">Questions</h2>
      <dl className="mt-4 divide-y divide-rule border-y border-rule">
        {faqs.map(([q, a]) => (
          <div key={q} className="py-4">
            <dt className="text-lg font-bold">{q}</dt>
            <dd className="mt-1 leading-relaxed text-muted">{a}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-12 flex flex-wrap gap-3">
        <ButtonLink href="/register" className="px-5 py-3 text-base">Create free account</ButtonLink>
        <ButtonLink href="/docs/mailgun-setup" variant="secondary" className="px-5 py-3 text-base">Connect Mailgun</ButtonLink>
      </div>
    </article>
  );
}
