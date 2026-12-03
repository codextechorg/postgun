import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { siteUrl } from "@/lib/site";

export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/u/",
        "/dashboard",
        "/connections",
        "/lists",
        "/campaigns",
        "/suppressions",
        "/account",
        "/billing",
        "/admin",
      ],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
