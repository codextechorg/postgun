"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { cx } from "@/components/ui";
import { useSlidingIndicator } from "@/components/motion";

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
  const navRef = useRef<HTMLElement>(null);
  // One highlight that glides to the current page rather than each item toggling its own background.
  const indicator = useSlidingIndicator(navRef, '[aria-current="page"]', [pathname, items.length]);
  // On phones the nav is one scrolling row; keep the current page in view (scrollLeft, so the page itself never jumps).
  useEffect(() => {
    const nav = navRef.current;
    const el = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !el || nav.scrollWidth <= nav.clientWidth) return;
    const left = el.offsetLeft - (nav.clientWidth - el.offsetWidth) / 2;
    nav.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [pathname]);
  return (
    <nav ref={navRef} className="relative -mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:flex-col md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden">
      <span
        aria-hidden
        style={indicator}
        className="pointer-events-none absolute top-0 left-0 rounded-lg bg-white/10 transition-[transform,width,height,opacity] duration-500 ease-(--ease-out) md:before:absolute md:before:inset-y-2 md:before:left-0 md:before:w-[3px] md:before:rounded-full md:before:bg-[#8fa3ff]"
      />
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cx(
              "relative rounded-lg px-3 py-2 text-sm whitespace-nowrap transition-[color,background-color,translate] duration-200 focus-visible:outline-white",
              active
                ? cx(
                    "font-semibold text-white",
                    // Until the gliding indicator has measured (first paint, before hydration) the item highlights itself.
                    indicator.opacity !== 1 && "bg-white/10 md:before:absolute md:before:inset-y-2 md:before:left-0 md:before:w-[3px] md:before:rounded-full md:before:bg-[#8fa3ff]",
                  )
                : "font-medium text-white/65 hover:bg-white/[0.06] hover:text-white md:hover:translate-x-0.5",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
