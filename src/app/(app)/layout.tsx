import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { billingEnabled, effectivePlan } from "@/lib/plans";
import { Logo } from "@/components/logo";
import { MadeBy } from "@/components/made-by";
import { logout } from "../(auth)/actions";
import { Nav } from "./nav";
import { PasswordForm } from "./account/forms";
import { Card } from "@/components/ui";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  // Existing users granted Pro for a while when billing launched (npm run billing:grandfather).
  const graceEnds =
    billingEnabled() && user.planSource === "admin" && user.planExpiresAt && effectivePlan(user) === "pro"
      ? user.planExpiresAt.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" })
      : null;
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>
      {/* The sidebar is "night" chrome in both themes; the airmail stripe tops it like an envelope edge. */}
      <aside className="relative flex shrink-0 flex-col gap-4 border-white/[0.06] bg-night md:border-r px-4 pt-4 pb-3 text-white md:sticky md:top-0 md:h-screen md:w-64 md:gap-10 md:px-4 md:pt-8 md:pb-5">
        <div className="airmail absolute inset-x-0 top-0 h-1" aria-hidden />
        <div className="flex items-center justify-between md:px-2">
          <Link href="/dashboard" aria-label="Postgun overview" className="rounded-md">
            <Logo onNight />
          </Link>
          <form action={logout} className="md:hidden">
            <button className="text-sm font-semibold text-white/70 hover:text-white">Sign out</button>
          </form>
        </div>
        <Nav billing={billingEnabled()} admin={user.role === "admin"} />
        <div className="mt-auto hidden items-center gap-3 rounded-xl bg-white/[0.06] p-3 md:flex">
          <span className="font-wide flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#8fa3ff] text-sm font-extrabold text-night" aria-hidden>
            {initials}
          </span>
          <div className="min-w-0">
            <Link href="/account" className="block truncate text-sm font-semibold hover:underline">{user.name}</Link>
            <p className="truncate text-xs text-white/60">{user.email}</p>
            <form action={logout}>
              <button className="mt-1 text-xs font-semibold text-white/60 hover:text-white">Sign out</button>
            </form>
          </div>
        </div>
        <MadeBy onNight className="hidden md:-mt-7 md:block md:px-2" />
      </aside>
      <main id="main" className="min-w-0 flex-1 px-4 py-8 md:px-12 md:py-12">
        <div className="mx-auto max-w-6xl">
          {graceEnds && (
            <div className="mb-8 rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm text-brand-700">
              Postgun now has plans. You&apos;re on Pro for free until {graceEnds}.{" "}
              <Link href="/billing" className="font-semibold underline">See plans</Link>
            </div>
          )}
          {user.mustChangePassword ? (
            // An admin issued a temporary password: nothing else is available until it's replaced.
            <Card className="max-w-xl p-6">
              <h1 className="font-wide text-2xl font-extrabold">Choose a new password</h1>
              <p className="mt-2 mb-6 text-sm text-muted">You signed in with a temporary password. Set your own to continue.</p>
              <PasswordForm temporary />
            </Card>
          ) : (
            children
          )}
        </div>
      </main>
    </div>
  );
}
