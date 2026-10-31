import Link from "next/link";
import { Logo } from "@/components/logo";
import { ButtonLink } from "@/components/ui";
import { comparisons, publisher, useCases } from "@/lib/marketing";

// Public content pages: comparisons, use cases and docs.
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-4 sm:px-6">
      <header className="flex items-center justify-between py-6">
        <Link href="/" aria-label="Postgun home">
          <Logo />
        </Link>
        <nav className="flex gap-2">
          <ButtonLink href="/login" variant="ghost">Sign in</ButtonLink>
          <ButtonLink href="/register">Create account</ButtonLink>
        </nav>
      </header>

      <main className="flex-1 py-10">{children}</main>

      <footer className="mt-16 grid gap-8 border-t border-rule py-10 text-sm text-slate-500 sm:grid-cols-3">
        <div>
          <p className="font-bold text-ink">Compare</p>
          <ul className="mt-2 space-y-1">
            <li><Link href="/vs" className="hover:text-ink">All alternatives</Link></li>
            {comparisons.map((c) => (
              <li key={c.slug}><Link href={`/vs/${c.slug}`} className="hover:text-ink">Postgun vs {c.name}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-bold text-ink">Use cases</p>
          <ul className="mt-2 space-y-1">
            {useCases.map((u) => (
              <li key={u.slug}><Link href={`/use-cases/${u.slug}`} className="hover:text-ink">{u.heading}</Link></li>
            ))}
            <li><Link href="/docs/mailgun-setup" className="hover:text-ink">Connect Mailgun</Link></li>
          </ul>
        </div>
        <p>
          Postgun is free and made by <a href={publisher.url} className="font-semibold hover:text-ink">{publisher.name}</a>.
          It sends through your Mailgun account, so you keep your domain, your keys and your sending reputation.
        </p>
      </footer>
    </div>
  );
}
