import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

type Variant = "primary" | "secondary" | "danger" | "ghost";
const variants: Record<Variant, string> = {
  primary: "bg-brand-500 text-white shadow-[inset_0_-2px_0_rgb(0_0_0/0.18)] hover:bg-brand-600",
  secondary: "bg-white text-ink border border-rule hover:border-slate-400",
  danger: "bg-white text-stamp-700 border border-stamp-200 hover:bg-stamp-50",
  ghost: "text-slate-600 hover:bg-slate-200/60 hover:text-ink",
};
const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-md px-3.5 py-2 text-sm font-semibold transition-colors disabled:opacity-50 disabled:pointer-events-none";

export function Button({ variant = "primary", className, ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={cx(buttonBase, variants[variant], className)} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={cx(buttonBase, variants[variant], className)} {...props} />;
}

const fieldBase =
  "w-full rounded-md border border-rule bg-white px-3 py-2 text-sm outline-none transition-colors placeholder:text-slate-400 hover:border-slate-400 focus:border-brand-500 focus:ring-3 focus:ring-brand-100";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cx(fieldBase, className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cx(fieldBase, className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cx(fieldBase, "pr-8", className)} {...props} />;
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-semibold text-ink">{label}</span>
      {children}
      {hint && <span className="block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cx("rounded-lg border border-rule bg-white", className)} {...props} />;
}

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-6">
      <div className="min-w-0">
        <h1 className="text-3xl font-extrabold tracking-tight text-balance">{title}</h1>
        {description && <div className="mt-1.5 max-w-2xl text-sm text-slate-600">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-lg font-bold tracking-tight">{children}</h2>
      {aside}
    </div>
  );
}

// Dot colour encodes state; "sending" pulses so live work is visible at a glance.
const badgeTones: Record<string, [string, string]> = {
  draft: ["bg-slate-100 text-slate-700", "bg-slate-400"],
  queued: ["bg-brand-50 text-brand-700", "bg-brand-200"],
  sending: ["bg-brand-50 text-brand-700", "bg-brand-500 animate-pulse"],
  paused: ["bg-amber-50 text-amber-800", "bg-amber-500"],
  completed: ["bg-emerald-50 text-emerald-800", "bg-emerald-600"],
  canceled: ["bg-slate-100 text-slate-500", "bg-slate-300"],
  failed: ["bg-stamp-50 text-stamp-700", "bg-stamp-600"],
  pending: ["bg-slate-100 text-slate-600", "bg-slate-400"],
  sent: ["bg-emerald-50 text-emerald-800", "bg-emerald-600"],
  skipped: ["bg-slate-100 text-slate-500", "bg-slate-300"],
  verified: ["bg-emerald-50 text-emerald-800", "bg-emerald-600"],
};

export function Badge({ children, tone }: { children: ReactNode; tone?: string }) {
  const [box, dot] = badgeTones[tone ?? String(children)] ?? badgeTones.draft;
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold capitalize", box)}>
      <span className={cx("h-1.5 w-1.5 rounded-full", dot)} aria-hidden />
      {children}
    </span>
  );
}

// Sent / failed / skipped as one stacked bar, so a list row shows outcome without opening the campaign.
export function SendBar({ total, sent, failed, skipped, className }: { total: number; sent: number; failed: number; skipped: number; className?: string }) {
  const pct = (n: number) => (total ? `${(n / total) * 100}%` : "0%");
  return (
    <div className={cx("flex h-1.5 overflow-hidden rounded-full bg-slate-200", className)} aria-hidden>
      <div className="bg-brand-500" style={{ width: pct(sent) }} />
      <div className="bg-stamp-600" style={{ width: pct(failed) }} />
      <div className="bg-slate-400" style={{ width: pct(skipped) }} />
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-lg border border-dashed border-slate-300 px-6 py-10">
      <p className="font-bold">{title}</p>
      {children && <div className="max-w-md text-sm text-slate-600">{children}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Notice({ tone = "error", children }: { tone?: "error" | "success" | "info"; children: ReactNode }) {
  const tones = {
    error: "border-stamp-600 bg-stamp-50 text-stamp-700",
    success: "border-emerald-600 bg-emerald-50 text-emerald-900",
    info: "border-brand-500 bg-brand-50 text-brand-700",
  };
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cx("rounded-r-md border-l-3 px-3 py-2 text-sm", tones[tone])}>
      {children}
    </div>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-700">{children}</code>;
}

const pagerLink = "rounded-md border border-rule bg-white px-2.5 py-1 font-semibold text-ink hover:border-slate-400";

// Pass `pages` when the total is known, otherwise `hasNext`.
export function Pager({ page, pages, hasNext, href }: { page: number; pages?: number; hasNext?: boolean; href: (page: number) => string }) {
  const next = pages ? page < pages : hasNext;
  if (page <= 1 && !next) return null;
  return (
    <nav aria-label="Pagination" className="flex items-center gap-2 text-sm text-slate-600">
      {page > 1 && <Link href={href(page - 1)} className={pagerLink}>Previous</Link>}
      <span className="tabular-nums">Page {page}{pages ? ` of ${pages}` : ""}</span>
      {next && <Link href={href(page + 1)} className={pagerLink}>Next</Link>}
    </nav>
  );
}

export { cx };
