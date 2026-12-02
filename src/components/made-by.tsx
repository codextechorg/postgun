import { publisher } from "@/lib/marketing";

// "A product of CodeX Technologies" credit. `onNight` is for the dark footer and sidebar chrome.
export function MadeBy({ className = "", onNight = false }: { className?: string; onNight?: boolean }) {
  return (
    <p className={`text-xs ${onNight ? "text-white/50" : "text-muted"} ${className}`}>
      A product of{" "}
      <a
        href={publisher.url}
        target="_blank"
        rel="noopener"
        className={`font-semibold hover:underline ${onNight ? "text-white/80 hover:text-white" : "text-ink"}`}
      >
        {publisher.name}
      </a>
    </p>
  );
}
