import { useEffect, type RefObject } from "react";

/**
 * Scroll choreography for the page. Every `.reveal` inside `root` fades up once (`.reveal-fade`
 * only fades), when it enters the viewport; elements that enter together are staggered in document order through
 * the `--reveal-i` custom property (timing lives in globals.css › .reveal).
 *
 * `key` re-scans the page: pass the locale, because a translated list can remount its items,
 * and an element nobody observes would stay hidden.
 */
export function useReveal(root: RefObject<HTMLElement | null>, enabled: boolean, key: unknown) {
  useEffect(() => {
    if (!enabled || !root.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        let i = 0;
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          (target as HTMLElement).style.setProperty("--reveal-i", String(Math.min(i++, 5)));
          target.classList.add("is-in");
          io.unobserve(target);
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.05 },
    );
    root.current.querySelectorAll(":is(.reveal, .reveal-fade):not(.is-in)").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [root, enabled, key]);
}
