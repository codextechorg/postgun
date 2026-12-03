import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { AnimatedNumber } from "./motion";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

type Variant = "primary" | "secondary" | "danger" | "ghost";
const variants: Record<Variant, string> = {
  primary:
    "bg-brand-500 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_1px_2px_rgb(15_26_51/0.2)] hover:bg-brand-600 hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_8px_20px_-8px_rgb(36_64_216/0.6)] hover:-translate-y-px dark:hover:bg-[#3f5ae8]",
  secondary: "bg-surface text-ink border border-rule shadow-[0_1px_2px_rgb(15_26_51/0.05)] hover:border-rule-strong hover:bg-sunken hover:-translate-y-px",
  danger: "bg-surface text-stamp-700 border border-stamp-200 hover:bg-stamp-50",
  ghost: "text-muted hover:bg-well hover:text-ink",
};
// Buttons lift a pixel on hover and press down on click; the spring easing gives the release a little bounce.
const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition-[color,background-color,border-color,box-shadow,translate,scale] duration-200 ease-(--ease-spring) active:translate-y-0 active:scale-[0.97] active:duration-75 disabled:opacity-50 disabled:pointer-events-none";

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
  "w-full min-w-0 rounded-lg border border-rule bg-surface px-3 py-2 text-base text-ink outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-faint hover:border-rule-strong focus:border-brand-500 focus:ring-4 focus:ring-brand-100 sm:text-sm";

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
    <label className="block min-w-0 space-y-1.5">
      <span className="text-sm font-semibold text-ink">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted">{hint}</span>}
    </label>
  );
}

// Panels get the larger radius; controls inside them use rounded-lg so the hierarchy reads.
export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cx("rounded-2xl border border-rule bg-surface shadow-panel", className)} {...props} />;
}

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="font-wide text-[2rem] leading-[1.05] font-extrabold text-balance wrap-break-word sm:text-[2.5rem]">{title}</h1>
        {description && <div className="mt-2.5 max-w-2xl text-[0.95rem] text-muted">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2 className="font-wide text-lg font-bold">{children}</h2>
      {aside}
    </div>
  );
}

// Dot colour encodes state. Amber means mail is moving right now, so "sending" pulses.
const badgeTones: Record<string, [string, string]> = {
  draft: ["bg-well text-ink-soft", "bg-faint"],
  queued: ["bg-brand-50 text-brand-700", "bg-brand-500"],
  sending: ["bg-signal-50 text-signal-700", "bg-signal-500 ping"],
  paused: ["bg-signal-50 text-signal-700", "bg-signal-500"],
  completed: ["bg-ok-50 text-ok-700", "bg-ok-600"],
  canceled: ["bg-well text-muted", "bg-rule-strong"],
  failed: ["bg-stamp-50 text-stamp-700", "bg-stamp-600"],
  pending: ["bg-well text-muted", "bg-faint"],
  sent: ["bg-ok-50 text-ok-700", "bg-ok-600"],
  skipped: ["bg-well text-muted", "bg-rule-strong"],
  verified: ["bg-ok-50 text-ok-700", "bg-ok-600"],
};

export function Badge({ children, tone }: { children: ReactNode; tone?: string }) {
  const [box, dot] = badgeTones[tone ?? String(children)] ?? badgeTones.draft;
  return (
    <span className={cx("inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap capitalize", box)}>
      <span className={cx("h-1.5 w-1.5 rounded-full", dot)} aria-hidden />
      {children}
    </span>
  );
}

const barSeg = "rounded-full transition-[width] duration-700 ease-(--ease-out)";

// Sent / failed / skipped as one stacked bar, so a list row shows outcome without opening the campaign.
export function SendBar({ total, sent, failed, skipped, className }: { total: number; sent: number; failed: number; skipped: number; className?: string }) {
  const pct = (n: number) => (total ? `${(n / total) * 100}%` : "0%");
  return (
    <div className={cx("h-1.5 overflow-hidden rounded-full bg-well", className)} aria-hidden>
      {/* The fill wipes in from the left on first paint (@starting-style), then widths glide as counts change. */}
      <div className="flex h-full gap-px transition-[clip-path] duration-1000 ease-(--ease-out) [clip-path:inset(0_0_0_0)] starting:[clip-path:inset(0_100%_0_0)]">
        <div className={cx(barSeg, "bg-brand-500")} style={{ width: pct(sent) }} />
        <div className={cx(barSeg, "bg-stamp-600")} style={{ width: pct(failed) }} />
        <div className={cx(barSeg, "bg-rule-strong")} style={{ width: pct(skipped) }} />
      </div>
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rise flex flex-col items-start gap-2 rounded-2xl border border-dashed border-rule-strong bg-surface/50 px-7 py-10">
      <p className="font-wide text-lg font-bold">{title}</p>
      {children && <div className="max-w-md text-sm text-muted">{children}</div>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function Notice({ tone = "error", children }: { tone?: "error" | "success" | "info"; children: ReactNode }) {
  const tones = {
    error: "border-stamp-200 bg-stamp-50 text-stamp-700",
    success: "border-ok-100 bg-ok-50 text-ok-700",
    info: "border-brand-100 bg-brand-50 text-brand-700",
  };
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cx("rise rounded-lg border px-3.5 py-2.5 text-sm wrap-break-word", tones[tone])}>
      {children}
    </div>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return <code className="rounded-md border border-rule bg-sunken px-1.5 py-0.5 font-mono text-xs text-ink-soft">{children}</code>;
}

// Segmented filter / mode switch: the selected option is a filled ink chip.
export function Segmented({ className, ...props }: ComponentProps<"div">) {
  return <div className={cx("inline-flex flex-wrap gap-0.5 rounded-lg border border-rule bg-surface p-0.5 text-sm", className)} {...props} />;
}

export const segment = (active: boolean) =>
  cx("rounded-md px-3 py-1.5 font-semibold capitalize transition-[color,background-color,scale] duration-200 active:scale-95", active ? "bg-ink text-paper" : "text-muted hover:bg-well hover:text-ink");

const pagerLink = "rounded-lg border border-rule bg-surface px-3 py-1.5 font-semibold text-ink transition-[border-color,translate] duration-200 hover:-translate-y-px hover:border-rule-strong active:translate-y-0";

// Pass `pages` when the total is known, otherwise `hasNext`.
export function Pager({ page, pages, hasNext, href }: { page: number; pages?: number; hasNext?: boolean; href: (page: number) => string }) {
  const next = pages ? page < pages : hasNext;
  if (page <= 1 && !next) return null;
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center gap-2 text-sm text-muted">
      {page > 1 && <Link href={href(page - 1)} className={pagerLink}>Previous</Link>}
      <span className="tabular-nums">Page {page}{pages ? ` of ${pages}` : ""}</span>
      {next && <Link href={href(page + 1)} className={pagerLink}>Next</Link>}
    </nav>
  );
}

// A big tabular figure with its label, used by the overview and the live send report.
export function Stat({ label, value, tone = "text-ink" }: { label: string; value: number; tone?: string }) {
  return (
    <div className="px-5 py-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={cx("font-wide mt-1 text-[1.35rem] leading-tight sm:text-[1.75rem] font-extrabold tabular-nums", tone)}>
        <AnimatedNumber value={value} />
      </dd>
    </div>
  );
}

// Shimmering placeholder block for loading states; size it with className.
export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("skeleton", className)} aria-hidden />;
}

export { cx };
