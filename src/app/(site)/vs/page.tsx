import type { Metadata } from "next";
import Link from "next/link";
import { comparisons } from "@/lib/marketing";
import { ogImage } from "@/lib/site";

const names = comparisons.map((c) => c.name);
const title = `Postgun alternatives and comparisons: ${names.join(", ")}`;
const description = `How Postgun compares with ${names.slice(0, -1).join(", ")} and ${names.at(-1)} for sending mass email through your own Mailgun account.`;

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/vs" },
  openGraph: { title, description, url: "/vs", images: ogImage },
};

export default function Comparisons() {
  return (
    <div className="max-w-4xl">
      <h1 className="font-wide text-[2.25rem] leading-[1.03] font-black sm:text-[3rem]">How Postgun compares</h1>
      <p className="mt-6 text-lg leading-relaxed text-muted">
        Postgun is a free, hosted tool for sending mass email through your own Mailgun account, with a different file
        attachment for each recipient if you need it. Here is how it compares with the tools people usually consider
        instead.
      </p>
      <ul className="mt-10 divide-y divide-rule border-y border-rule">
        {comparisons.map((c) => (
          <li key={c.slug} className="py-5">
            <Link href={`/vs/${c.slug}`} className="font-wide text-xl font-bold hover:text-brand-600">
              Postgun vs {c.name}
            </Link>
            <p className="mt-1 leading-relaxed text-muted">{c.summary}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
