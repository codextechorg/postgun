"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui";

const items = [
  { href: "/dashboard", label: "Overview" },
  { href: "/campaigns", label: "Campaigns" },
  { href: "/lists", label: "Lists" },
  { href: "/suppressions", label: "Suppressions" },
  { href: "/connections", label: "Mailgun" },
];

export function Nav() {
  const pathname = usePathname();
  return (
    <nav className="-mx-1 flex gap-1 overflow-x-auto md:mx-0 md:flex-col">
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cx(
              "relative rounded-md px-3 py-2 text-sm whitespace-nowrap transition-colors",
              "md:before:absolute md:before:inset-y-1.5 md:before:-left-3 md:before:w-1 md:before:rounded-r",
              active
                ? "bg-brand-50 font-bold text-brand-700 md:before:bg-brand-500"
                : "font-medium text-slate-600 hover:bg-slate-100 hover:text-ink",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
