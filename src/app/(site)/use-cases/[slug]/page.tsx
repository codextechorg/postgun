import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui";
import { comparisons, useCases } from "@/lib/marketing";
import { billingEnabled } from "@/lib/plans";
import { pageOpenGraph, siteUrl } from "@/lib/site";

const find = (slug: string) => useCases.find((u) => u.slug === slug);

export async function generateMetadata({ params }: PageProps<"/use-cases/[slug]">): Promise<Metadata> {
  const u = find((await params).slug);
  if (!u) return {};
  return {
    title: { absolute: `${u.title} · Postgun` },
    description: u.description,
    alternates: { canonical: `/use-cases/${u.slug}` },
    openGraph: pageOpenGraph(u.title, u.description, `/use-cases/${u.slug}`),
  };
}

export default async function UseCasePage({ params }: PageProps<"/use-cases/[slug]">) {
  const u = find((await params).slug);
  if (!u) notFound();
  const { example } = u;
  const url = siteUrl();
  const others = useCases.filter((x) => x.slug !== u.slug);

  return (
    <article className="max-w-4xl">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Postgun", item: url },
              { "@type": "ListItem", position: 2, name: u.heading, item: `${url}/use-cases/${u.slug}` },
            ],
          },
          {
            "@context": "https://schema.org",
            "@type": "HowTo",
            name: u.title,
            description: u.intro,
            step: u.steps.map(([name, text], i) => ({ "@type": "HowToStep", position: i + 1, name, text })),
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: u.faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
          },
        ]}
      />
      <h1 className="font-wide text-[2.25rem] leading-[1.03] font-black text-balance sm:text-[3rem]">{u.heading}</h1>
      <p className="mt-6 text-lg leading-relaxed text-muted">{u.intro}</p>

      <h2 className="font-wide mt-12 text-2xl font-black">How to do it</h2>
      <ol className="mt-6 space-y-6">
        {u.steps.map(([title, body], i) => (
          <li key={title} className="grid grid-cols-[3rem_1fr]">
            <span className="font-wide flex h-8 w-8 items-center justify-center rounded-full bg-brand-500 text-sm font-extrabold text-white">{i + 1}</span>
            <div>
              <h3 className="font-wide text-lg font-bold">{title}</h3>
              <p className="mt-1 leading-relaxed text-muted">{body}</p>
            </div>
          </li>
        ))}
      </ol>

      <h2 className="font-wide mt-12 text-2xl font-black">Example</h2>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[28rem] border-collapse text-left font-mono text-sm">
          <thead>
            <tr className="border-b-2 border-ink">
              {example.columns.map((col) => <th key={col} className="py-2 pr-4">{col}</th>)}
              <th className="py-2">attached file</th>
            </tr>
          </thead>
          <tbody>
            {example.rows.map((row) => {
              const vars = Object.fromEntries(example.columns.map((col, i) => [col, row[i]]));
              const fill = (pattern: string) => pattern.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? "");
              return (
                <tr key={row[0]} className="border-b border-rule">
                  {row.map((cell, i) => <td key={i} className="py-2 pr-4 text-ink-soft">{cell}</td>)}
                  <td className="py-2 text-ink-soft">
                    {fill(example.pattern)}
                    {example.rename && <span className="text-muted"> → sent as {fill(example.rename)}</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-muted">
        Filename pattern: <code className="font-mono">{example.pattern}</code>
        {example.rename && <>, renamed to <code className="font-mono">{example.rename}</code></>}
      </p>

      <h2 className="font-wide mt-12 text-2xl font-black">Questions</h2>
      <dl className="mt-4 divide-y divide-rule border-y border-rule">
        {u.faqs.map(([q, a]) => (
          <div key={q} className="py-4">
            <dt className="text-lg font-bold">{q}</dt>
            <dd className="mt-1 leading-relaxed text-muted">{a}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-12">
        <h2 className="font-wide text-2xl font-black">Related</h2>
        <ul className="mt-4 space-y-2 leading-relaxed">
          {billingEnabled() && (
            <li>
              <Link href="/pricing" className="font-semibold text-brand-600 underline underline-offset-4">Pricing</Link>
              <span className="text-muted">: a different file per recipient is part of Pro.</span>
            </li>
          )}
          {others.map((x) => (
            <li key={x.slug}>
              <Link href={`/use-cases/${x.slug}`} className="font-semibold text-brand-600 underline underline-offset-4">{x.heading}</Link>
            </li>
          ))}
          <li>
            <Link href="/vs" className="font-semibold text-brand-600 underline underline-offset-4">
              How Postgun compares with {comparisons.slice(0, 2).map((c) => c.name).join(", ")} and others
            </Link>
          </li>
        </ul>
      </section>

      <div className="mt-12 flex flex-wrap gap-3">
        <ButtonLink href="/register" className="px-5 py-3 text-base">Create free account</ButtonLink>
        <ButtonLink href="/docs/mailgun-setup" variant="secondary" className="px-5 py-3 text-base">Connect Mailgun</ButtonLink>
      </div>
    </article>
  );
}
