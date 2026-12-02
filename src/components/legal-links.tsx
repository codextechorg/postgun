import Link from "next/link";
import { billingEnabled } from "@/lib/plans";
import { appVersion, sourceUrl } from "@/lib/site";

// Footer row shared by the public pages. The source link satisfies AGPL §13 for hosted copies.
export function LegalLinks() {
  return (
    <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-2 border-t border-white/10 pt-6 text-xs font-semibold text-white/60">
      {billingEnabled() && <Link href="/pricing" className="hover:text-white">Pricing</Link>}
      <Link href="/terms" className="hover:text-white">Terms</Link>
      <Link href="/privacy" className="hover:text-white">Privacy</Link>
      <Link href="/refunds" className="hover:text-white">Refunds</Link>
      <Link href="/changelog" className="hover:text-white">Changelog</Link>
      <a href={sourceUrl()} className="hover:text-white">Source code (AGPL-3.0)</a>
      <Link href="/changelog" className="font-mono font-normal hover:text-white sm:ml-auto" title="What's new">{`v${appVersion}`}</Link>
    </nav>
  );
}
