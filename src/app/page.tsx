import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { definition, publisher } from "@/lib/marketing";
import { site, siteUrl } from "@/lib/site";
import { Logo, Postmark } from "@/components/logo";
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

const faqs = [
  [
    "Do I need my own Mailgun account?",
    "Yes. Postgun sends through your Mailgun API key and domain, in the US or EU region, so the sending reputation stays yours. Keys are encrypted at rest.",
  ],
  [
    "Can I attach a different file to each recipient?",
    "Yes. Upload a bundle of files and set a filename pattern such as {{id}}.pdf. Each recipient gets the file whose name matches their row, optionally renamed.",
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
    "Turn on sender address rotation and every 100 recipients get a newly generated sender address on your domain, so a large campaign doesn't all come from one address. Your sender name stays the same. Together with suppression syncing and one-click unsubscribe, this keeps complaint and spam rates low.",
  ],
  [
    "How fast does it send?",
    "Campaigns without per-recipient files go out in batches of up to 500 recipients per Mailgun request, or 100 with sender address rotation on. Failed requests are retried with backoff, and you can retry failed recipients later.",
  ],
];

const recipients = [
  { name: "Amira Haddad", file: "certificate 0412.pdf" },
  { name: "Tomás Rivera", file: "certificate 0413.pdf" },
  { name: "Grace Okafor", file: "certificate 0414.pdf" },
];

function Envelope({ name, file, i, front }: { name: string; file: string; i: number; front: boolean }) {
  return (
    <div
      className="relative overflow-hidden rounded-md border border-rule bg-white p-5 shadow-[0_1px_0_var(--color-rule),0_12px_24px_-16px_rgb(21_34_59/0.35)]"
      style={{ marginTop: i ? "-0.75rem" : 0, transform: `translateX(${i * 28}px) rotate(${(i - 1) * 1.5}deg)` }}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs text-slate-500">To</p>
          <p className="truncate font-bold">{name}</p>
          {front && (
            <>
              <p className="mt-3 text-sm text-slate-600">Dear {name.split(" ")[0]}, your certificate is attached.</p>
              <p className="mt-2 inline-flex rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">{file}</p>
            </>
          )}
        </div>
        <Postmark className="shrink-0 -rotate-12 text-brand-500/80" size={34} />
      </div>
    </div>
  );
}

export default async function Home() {
  if (await getUser()) redirect("/dashboard");
  const url = siteUrl();
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: site.name,
      url,
      description: definition,
      applicationCategory: "BusinessApplication",
      applicationSubCategory: "Email marketing",
      operatingSystem: "Web",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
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
    { "@context": "https://schema.org", "@type": "Organization", name: publisher.name, url: publisher.url },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
    },
  ];
  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-4 sm:px-6">
      <JsonLd data={jsonLd} />
      <header className="flex items-center justify-between py-6">
        <Logo />
        <nav className="flex gap-2">
          <ButtonLink href="/login" variant="ghost">Sign in</ButtonLink>
          <ButtonLink href="/register">Create account</ButtonLink>
        </nav>
      </header>

      <section className="grid items-center gap-14 py-16 md:grid-cols-[1.1fr_1fr] md:py-24">
        <div>
          <h1 className="text-5xl leading-[0.95] font-black tracking-tight text-balance sm:text-6xl lg:text-7xl">
            Thousands of emails. Each one addressed by name.
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-600">
            Import your list, design the email, attach a different certificate to every recipient, and send it through
            your own Mailgun account. Postgun handles batching, retries, unsubscribes and sender rotation to keep spam
            rates low.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href="/register" className="px-5 py-3 text-base">Create free account</ButtonLink>
            <ButtonLink href="/login" variant="secondary" className="px-5 py-3 text-base">Sign in</ButtonLink>
          </div>
        </div>

        <div className="relative w-full max-w-md pr-14 pb-8 md:justify-self-end" aria-hidden>
          {recipients.map((r, i) => (
            <Envelope key={r.name} {...r} i={i} front={i === recipients.length - 1} />
          ))}
        </div>
      </section>

      <section className="grid gap-x-12 gap-y-8 border-t border-rule py-16 sm:grid-cols-2">
        {features.map(([title, body]) => (
          <div key={title} className="max-w-md">
            <h2 className="text-lg font-bold tracking-tight">{title}</h2>
            <p className="mt-2 leading-relaxed text-slate-600">{body}</p>
          </div>
        ))}
      </section>

      <section id="how-it-works" className="border-t border-rule py-16">
        <h2 className="text-3xl font-black tracking-tight">How it works</h2>
        <ol className="mt-8 grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(([title, body], i) => (
            <li key={title}>
              <p className="font-mono text-sm text-brand-600">0{i + 1}</p>
              <h3 className="mt-1 text-lg font-bold tracking-tight">{title}</h3>
              <p className="mt-2 leading-relaxed text-slate-600">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="faq" className="border-t border-rule py-16">
        <h2 className="text-3xl font-black tracking-tight">Questions</h2>
        <div className="mt-8 max-w-3xl divide-y divide-rule border-y border-rule">
          {faqs.map(([q, a]) => (
            <details key={q} className="group py-4">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold tracking-tight">
                <h3>{q}</h3>
                <span className="text-brand-600 transition group-open:rotate-45" aria-hidden>+</span>
              </summary>
              <p className="mt-2 leading-relaxed text-slate-600">{a}</p>
            </details>
          ))}
        </div>
        <div className="mt-10">
          <ButtonLink href="/register" className="px-5 py-3 text-base">Create free account</ButtonLink>
        </div>
      </section>

      <footer className="mt-auto flex flex-col gap-4 border-t border-rule py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <p>Postgun sends through your Mailgun account. You keep your domain, your keys and your sending reputation.</p>
        <nav className="flex flex-wrap gap-x-5 gap-y-2 font-semibold">
          <Link href="#how-it-works" className="hover:text-ink">How it works</Link>
          <Link href="#faq" className="hover:text-ink">FAQ</Link>
          <Link href="/use-cases/bulk-certificates" className="hover:text-ink">Certificates</Link>
          <Link href="/docs/mailgun-setup" className="hover:text-ink">Mailgun setup</Link>
          <Link href="/vs" className="hover:text-ink">Compare</Link>
          <Link href="/login" className="hover:text-ink">Sign in</Link>
          <Link href="/register" className="hover:text-ink">Create account</Link>
        </nav>
      </footer>
    </div>
  );
}
