import type { Metadata } from "next";
import { ogImage } from "@/lib/site";
import { AuthForm } from "../auth-form";

const description =
  "Create a free Postgun account, connect your Mailgun domain, import a spreadsheet and send personalised email campaigns from your own domain in minutes.";

export const metadata: Metadata = {
  title: "Create account",
  description,
  alternates: { canonical: "/register" },
  openGraph: { type: "website", siteName: "Postgun", title: "Create a Postgun account", description, url: "/register", images: ogImage },
};

export default function RegisterPage() {
  return <AuthForm mode="register" />;
}
