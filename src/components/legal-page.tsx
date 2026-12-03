import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageOpenGraph } from "@/lib/site";

// Each legal page needs its own description and og tags, or it inherits the homepage's.
export const legalMetadata = (title: string, description: string, path: string): Metadata => ({
  title,
  description,
  alternates: { canonical: path },
  openGraph: pageOpenGraph(`Postgun ${title.toLowerCase()}`, description, path),
});

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl">
      <h1 className="font-wide text-[2rem] leading-[1.05] font-extrabold sm:text-[2.5rem]">{title}</h1>
      <p className="mt-2 text-sm text-muted">Last updated {updated}</p>
      <div className="mt-8 space-y-4 text-[0.95rem] leading-relaxed text-ink-soft [&_h2]:mt-8 [&_h2]:font-wide [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-ink [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
        {children}
      </div>
    </article>
  );
}
