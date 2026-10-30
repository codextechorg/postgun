import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { logout } from "../(auth)/actions";
import { Nav } from "./nav";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex shrink-0 flex-col gap-6 border-b border-stone-200 bg-white px-4 py-4 md:sticky md:top-0 md:h-screen md:w-60 md:border-r md:border-b-0 md:py-6">
        <Link href="/dashboard" className="px-2">
          <Logo />
        </Link>
        <Nav />
        <div className="mt-auto hidden border-t border-stone-200 px-2 pt-4 md:block">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-stone-500">{user.email}</p>
          <form action={logout}>
            <button className="mt-3 text-xs font-medium text-stone-500 hover:text-ink">Sign out</button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-8 md:px-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
