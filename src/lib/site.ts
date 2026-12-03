import { version } from "../../package.json";

// Shown in the footer and linked to /changelog. Bump it with `npm version <x.y.z> --no-git-tag-version`.
export const appVersion = version;

// Public URL of the app. Read at request time: Docker builds don't have APP_URL.
// Coolify's SERVICE_FQDN_* can be a bare host, so default the scheme to https.
export const siteUrl = () => {
  const raw = (process.env.APP_URL || "http://localhost:3000").trim().replace(/\/+$/, "");
  return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
};

// AGPL §13: users of a hosted copy must be able to get the source. Self-hosters can point this at their fork.
export const sourceUrl = () => process.env.SOURCE_URL || "https://github.com/codextechorg/postgun";

export const site = {
  name: "Postgun",
  title: "Postgun: Mass Email Campaigns via Your Own Mailgun",
  description:
    "Send mass email through your own Mailgun: import CSV or Excel, design without code, attach a file per recipient and rotate senders to keep spam rates low.",
};

// Pages that set their own openGraph lose the inherited opengraph-image, so they pass this explicitly.
export const ogImage = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "Postgun: thousands of emails, each one addressed by name, sent through your own Mailgun",
};

// openGraph replaces the root's whole object, so a page that sets it also restates type, site name and image.
// Twitter tags are filled from this by Next (the root sets only the card type).
export const pageOpenGraph = (title: string, description: string, url: string) => ({
  type: "website" as const,
  siteName: site.name,
  title,
  description,
  url,
  images: ogImage,
});
