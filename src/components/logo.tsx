export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 text-lg font-semibold tracking-tight ${className}`}>
      <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden>
        <rect width="32" height="32" rx="8" fill="#f2551d" />
        <path d="M7 11.5 16 17l9-5.5M8 10h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1Z" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      </svg>
      Postgun
    </span>
  );
}
