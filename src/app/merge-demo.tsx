"use client";
import { useEffect, useState } from "react";
import { Postmark } from "@/components/logo";
import { cx } from "@/components/ui";

const rows = [
  { name: "Amira Haddad", course: "Field Safety", file: "certificate-0412.pdf" },
  { name: "Tomás Rivera", course: "Field Safety", file: "certificate-0413.pdf" },
  { name: "Grace Okafor", course: "First Aid", file: "certificate-0414.pdf" },
];
const STEP_MS = 2200;

// The landing page's one orchestrated moment: each list row addresses the envelope in turn,
// then it rests on the last one. Reduced motion skips straight to the end state.
export function MergeDemo() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (active >= rows.length - 1) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => setActive(reduce ? rows.length - 1 : active + 1), reduce ? 0 : STEP_MS);
    return () => clearTimeout(t);
  }, [active]);

  const r = rows[active];

  return (
    <div className="relative mx-auto w-full max-w-[30rem]" aria-hidden>
      <div className="overflow-hidden rounded-xl border border-rule bg-surface text-sm shadow-panel">
        <div className="grid grid-cols-[1.3fr_1fr_1.4fr] gap-3 border-b border-rule bg-sunken px-4 py-2 font-mono text-xs text-muted">
          <span>name</span>
          <span>course</span>
          <span>file</span>
        </div>
        {rows.map((row, i) => (
          <div
            key={row.name}
            className={cx(
              "relative grid grid-cols-[1.3fr_1fr_1.4fr] items-center gap-3 px-4 py-2.5 transition-colors duration-300",
              i > 0 && "border-t border-rule",
              i === active ? "bg-brand-50 text-ink" : "text-ink-soft",
            )}
          >
            {i === active && <span className="absolute inset-y-0 left-0 w-[3px] bg-brand-500" />}
            <span className="flex items-center gap-2 truncate font-semibold">
              {row.name}
              {i < active && <span className="text-xs font-semibold text-ok-600">sent</span>}
            </span>
            <span className="truncate">{row.course}</span>
            <span className="truncate font-mono text-xs text-muted">{row.file}</span>
          </div>
        ))}
      </div>

      <div className="airmail-edge relative -mt-3 ml-8 rounded-xl shadow-lift sm:ml-16">
        <div className="relative px-5 pt-4 pb-5">
          <Postmark key={`stamp-${active}`} className="stamp-in absolute top-3 right-4 text-stamp-600/85" size={36} />
          <div key={active} className="letter-in min-w-0 pr-20">
            <p className="text-xs text-muted">To</p>
            <p className="font-wide truncate text-lg font-extrabold">{r.name}</p>
            <p className="mt-2 text-sm text-ink-soft">
              Dear {r.name.split(" ")[0]}, your {r.course} certificate is attached.
            </p>
            <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-md border border-rule bg-sunken px-2 py-0.5 font-mono text-xs text-ink-soft">
              {r.file}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
