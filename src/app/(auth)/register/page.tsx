import type { Metadata } from "next";
import { AuthForm } from "../auth-form";

const description =
  "Create a free Postgun account, connect your Mailgun domain and send personalised email campaigns with per-recipient attachments in minutes.";

export const metadata: Metadata = {
  title: "Create account",
  description,
  alternates: { canonical: "/register" },
  openGraph: { type: "website", siteName: "Postgun", title: "Create a Postgun account", description, url: "/register" },
};

export default function RegisterPage() {
  return <AuthForm mode="register" />;
}
