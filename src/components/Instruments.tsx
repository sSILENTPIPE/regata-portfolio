"use client";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { headings, zones, type ZoneId } from "@/data/profile";
import type { Dict } from "@/i18n";
import { onTelemetry } from "@/state/machine";
import { portfolio } from "@/context/PortfolioStateContext";
import type { ActiveSection } from "@/state/machine";

const prefersReduced = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Smoothly glide to a chapter with an ease-out curve (instant under reduced motion), then move focus to it. */
export function glideTo(zone: ZoneId) {
  const el = document.getElementById(`zone-${zone}`);
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - 56; // flush under the 56px top bar
  const focus = () => el.querySelector<HTMLElement>("[data-chapter-heading]")?.focus({ preventScroll: true });
  history.replaceState(null, "", `#zone-${zone}`);
  if (prefersReduced()) {
    window.scrollTo(0, top);
    return focus();
  }
  const from = window.scrollY, dist = top - from;
  const dur = Math.min(1400, 600 + Math.abs(dist) * 0.25);
  const t0 = performance.now();
  const ease = (t: number) => 1 - Math.pow(1 - t, 3);
  const step = (now: number) => {
    const t = Math.min(1, (now - t0) / dur);
    window.scrollTo(0, from + dist * ease(t));
    if (t < 1) requestAnimationFrame(step);
    else focus();
  };
  requestAnimationFrame(step);
}

/**
 * Tracks which chapter is being read. `active` changes rarely (React state);
 * `progress` (0..1 along the course) updates on every scroll without re-rendering.
 */
export function useChapters(enabled: boolean) {
  const [active, setActive] = useState(0);
  const progress = useMotionValue(0);
  useEffect(() => {
    if (!enabled) return;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const tops = zones.map((z) => document.getElementById(`zone-${z.id}`)?.getBoundingClientRect().top ?? 0);
      const probe = window.innerHeight * 0.35;
      let i = 0;
      while (i + 1 < tops.length && tops[i + 1] <= probe) i++;
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const span = i + 1 < tops.length ? tops[i + 1] - tops[i] : 1;
      const frac = i + 1 < tops.length ? Math.min(1, Math.max(0, (probe - tops[i]) / span)) : 0;
      const idx = atEnd ? tops.length - 1 : i;
      progress.set(atEnd ? 1 : Math.min(1, (i + frac) / (tops.length - 1)));
      setActive((a) => (a === idx ? a : idx));
      portfolio.setSection(`0${idx + 1}` as ActiveSection);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [enabled, progress]);
  return { active, progress };
}

/**
 * Razor-thin marine compass. The card settles on each chapter's true heading with a
 * slow, critically damped follower, like a liquid-filled compass card: it settles without overshoot.
 */
export function AmbientCompass({ active, t, live = false }: { active: number; t: Dict; live?: boolean }) {
  const reduce = useReducedMotion();
  const sectionTarget = headings[zones[active].id];
  const [liveHdg, setLiveHdg] = useState<number | null>(null);
  // in Cala 3D the card follows the boat's live heading instead of the chapter heading
  useEffect(() => {
    if (!live) return setLiveHdg(null);
    return onTelemetry((v) => setLiveHdg((p) => (p !== null && Math.abs(p - Math.round(v.hdg)) < 1 ? p : Math.round(v.hdg))));
  }, [live]);
  const target = live && liveHdg !== null ? liveHdg : sectionTarget;
  const raw = useMotionValue(target);
  const unwrapped = useRef(target);
  useEffect(() => {
    // turn the shortest way round (315° → 000° is +45°, not −315°)
    const cur = unwrapped.current;
    const delta = ((((target - cur) % 360) + 540) % 360) - 180;
    unwrapped.current = cur + delta;
    raw.set(unwrapped.current);
  }, [target, raw]);
  const spring = useSpring(raw, reduce ? { duration: 0 } : { stiffness: 22, damping: 11, mass: 1.2 });
  const card = useTransform(spring, (v) => `rotate(${-v}deg)`);
  const label = useTransform(spring, (v) => `N${String(Math.round(((v % 360) + 360) % 360) % 360).padStart(3, "0")}°`);

  return (
    <div className="flex items-center gap-2" role="img" aria-label={`${t.nav.heading} ${String(target).padStart(3, "0")}°`}>
      <svg viewBox="-50 -50 100 100" className="size-7 text-ink" aria-hidden>
        <circle r="47" fill="none" stroke="currentColor" strokeOpacity=".35" strokeWidth=".6" />
        <motion.g style={{ transform: card, transformOrigin: "0 0", transformBox: "view-box" }}>
          {Array.from({ length: 72 }).map((_, i) => (
            <line key={i} x1="0" y1="-46" x2="0" y2={i % 18 === 0 ? -36 : i % 6 === 0 ? -40 : -43}
              stroke="currentColor" strokeOpacity={i % 6 === 0 ? 0.8 : 0.35} strokeWidth=".6" transform={`rotate(${i * 5})`} />
          ))}
          <path d="M0 -33 L3 -24 L-3 -24 Z" fill="var(--color-aegean)" />
          <text y="-16" textAnchor="middle" fontSize="10" className="fill-current font-mono">N</text>
        </motion.g>
        {/* lubber line: the fixed mark the heading is read against */}
        <line x1="0" y1="-50" x2="0" y2="-41" stroke="var(--color-kilo)" strokeWidth="1.2" />
        <circle r="1.4" fill="currentColor" />
      </svg>
      <motion.span className="w-11 font-mono text-[11px] text-ink tabular-nums" aria-hidden dir="ltr">
        {label}
      </motion.span>
    </div>
  );
}

/** Vertical course line: 1px track, waypoint markers 01–05, click to glide (desktop). */
export function CourseLine({ active, progress, t }: { active: number; progress: MotionValue<number>; t: Dict }) {
  const fill = useSpring(progress, { stiffness: 140, damping: 30 });
  return (
    <nav aria-label={t.nav.label} className="fixed start-6 top-1/2 z-20 hidden -translate-y-1/2 mix-blend-difference lg:block xl:start-10">
      <div className="relative h-[300px] w-px bg-line">
        <motion.div className="absolute inset-x-0 top-0 h-full origin-top bg-aegean" style={{ scaleY: fill }} />
      </div>
      <ol className="absolute inset-0">
        {zones.map((z, i) => {
          const on = i === active;
          return (
            <li key={z.id} className="absolute start-0 -translate-y-1/2" style={{ top: `${(i / (zones.length - 1)) * 100}%` }}>
              <a
                href={`#zone-${z.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  glideTo(z.id);
                }}
                aria-current={on ? "step" : undefined}
                className="group -ms-[11px] flex items-center gap-3 py-1.5 outline-none"
              >
                <span
                  className={`grid size-[23px] place-items-center rounded-full transition-colors duration-500 group-focus-visible:ring-1 group-focus-visible:ring-aegean`}
                >
                  <span
                    className={`block size-[7px] rounded-full border transition-all duration-500 ease-[var(--ease-sail)] ${
                      on ? "border-aegean bg-aegean" : "border-ink/40 bg-transparent"
                    } ${on ? "scale-[1.35]" : ""}`}
                  />
                </span>
                <span
                  className={`whitespace-nowrap text-xs transition-all duration-500 ease-[var(--ease-sail)] ${
                    on
                      ? // below 1400px the label would run into the text; the chapter strip names it there
                        "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 min-[1400px]:opacity-100"
                      : "pointer-events-none -translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 rtl:translate-x-1"
                  }`}
                >
                  <span className="font-mono text-slate">0{z.index}</span>
                  <span className="ms-2 text-ink/80">{t.zones[z.id].chapter}</span>
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
