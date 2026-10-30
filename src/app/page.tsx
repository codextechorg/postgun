import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { Logo, Postmark } from "@/components/logo";
import { ButtonLink } from "@/components/ui";

const features = [
  ["Your Mailgun, your reputation", "Connect any domain in the US or EU region with an API key. Keys are encrypted at rest."],
  ["Design without code", "Drag-and-drop builder, or paste your own HTML with a live preview."],
  ["A file for every person", "Import CSV or Excel, use {{merge_tags}}, and attach each recipient's own certificate or ticket."],
  ["Clean lists", "Every email gets an unsubscribe link. Mailgun bounces and complaints are skipped automatically."],
];

const recipients = [
  { name: "Amira Haddad", file: "certificate 0412.pdf" },
  { name: "Tomás Rivera", file: "certificate 0413.pdf" },
  { name: "Grace Okafor", file: "certificate 0414.pdf" },
];

function Envelope({ name, file, i, front }: { name: string; file: string; i: number; front: boolean }) {
  return (
    <div
      className="relative overflow-hidden rounded-md border border-rule bg-white p-5 shadow-[0_1px_0_var(--color-rule),0_12px_24px_-16px_rgb(21_34_59/0.35)]"
      style={{ marginTop: i ? "-0.75rem" : 0, transform: `translateX(${i * 28}px) rotate(${(i - 1) * 1.5}deg)` }}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs text-slate-500">To</p>
          <p className="truncate font-bold">{name}</p>
          {front && (
            <>
              <p className="mt-3 text-sm text-slate-600">Dear {name.split(" ")[0]}, your certificate is attached.</p>
              <p className="mt-2 inline-flex rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">{file}</p>
            </>
          )}
        </div>
        <Postmark className="shrink-0 -rotate-12 text-brand-500/80" size={34} />
      </div>
    </div>
  );
}

export default async function Home() {
  if (await getUser()) redirect("/dashboard");
  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-4 sm:px-6">
      <header className="flex items-center justify-between py-6">
        <Logo />
        <nav className="flex gap-2">
          <ButtonLink href="/login" variant="ghost">Sign in</ButtonLink>
          <ButtonLink href="/register">Create account</ButtonLink>
        </nav>
      </header>

      <section className="grid items-center gap-14 py-16 md:grid-cols-[1.1fr_1fr] md:py-24">
        <div>
          <h1 className="text-5xl leading-[0.95] font-black tracking-tight text-balance sm:text-6xl lg:text-7xl">
            Thousands of emails. Each one addressed by name.
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-600">
            Import your list, design the email, attach a different certificate to every recipient, and send it through
            your own Mailgun account. Postgun handles batching, retries and unsubscribes.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href="/register" className="px-5 py-3 text-base">Create free account</ButtonLink>
            <ButtonLink href="/login" variant="secondary" className="px-5 py-3 text-base">Sign in</ButtonLink>
          </div>
        </div>

        <div className="relative w-full max-w-md pr-14 pb-8 md:justify-self-end" aria-hidden>
          {recipients.map((r, i) => (
            <Envelope key={r.name} {...r} i={i} front={i === recipients.length - 1} />
          ))}
        </div>
      </section>

      <section className="grid gap-x-12 gap-y-8 border-t border-rule py-16 sm:grid-cols-2">
        {features.map(([title, body]) => (
          <div key={title} className="max-w-md">
            <h2 className="text-lg font-bold tracking-tight">{title}</h2>
            <p className="mt-2 leading-relaxed text-slate-600">{body}</p>
          </div>
        ))}
      </section>

      <footer className="mt-auto border-t border-rule py-8 text-sm text-slate-500">
        Postgun sends through your Mailgun account. You keep your domain, your keys and your sending reputation.
      </footer>
    </div>
  );
}
