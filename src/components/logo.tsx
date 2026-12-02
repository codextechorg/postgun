// A postmark: ring with the cancellation waves running out of it.
export function Postmark({ className = "", size = 28 }: { className?: string; size?: number }) {
  return (
    <svg width={size * 1.6} height={size} viewBox="0 0 48 30" aria-hidden className={className}>
      <circle cx="15" cy="15" r="12.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
      <circle cx="15" cy="15" r="5" fill="currentColor" />
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M27 9.5c3 0 3-2 6-2s3 2 6 2 3-2 6-2" />
        <path d="M28 15c3 0 3-2 6-2s3 2 6 2 3-2 6-2" />
        <path d="M27 20.5c3 0 3-2 6-2s3 2 6 2 3-2 6-2" />
      </g>
    </svg>
  );
}

// `onNight` is for the dark sidebar, where the wordmark is white and the mark a lighter cobalt.
export function Logo({ className = "", onNight = false }: { className?: string; onNight?: boolean }) {
  return (
    <span className={`font-wide inline-flex items-center gap-2 text-xl font-extrabold ${onNight ? "text-white" : "text-ink"} ${className}`}>
      <Postmark className={onNight ? "text-[#8fa3ff]" : "text-brand-500"} size={22} />
      Postgun
    </span>
  );
}
