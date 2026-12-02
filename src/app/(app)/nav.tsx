"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui";

const baseItems = [
  { href: "/dashboard", label: "Overview" },
  { href: "/campaigns", label: "Campaigns" },
  { href: "/lists", label: "Lists" },
  { href: "/suppressions", label: "Suppressions" },
  { href: "/connections", label: "Mailgun" },
];

export function Nav({ billing = false, admin = false }: { billing?: boolean; admin?: boolean }) {
  const pathname = usePathname();
  const items = [...baseItems, ...(billing ? [{ href: "/billing", label: "Billing" }] : []), ...(admin ? [{ href: "/admin", label: "Admin" }] : []), { href: "/account", label: "Account" }];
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
              "relative rounded-lg px-3 py-2 text-sm whitespace-nowrap transition-colors focus-visible:outline-white",
              "md:before:absolute md:before:inset-y-2 md:before:left-0 md:before:w-[3px] md:before:rounded-full",
              active
                ? "bg-white/10 font-semibold text-white md:before:bg-[#8fa3ff]"
                : "font-medium text-white/65 hover:bg-white/[0.06] hover:text-white",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
