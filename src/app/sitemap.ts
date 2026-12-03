import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { readChangelog } from "@/lib/changelog";
import { comparisons, reviewed, useCases } from "@/lib/marketing";
import { billingEnabled } from "@/lib/plans";
import { siteUrl } from "@/lib/site";

// "October 2026" -> 2026-10-01. Only pages with a real review or release date get lastModified:
// a made-up date is worse than none, because crawlers learn to ignore it.
const monthStart = (label: string) => {
  const d = new Date(`1 ${label} UTC`);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

// Only public, indexable pages. /login is noindex.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const base = siteUrl();
  const latest = (await readChangelog().catch(() => [])).find((r) => r.date)?.date;
  return [
    { url: base, changeFrequency: "monthly", priority: 1 },
    { url: `${base}/register`, changeFrequency: "yearly", priority: 0.6 },
    { url: `${base}/docs/mailgun-setup`, changeFrequency: "monthly", priority: 0.8 },
    ...useCases.map((u) => ({ url: `${base}/use-cases/${u.slug}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...(billingEnabled() ? [{ url: `${base}/pricing`, changeFrequency: "monthly" as const, priority: 0.8 }] : []),
    { url: `${base}/vs`, changeFrequency: "monthly", priority: 0.7 },
    {
      url: `${base}/changelog`,
      changeFrequency: "monthly",
      priority: 0.5,
      ...(latest && { lastModified: new Date(`${latest}T00:00:00Z`) }),
    },
    ...comparisons.map((c) => ({
      url: `${base}/vs/${c.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
      lastModified: monthStart(c.reviewed ?? reviewed),
    })),
    ...["terms", "privacy", "refunds"].map((p) => ({ url: `${base}/${p}`, changeFrequency: "yearly" as const, priority: 0.2 })),
  ];
}
