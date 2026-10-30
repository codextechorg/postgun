import type { Metadata } from "next";
import { connection } from "next/server";
import { Geist_Mono, Schibsted_Grotesk } from "next/font/google";
import { site, siteUrl } from "@/lib/site";
import "./globals.css";

const schibsted = Schibsted_Grotesk({ variable: "--font-schibsted", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  // APP_URL only exists at runtime, so absolute URLs can't be baked in at build.
  await connection();
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: site.title, template: "%s · Postgun" },
    description: site.description,
    applicationName: site.name,
    openGraph: { type: "website", siteName: site.name, title: site.title, description: site.description },
    twitter: { card: "summary_large_image", title: site.title, description: site.description },
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${schibsted.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
