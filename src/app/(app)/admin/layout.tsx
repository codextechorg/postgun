import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Admin", robots: { index: false, follow: false } };

const tabs = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/campaigns", label: "Campaigns" },
];

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  return (
    <>
      <nav aria-label="Admin sections" className="mb-8 flex gap-1 overflow-x-auto border-b border-rule pb-3 text-sm">
        {tabs.map((t) => (
          <Link key={t.href} href={t.href} className="rounded-md px-3 py-1.5 font-semibold whitespace-nowrap text-muted hover:bg-well hover:text-ink">
            {t.label}
          </Link>
        ))}
      </nav>
      {children}
    </>
  );
}
