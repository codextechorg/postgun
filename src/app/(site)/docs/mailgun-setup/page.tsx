import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui";
import { ogImage } from "@/lib/site";

const title = "How to send email campaigns through your own Mailgun account";
const description =
  "Connect Mailgun to Postgun: verify a sending domain, pick the US or EU region, add your API key, and send your first mass email campaign.";

export const metadata: Metadata = {
  title: { absolute: `${title} · Postgun` },
  description,
  alternates: { canonical: "/docs/mailgun-setup" },
  openGraph: { title, description, url: "/docs/mailgun-setup", images: ogImage },
};

const steps: [string, string][] = [
  [
    "Add and verify a sending domain in Mailgun",
    "In the Mailgun dashboard, open Domains and add a domain or subdomain you own, such as mail.example.com. Add the SPF, DKIM and MX DNS records Mailgun shows you, and wait until the domain is marked verified.",
  ],
  [
    "Note your region",
    "Mailgun accounts live in the US or the EU region. If your Mailgun dashboard is at app.eu.mailgun.com, choose EU in Postgun. Otherwise choose US.",
  ],
  [
    "Copy your API key",
    "Under API Security in Mailgun, copy your private API key. A domain sending key can send mail, but Postgun also imports bounces, complaints and unsubscribes before every campaign, which needs the private key.",
  ],
  [
    "Connect it in Postgun",
    "Create a free Postgun account, open the Mailgun tab and paste the domain, region and key. Postgun checks the key with Mailgun before saving it and stores it encrypted (AES-256-GCM).",
  ],
  [
    "Import a list and send",
    "Upload a CSV or Excel file, design the email, send yourself a test, then start the campaign. Postgun sends up to 500 recipients per Mailgun request and shows progress live.",
  ],
];

const faqs: [string, string][] = [
  ["Does Postgun cost anything?", "Postgun is free. You pay Mailgun for the emails you send, at your Mailgun plan's rates."],
  ["Can I use Mailgun's EU region?", "Yes. Choose EU when you connect, and every request goes to api.eu.mailgun.net."],
  ["Can I connect more than one domain?", "Yes. Add a connection per domain and choose which one each campaign sends from."],
  ["Why didn't some recipients receive the email?", "Addresses that bounced, complained or unsubscribed in Mailgun are skipped automatically to protect your domain's reputation. They show as skipped in the campaign log."],
];

export default function MailgunSetup() {
  return (
    <article className="max-w-3xl">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "HowTo",
            name: title,
            description,
            step: steps.map(([name, text], i) => ({ "@type": "HowToStep", position: i + 1, name, text })),
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
          },
        ]}
      />
      <p className="font-mono text-sm text-brand-600">Guide</p>
      <h1 className="mt-2 text-4xl font-black tracking-tight text-balance sm:text-5xl">{title}</h1>
      <p className="mt-6 text-lg leading-relaxed text-slate-600">
        Mailgun is a sending API, not a campaign tool: it has no list import, designer or campaign scheduler. Postgun adds
        those on top of your own Mailgun account, so the mail goes out from your domain with your reputation.
      </p>

      <ol className="mt-12 space-y-8">
        {steps.map(([name, text], i) => (
          <li key={name} className="grid grid-cols-[2.5rem_1fr]">
            <span className="font-mono text-sm text-brand-600">0{i + 1}</span>
            <div>
              <h2 className="text-xl font-bold tracking-tight">{name}</h2>
              <p className="mt-1 leading-relaxed text-slate-600">{text}</p>
            </div>
          </li>
        ))}
      </ol>

      <h2 className="mt-14 text-2xl font-black tracking-tight">Questions</h2>
      <dl className="mt-4 divide-y divide-rule border-y border-rule">
        {faqs.map(([q, a]) => (
          <div key={q} className="py-4">
            <dt className="text-lg font-bold tracking-tight">{q}</dt>
            <dd className="mt-1 leading-relaxed text-slate-600">{a}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-12">
        <ButtonLink href="/register" className="px-5 py-3 text-base">Create free account</ButtonLink>
      </div>
    </article>
  );
}
