import Link from "next/link";
import { LegalLinks } from "@/components/legal-links";
import { Logo } from "@/components/logo";
import { ButtonLink } from "@/components/ui";
import { comparisons, publisher, useCases } from "@/lib/marketing";
import { billingEnabled } from "@/lib/plans";

// Public content pages: comparisons, use cases and docs.
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <header className="flex items-center justify-between py-6">
          <Link href="/" aria-label="Postgun home" className="rounded-md">
            <Logo />
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2">
            {billingEnabled() && <ButtonLink href="/pricing" variant="ghost" className="max-sm:hidden">Pricing</ButtonLink>}
            <ButtonLink href="/login" variant="ghost" className="max-sm:px-2.5">Sign in</ButtonLink>
            <ButtonLink href="/register" className="max-sm:px-3">
              <span className="sm:hidden">Sign up</span>
              <span className="max-sm:hidden">Create account</span>
            </ButtonLink>
          </nav>
        </header>
      </div>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6">{children}</main>

      <footer className="mt-20 bg-night text-white">
        <div className="airmail h-1" aria-hidden />
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 text-sm sm:grid-cols-3 sm:px-6">
          <div>
            <p className="font-wide font-bold">Compare</p>
            <ul className="mt-3 space-y-1.5 text-white/70">
              <li><Link href="/vs" className="hover:text-white">All alternatives</Link></li>
              {comparisons.map((c) => (
                <li key={c.slug}><Link href={`/vs/${c.slug}`} className="hover:text-white">Postgun vs {c.name}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-wide font-bold">Use cases</p>
            <ul className="mt-3 space-y-1.5 text-white/70">
              {useCases.map((u) => (
                <li key={u.slug}><Link href={`/use-cases/${u.slug}`} className="hover:text-white">{u.heading}</Link></li>
              ))}
              <li><Link href="/docs/mailgun-setup" className="hover:text-white">Connect Mailgun</Link></li>
            </ul>
          </div>
          <div className="space-y-3">
            <Logo onNight />
            <p className="text-white/65">
              Postgun {billingEnabled() ? "has a free plan and is" : "is free and"} a product of <a href={publisher.url} target="_blank" rel="noopener" className="font-semibold text-white hover:underline">{publisher.name}</a>.
              It sends through your Mailgun account, so you keep your domain, your keys and your sending reputation.
            </p>
          </div>
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-8 sm:px-6">
          <LegalLinks />
        </div>
      </footer>
    </div>
  );
}
