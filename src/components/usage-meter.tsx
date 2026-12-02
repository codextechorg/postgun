import { cx } from "./ui";

export function UsageMeter({ used, limit, resets, className }: { used: number; limit: number; resets: string; className?: string }) {
  const pct = Math.min(100, (used / limit) * 100);
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-baseline justify-between text-sm">
        <span className="font-semibold tabular-nums">
          {used.toLocaleString()} <span className="font-normal text-muted">of {limit.toLocaleString()} emails this month</span>
        </span>
        <span className="text-xs text-muted">Resets {resets}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-well" role="progressbar" aria-valuenow={used} aria-valuemax={limit}>
        <div className={cx("h-full rounded-full", pct >= 90 ? "bg-stamp-600" : "bg-brand-500")} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
