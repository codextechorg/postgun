import type { Metadata } from "next";
import Link from "next/link";
import { comparisons } from "@/lib/marketing";
import { ogImage } from "@/lib/site";

const title = "Postgun alternatives and comparisons: Sendy, listmonk, Mailchimp, Mailcoach";
const description =
  "How Postgun compares with Sendy, listmonk, Mailchimp and Mailcoach for sending mass email through your own Mailgun account.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/vs" },
  openGraph: { title, description, url: "/vs", images: ogImage },
};

export default function Comparisons() {
  return (
    <div className="max-w-4xl">
      <h1 className="text-4xl font-black tracking-tight sm:text-5xl">How Postgun compares</h1>
      <p className="mt-6 text-lg leading-relaxed text-slate-600">
        Postgun is a free, hosted tool for sending mass email through your own Mailgun account, with a different file
        attachment for each recipient if you need it. Here is how it compares with the tools people usually consider
        instead.
      </p>
      <ul className="mt-10 divide-y divide-rule border-y border-rule">
        {comparisons.map((c) => (
          <li key={c.slug} className="py-5">
            <Link href={`/vs/${c.slug}`} className="text-xl font-bold tracking-tight hover:text-brand-600">
              Postgun vs {c.name}
            </Link>
            <p className="mt-1 leading-relaxed text-slate-600">{c.summary}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
