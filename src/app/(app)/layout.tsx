import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { logout } from "../(auth)/actions";
import { Nav } from "./nav";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded-md focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>
      <aside className="flex shrink-0 flex-col gap-4 border-b border-rule bg-white px-4 py-3 md:sticky md:top-0 md:h-screen md:w-60 md:gap-8 md:border-r md:border-b-0 md:px-3 md:py-6">
        <div className="flex items-center justify-between md:px-3">
          <Link href="/dashboard" aria-label="Postgun overview">
            <Logo />
          </Link>
          <form action={logout} className="md:hidden">
            <button className="text-sm font-semibold text-slate-600 hover:text-ink">Sign out</button>
          </form>
        </div>
        <Nav />
        <div className="mt-auto hidden items-center gap-3 border-t border-rule px-3 pt-4 md:flex">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-bold text-white" aria-hidden>
            {initials}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
            <form action={logout}>
              <button className="mt-1 text-xs font-semibold text-slate-500 hover:text-ink">Sign out</button>
            </form>
          </div>
        </div>
      </aside>
      <main id="main" className="min-w-0 flex-1 px-4 py-8 md:px-10 md:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
