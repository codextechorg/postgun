import type { Metadata } from "next";
import type { ReactNode } from "react";
import { readChangelog } from "@/lib/changelog";
import { pageOpenGraph, sourceUrl } from "@/lib/site";

const title = "Postgun changelog: new features, changes and fixes";
const description =
  "What's new in Postgun, the mass email tool for Mailgun: every release with its new features, changes and fixes, from the latest version back to the first.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/changelog" },
  openGraph: pageOpenGraph(title, description, "/changelog"),
};

// Renders **bold**, `code` and [text](url), the only inline markup CHANGELOG.md uses.
function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = m.index;
    if (m[1] !== undefined) out.push(<strong key={key} className="font-semibold text-ink">{inline(m[1])}</strong>);
    else if (m[2] !== undefined) out.push(<code key={key} className="rounded bg-ink/5 px-1 py-0.5 font-mono text-[0.85em] text-ink">{m[2]}</code>);
    else out.push(<a key={key} href={m[4]} target="_blank" rel="noopener" className="font-semibold text-brand-600 underline">{m[3]}</a>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

export default async function Changelog() {
  const releases = await readChangelog();
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-wide text-[2.25rem] leading-[1.03] font-black sm:text-[3rem]">Changelog</h1>
      <p className="mt-6 text-lg leading-relaxed text-muted">
        Every Postgun release and what changed in it. Also on{" "}
        <a href={`${sourceUrl()}/releases`} className="font-semibold text-brand-600 underline">GitHub</a>.
      </p>

      <ol className="mt-12 space-y-14">
        {releases.map((r) => (
          <li key={r.version} id={`v${r.version}`} className="scroll-mt-8">
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-rule pb-3">
              <h2 className="font-wide text-2xl font-extrabold">
                <a href={`#v${r.version}`} className="hover:text-brand-600">v{r.version}</a>
              </h2>
              {r.date && <time dateTime={r.date} className="text-sm text-muted">{formatDate(r.date)}</time>}
            </div>
            {r.intro.map((p, i) => (
              <p key={i} className="mt-4 leading-relaxed text-ink-soft">{inline(p)}</p>
            ))}
            {r.groups.map((g) => (
              <section key={g.title} className="mt-8">
                <h3 className="font-wide text-sm font-bold tracking-wider text-muted uppercase">{g.title}</h3>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-[0.95rem] leading-relaxed text-ink-soft marker:text-brand-600">
                  {g.items.map((item, i) => (
                    <li key={i}>{inline(item)}</li>
                  ))}
                </ul>
              </section>
            ))}
          </li>
        ))}
      </ol>
    </div>
  );
}
