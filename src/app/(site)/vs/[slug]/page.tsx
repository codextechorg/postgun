import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui";
import { comparisons, reviewed } from "@/lib/marketing";
import { pageOpenGraph, siteUrl } from "@/lib/site";

const find = (slug: string) => comparisons.find((c) => c.slug === slug);

export async function generateMetadata({ params }: PageProps<"/vs/[slug]">): Promise<Metadata> {
  const c = find((await params).slug);
  if (!c) return {};
  return {
    title: { absolute: c.title },
    description: c.description,
    alternates: { canonical: `/vs/${c.slug}` },
    openGraph: pageOpenGraph(c.title, c.description, `/vs/${c.slug}`),
  };
}

export default async function ComparisonPage({ params }: PageProps<"/vs/[slug]">) {
  const c = find((await params).slug);
  if (!c) notFound();
  const url = siteUrl();

  return (
    <article className="max-w-4xl">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Postgun", item: url },
            { "@type": "ListItem", position: 2, name: "Alternatives", item: `${url}/vs` },
            { "@type": "ListItem", position: 3, name: `Postgun vs ${c.name}`, item: `${url}/vs/${c.slug}` },
          ],
        }}
      />
      <nav aria-label="Breadcrumb" className="text-sm text-muted"><Link href="/vs" className="font-semibold text-brand-600 hover:underline">Alternatives</Link> / {c.name}</nav>
      <h1 className="font-wide mt-2 text-[2.25rem] leading-[1.03] font-black text-balance sm:text-[3rem]">{c.title}</h1>
      <p className="mt-6 text-lg leading-relaxed text-muted">{c.summary}</p>

      <h2 className="font-wide mt-12 text-2xl font-black">Feature comparison</h2>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[32rem] border-collapse text-left">
          <thead>
            <tr className="border-b-2 border-ink">
              <th className="py-2 pr-4 font-bold">Feature</th>
              <th className="py-2 pr-4 font-bold">Postgun</th>
              <th className="py-2 font-bold">{c.name}</th>
            </tr>
          </thead>
          <tbody>
            {c.rows.map(([feature, postgun, them]) => (
              <tr key={feature} className="border-b border-rule align-top">
                <th scope="row" className="py-3 pr-4 font-semibold">{feature}</th>
                <td className="py-3 pr-4 text-ink-soft">{postgun}</td>
                <td className="py-3 text-ink-soft">{them}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-muted">
        Last reviewed {c.reviewed ?? reviewed}. Check {c.name}&apos;s own site for current pricing and features.
      </p>

      <div className="mt-12 grid gap-10 sm:grid-cols-2">
        <section>
          <h2 className="font-wide text-xl font-black">Choose {c.name} if</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-muted">
            {c.chooseThem.map((x) => <li key={x}>{x}</li>)}
          </ul>
        </section>
        <section>
          <h2 className="font-wide text-xl font-black">Choose Postgun if</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-muted">
            {c.choosePostgun.map((x) => <li key={x}>{x}</li>)}
          </ul>
        </section>
      </div>

      <div className="mt-12 flex flex-wrap gap-3">
        <ButtonLink href="/register" className="px-5 py-3 text-base">Create free account</ButtonLink>
        <ButtonLink href="/docs/mailgun-setup" variant="secondary" className="px-5 py-3 text-base">Connect Mailgun</ButtonLink>
      </div>
    </article>
  );
}
