"use client";
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A number that counts to its value. On first mount it counts up from zero; when
 * the value changes later (live send polling) it tweens from the previous value,
 * so figures glide instead of flickering back to 0 on every poll.
 * Server-renders the final value, so it reads correctly before hydration.
 */
export function AnimatedNumber({ value, duration = 900 }: { value: number; duration?: number }) {
  const [shown, setShown] = useState(value);
  // What is actually on screen; tweens start from here. Tracking the displayed
  // value (not the last target) keeps this correct when an effect is cancelled
  // mid-tween, including React's dev double-invoke.
  const displayed = useRef(0);

  useEffect(() => {
    const start = displayed.current;
    if (start === value || reducedMotion()) {
      displayed.current = value;
      setShown(value);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      const v = Math.round(start + (value - start) * (1 - Math.pow(1 - t, 4)));
      displayed.current = v;
      setShown(v);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return <>{shown.toLocaleString("en-US")}</>;
}

/**
 * Positions an absolutely-placed indicator element over whichever child of
 * `container` matches `selector`, so a highlight can slide between options
 * (nav items, segmented controls) instead of jumping. Returns the indicator's
 * style; it stays hidden until the first measurement so nothing flashes at 0,0.
 */
export function useSlidingIndicator(container: RefObject<HTMLElement | null>, selector: string, deps: unknown[]) {
  const [style, setStyle] = useState<React.CSSProperties>({ opacity: 0 });
  const measured = useRef(false);

  useLayoutEffect(() => {
    const root = container.current;
    if (!root) return;
    const place = () => {
      const el = root.querySelector<HTMLElement>(selector);
      if (!el) return setStyle({ opacity: 0 });
      const first = !measured.current;
      measured.current = true;
      setStyle({
        opacity: 1,
        width: el.offsetWidth,
        height: el.offsetHeight,
        transform: `translate(${el.offsetLeft}px, ${el.offsetTop}px)`,
        // Snap into place on first paint; slide on every change after that.
        transition: first ? "none" : undefined,
      });
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(root);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return style;
}
