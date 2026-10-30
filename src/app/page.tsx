import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { ButtonLink } from "@/components/ui";

const features = [
  ["Your Mailgun, your reputation", "Connect any domain in the US or EU region with an API key. Keys are encrypted at rest."],
  ["Design without code", "Drag-and-drop builder, or paste your own HTML with live preview."],
  ["Personal at scale", "Import CSV or Excel, use {{merge_tags}}, and attach a different file to every recipient."],
  ["Clean lists", "Every email gets an unsubscribe link. Bounces and complaints from Mailgun are skipped automatically."],
];

export default async function Home() {
  if (await getUser()) redirect("/dashboard");
  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-6">
      <header className="flex items-center justify-between py-6">
        <Logo />
        <div className="flex gap-2">
          <ButtonLink href="/login" variant="ghost">Sign in</ButtonLink>
          <ButtonLink href="/register">Get started</ButtonLink>
        </div>
      </header>
      <section className="py-20 md:py-28">
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight md:text-6xl">
          Email campaigns, sent through <span className="text-brand-500">your own Mailgun</span>.
        </h1>
        <p className="mt-6 max-w-xl text-lg text-stone-600">
          Import a list, design the email, attach certificates or files, and send to thousands. Postgun handles batching,
          retries and unsubscribes.
        </p>
        <div className="mt-10 flex gap-3">
          <ButtonLink href="/register" className="px-5 py-2.5">Create free account</ButtonLink>
        </div>
      </section>
      <section className="grid gap-6 pb-24 sm:grid-cols-2">
        {features.map(([title, body]) => (
          <div key={title} className="rounded-xl border border-stone-200 bg-white p-6">
            <h2 className="font-semibold">{title}</h2>
            <p className="mt-2 text-sm text-stone-600">{body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
