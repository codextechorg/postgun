import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui";
import { useCases } from "@/lib/marketing";
import { ogImage } from "@/lib/site";

const find = (slug: string) => useCases.find((u) => u.slug === slug);

export async function generateMetadata({ params }: PageProps<"/use-cases/[slug]">): Promise<Metadata> {
  const u = find((await params).slug);
  if (!u) return {};
  return { title: { absolute: `${u.title} · Postgun` }, description: u.intro, alternates: { canonical: `/use-cases/${u.slug}` }, openGraph: { title: u.title, description: u.intro, url: `/use-cases/${u.slug}`, images: ogImage } };
}

export default async function UseCasePage({ params }: PageProps<"/use-cases/[slug]">) {
  const u = find((await params).slug);
  if (!u) notFound();
  const { example } = u;

  return (
    <article className="max-w-4xl">
      <JsonLd
        data={[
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
      <p className="font-mono text-sm text-brand-600">Use case</p>
      <h1 className="mt-2 text-4xl font-black tracking-tight text-balance sm:text-5xl">{u.heading}</h1>
      <p className="mt-6 text-lg leading-relaxed text-slate-600">{u.intro}</p>

      <h2 className="mt-12 text-2xl font-black tracking-tight">How to do it</h2>
      <ol className="mt-6 space-y-6">
        {u.steps.map(([title, body], i) => (
          <li key={title} className="grid grid-cols-[2.5rem_1fr]">
            <span className="font-mono text-sm text-brand-600">0{i + 1}</span>
            <div>
              <h3 className="text-lg font-bold tracking-tight">{title}</h3>
              <p className="mt-1 leading-relaxed text-slate-600">{body}</p>
            </div>
          </li>
        ))}
      </ol>

      <h2 className="mt-12 text-2xl font-black tracking-tight">Example</h2>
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
                  {row.map((cell, i) => <td key={i} className="py-2 pr-4 text-slate-700">{cell}</td>)}
                  <td className="py-2 text-slate-700">
                    {fill(example.pattern)}
                    {example.rename && <span className="text-slate-500"> → sent as {fill(example.rename)}</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-slate-500">
        Filename pattern: <code className="font-mono">{example.pattern}</code>
        {example.rename && <>, renamed to <code className="font-mono">{example.rename}</code></>}
      </p>

      <h2 className="mt-12 text-2xl font-black tracking-tight">Questions</h2>
      <dl className="mt-4 divide-y divide-rule border-y border-rule">
        {u.faqs.map(([q, a]) => (
          <div key={q} className="py-4">
            <dt className="text-lg font-bold tracking-tight">{q}</dt>
            <dd className="mt-1 leading-relaxed text-slate-600">{a}</dd>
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
