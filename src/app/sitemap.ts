import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { comparisons, useCases } from "@/lib/marketing";
import { billingEnabled } from "@/lib/plans";
import { siteUrl } from "@/lib/site";

// Only public, indexable pages. /login is noindex.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const base = siteUrl();
  return [
    { url: base, changeFrequency: "monthly", priority: 1 },
    { url: `${base}/register`, changeFrequency: "yearly", priority: 0.6 },
    { url: `${base}/docs/mailgun-setup`, changeFrequency: "monthly", priority: 0.8 },
    ...useCases.map((u) => ({ url: `${base}/use-cases/${u.slug}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...(billingEnabled() ? [{ url: `${base}/pricing`, changeFrequency: "monthly" as const, priority: 0.8 }] : []),
    { url: `${base}/vs`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/changelog`, changeFrequency: "monthly", priority: 0.5 },
    ...comparisons.map((c) => ({ url: `${base}/vs/${c.slug}`, changeFrequency: "monthly" as const, priority: 0.7 })),
  ];
}
