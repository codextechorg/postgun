import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { definition, publisher } from "@/lib/marketing";
import { MadeBy } from "@/components/made-by";
import { site, siteUrl, sourceUrl } from "@/lib/site";
import { PLANS, billingEnabled, lifetimeDealEnabled } from "@/lib/plans";
import { Logo } from "@/components/logo";
import { MergeDemo } from "./merge-demo";
import { LegalLinks } from "@/components/legal-links";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui";

export const metadata: Metadata = {
  title: { absolute: site.title },
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: site.name, title: site.title, description: site.description, url: "/" },
};

const features = [
  ["Your Mailgun, your reputation", "Connect any domain in the US or EU region with an API key. Keys are encrypted at rest."],
  ["Design without code", "Drag-and-drop builder, or paste your own HTML with a live preview."],
  ["A file for every person", "Import CSV or Excel, use {{merge_tags}}, and attach each recipient's own certificate or ticket."],
  ["Low spam rates", "Every email gets an unsubscribe link, Mailgun bounces and complaints are skipped, and sender address rotation spreads large campaigns across many addresses."],
];

const steps = [
  ["Connect Mailgun", "Paste an API key and pick your sending domain and region. Postgun checks the key before saving it."],
  ["Import your list", "Upload a CSV or Excel file. Every column becomes a merge tag, so {{name}} or {{course}} just works."],
  ["Design and attach", "Build the email visually or in HTML, then upload a bundle of files matched to recipients by name."],
  ["Send and watch", "Start the campaign and follow delivery live. Pause, resume or cancel at any point."],
];

// `pro` is true when billing is on: per-recipient files and sender rotation are then Pro features,
// and the answers (also emitted as FAQPage JSON-LD) must say so.
const faqList = (pro: boolean) => [
  [
    "Do I need my own Mailgun account?",
    "Yes. Postgun sends through your Mailgun API key and domain, in the US or EU region, so the sending reputation stays yours. Keys are encrypted at rest.",
  ],
  [
    "Can I attach a different file to each recipient?",
    `${pro ? "Yes, on Pro." : "Yes."} Upload a bundle of files and set a filename pattern such as {{id}}.pdf. Each recipient gets the file whose name matches their row, optionally renamed.`,
  ],
  [
    "Which list formats can I import?",
    "CSV, Excel (.xlsx) and plain text files. Column headers become merge tags you can use in the subject, body and attachment names.",
  ],
  [
    "How are unsubscribes, bounces and complaints handled?",
    "Every email includes an unsubscribe link and a one-click List-Unsubscribe header. Before each campaign Postgun syncs bounces, complaints and unsubscribes from Mailgun and skips those addresses.",
  ],
  [
    "How does Postgun help keep my spam rate down?",
    `${pro ? "On Pro, turn" : "Turn"} on sender address rotation and every 100 recipients get a newly generated sender address on your domain, so a large campaign doesn't all come from one address. Your sender name stays the same. Together with suppression syncing and one-click unsubscribe, this keeps complaint and spam rates low.`,
  ],
  [
    "How fast does it send?",
    "Campaigns without per-recipient files go out in batches of up to 500 recipients per Mailgun request, or 100 with sender address rotation on. Failed requests are retried with backoff, and you can retry failed recipients later.",
  ],
];

export default async function Home() {
  if (await getUser()) redirect("/dashboard");
  const url = siteUrl();
  const repo = sourceUrl();
  const license = "https://www.gnu.org/licenses/agpl-3.0.html";
  const faqs = faqList(billingEnabled());
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      "@id": `${url}/#app`,
      name: site.name,
      url,
      description: definition,
      // Ties this Postgun to its repo, apart from the unrelated django-postgun package and PostGun social tool.
      sameAs: [repo],
      license,
      applicationCategory: "BusinessApplication",
      applicationSubCategory: "Email marketing",
      operatingSystem: "Web",
      // Paid offers only exist when billing is on. The lifetime check reads env only (not the sold count),
      // so the homepage never needs the database for signed-out visitors; /pricing lists exact availability.
      offers: [
        { "@type": "Offer", name: "Free", price: "0", priceCurrency: "USD" },
        ...(billingEnabled()
          ? [
              { "@type": "Offer", name: "Pro (monthly)", price: String(PLANS.pro.priceMonthlyUsd), priceCurrency: "USD" },
              ...(lifetimeDealEnabled()
                ? [{ "@type": "Offer", name: "Pro (lifetime)", price: String(PLANS.pro.priceLifetimeUsd), priceCurrency: "USD" }]
                : []),
            ]
          : []),
      ],
      publisher: { "@type": "Organization", name: publisher.name, url: publisher.url },
      featureList: [
        "Sends through your own Mailgun account (US or EU region)",
        "CSV and Excel list import with merge tags",
        "Drag-and-drop and HTML email designer",
        "A different file attachment per recipient",
        "Mailgun bounce, complaint and unsubscribe sync",
        "Sender address rotation",
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareSourceCode",
      name: site.name,
      codeRepository: repo,
      license,
      programmingLanguage: "TypeScript",
      targetProduct: { "@id": `${url}/#app` },
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: publisher.name,
      url: publisher.url,
      sameAs: ["https://github.com/codextechorg"],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
    },
  ];
  return (
    <div className="min-h-screen">
      <JsonLd data={jsonLd} />
      <div className="mx-auto flex max-w-6xl flex-col px-4 sm:px-6">
        <header className="flex items-center justify-between py-6">
          <Logo />
          <nav className="flex items-center gap-1 sm:gap-2">
            {billingEnabled() && <ButtonLink href="/pricing" variant="ghost" className="max-sm:hidden">Pricing</ButtonLink>}
            <ButtonLink href="/login" variant="ghost" className="max-sm:px-2.5">Sign in</ButtonLink>
            <ButtonLink href="/register" className="max-sm:px-3">
              <span className="sm:hidden">Sign up</span>
              <span className="max-sm:hidden">Create account</span>
            </ButtonLink>
          </nav>
        </header>

        <section className="grid grid-cols-1 items-center gap-16 pt-10 pb-20 sm:pt-14 lg:grid-cols-[1.15fr_1fr] lg:pt-20 lg:pb-28">
          <div>
            <h1 className="font-wide text-[2.2rem] leading-[0.98] min-[400px]:text-[2.6rem] font-black text-balance sm:text-[3.5rem] xl:text-[4.25rem]">
              Thousands of emails. Each one addressed by name.
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-relaxed text-muted">
              Import your list, design the email, attach a different certificate to every recipient, and send it through
              your own Mailgun account. Postgun handles batching, retries, unsubscribes and sender rotation to keep spam
              rates low.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <ButtonLink href="/register" className="px-5 py-3 text-base">Create free account</ButtonLink>
              <ButtonLink href="/docs/mailgun-setup" variant="secondary" className="px-5 py-3 text-base">See how Mailgun connects</ButtonLink>
            </div>
          </div>
          <MergeDemo />
        </section>
      </div>

      <section className="border-y border-rule bg-surface">
        <div className="mx-auto grid max-w-6xl gap-x-14 gap-y-10 px-4 py-20 sm:grid-cols-2 sm:px-6">
          {features.map(([title, body]) => (
            <div key={title} className="max-w-md border-t-2 border-ink pt-5">
              <h2 className="font-wide text-xl font-bold">{title}</h2>
              <p className="mt-2.5 leading-relaxed text-muted">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="mx-auto flex max-w-6xl flex-col px-4 sm:px-6">
        <section id="how-it-works" className="py-20">
          <h2 className="font-wide text-[2rem] font-black">How it works</h2>
          {/* A real sequence, so it is drawn as a route: one line, four stops. */}
          <ol className="relative mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            <span className="absolute top-[1.1rem] right-0 left-0 hidden h-0.5 bg-rule lg:block" aria-hidden />
            {steps.map(([title, body], i) => (
              <li key={title} className="relative">
                <span className="font-wide relative flex h-9 w-9 items-center justify-center rounded-full bg-brand-500 text-sm font-extrabold text-white ring-6 ring-paper">
                  {i + 1}
                </span>
                <h3 className="font-wide mt-5 text-lg font-bold">{title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="faq" className="grid gap-10 border-t border-rule py-20 lg:grid-cols-[1fr_2fr]">
          <div>
            <h2 className="font-wide text-[2rem] font-black">Questions</h2>
            <div className="mt-6">
              <ButtonLink href="/register" className="px-5 py-3 text-base">Create free account</ButtonLink>
            </div>
          </div>
          <div className="divide-y divide-rule border-y border-rule">
            {faqs.map(([q, a]) => (
              <details key={q} className="group py-4">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold">
                  <span>{q}</span>
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-rule text-brand-600 transition group-open:rotate-45 group-open:border-brand-500"
                    aria-hidden
                  >
                    +
                  </span>
                </summary>
                <p className="mt-2 max-w-2xl leading-relaxed text-muted">{a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>

      <footer className="bg-night text-white">
        <div className="airmail h-1" aria-hidden />
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 text-sm sm:px-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-sm space-y-3">
            <Logo onNight />
            <p className="text-white/65">Postgun sends through your Mailgun account. You keep your domain, your keys and your sending reputation.</p>
            <MadeBy onNight />
          </div>
          <nav className="flex flex-wrap gap-x-5 gap-y-2 font-semibold text-white/70">
            <Link href="#how-it-works" className="hover:text-white">How it works</Link>
            <Link href="#faq" className="hover:text-white">FAQ</Link>
            <Link href="/use-cases/bulk-certificates" className="hover:text-white">Certificates</Link>
            <Link href="/docs/mailgun-setup" className="hover:text-white">Mailgun setup</Link>
            <Link href="/vs" className="hover:text-white">Compare</Link>
            <Link href="/login" className="hover:text-white">Sign in</Link>
            <Link href="/register" className="hover:text-white">Create account</Link>
          </nav>
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-8 sm:px-6">
          <LegalLinks />
        </div>
      </footer>
    </div>
  );
}
