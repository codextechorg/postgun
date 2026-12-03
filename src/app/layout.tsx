import type { Metadata } from "next";
import { connection } from "next/server";
import { Archivo, Geist_Mono } from "next/font/google";
import { site, siteUrl } from "@/lib/site";
import "./globals.css";

// Variable width axis: expanded cuts for headings, normal width for body text.
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });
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
    // Card type only: Next fills twitter:title/description/image from each page's openGraph,
    // but only when no earlier segment set them, so setting them here would pin every page to the homepage.
    twitter: { card: "summary_large_image" },
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
