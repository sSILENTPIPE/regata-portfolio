"use client";
import { glide } from "@/lib/motion";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { dispatch, useApp } from "@/state/machine";
import { useT } from "@/i18n";
import { profile } from "@/data/profile";


/** Instrument-style preloader: a compass bezel whose arc fills as the engine compiles. */
export function Preloader() {
  const t = useT();
  const phase = useApp((s) => s.phase);
  const progress = useApp((s) => s.loadProgress);
  const mounted = useRef(performance.now());
  const startRef = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState(0);
  const shownRef = useRef(0);

  // ease the displayed number toward real progress so it reads like a needle
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.25, (now - last) / 1000);
      last = now;
      let v = shownRef.current + (progress - shownRef.current) * (1 - Math.exp(-dt * 7));
      if (Math.abs(v - progress) < 0.002) v = progress;
      shownRef.current = v;
      setShown(v);
      if (v !== progress) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [progress]);

  useEffect(() => {
    if (phase !== "loading" || progress < 1) return;
    const wait = Math.max(0, 350 - (performance.now() - mounted.current));
    const id = setTimeout(() => dispatch({ type: "LOADED" }), wait);
    return () => clearTimeout(id);
  }, [phase, progress]);

  useEffect(() => {
    if (phase === "intro") startRef.current?.focus();
  }, [phase]);

  const visible = phase === "loading" || phase === "intro";
  const steps = t.preloader.steps;
  const stepIdx = Math.min(steps.length - 1, Math.floor(shown * (steps.length - 1) + 0.001));
  const R = 92, C = 2 * Math.PI * R;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="preloader"
          className="fixed inset-x-0 bottom-11 top-14 z-30 grid place-items-center bg-paper/72 text-ink backdrop-blur-[3px]"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.8 } }}
        >
          <div className="flex flex-col items-center gap-8 px-6 text-center">
            <div className="relative size-[220px]" role="progressbar" aria-label={t.preloader.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(shown * 100)}>
              <svg viewBox="0 0 220 220" className="absolute inset-0" aria-hidden>
                <circle cx="110" cy="110" r={R} fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="2" />
                {Array.from({ length: 72 }).map((_, i) => (
                  <line
                    key={i}
                    x1="110" y1={i % 6 === 0 ? 8 : 13} x2="110" y2="18"
                    stroke="currentColor" strokeOpacity={i / 72 <= shown ? 0.9 : 0.25} strokeWidth={i % 6 === 0 ? 2 : 1}
                    transform={`rotate(${i * 5} 110 110)`}
                  />
                ))}
                <circle
                  cx="110" cy="110" r={R} fill="none" stroke="var(--color-kilo)" strokeWidth="2" strokeLinecap="round"
                  strokeDasharray={C} strokeDashoffset={C * (1 - shown)} transform="rotate(-90 110 110)"
                />
                {["N", "E", "S", "W"].map((l, i) => (
                  <text key={l} x="110" y="40" textAnchor="middle" className="fill-current font-mono text-[11px] opacity-70" transform={`rotate(${i * 90} 110 110)`}>
                    {l}
                  </text>
                ))}
                <g style={{ transform: `rotate(${shown * 360 * 1.25}deg)`, transformOrigin: "110px 110px", transition: "transform .2s" }}>
                  <path d="M110 52 L116 110 L110 118 L104 110 Z" fill="var(--color-regatta)" />
                  <path d="M110 168 L116 110 L110 102 L104 110 Z" fill="currentColor" opacity="0.6" />
                </g>
              </svg>
              <div className="absolute inset-0 grid place-items-center">
                <div className="mt-16 font-mono text-2xl tabular-nums">{String(Math.round(shown * 100)).padStart(3, "0")}</div>
              </div>
            </div>
            <div className="space-y-1">
              <p className="font-mono text-[11px] tracking-[0.16em] text-ink-muted">{t.preloader.label}</p>
              <p className="font-mono text-sm text-kilo-ink" aria-live="polite">{steps[stepIdx]}</p>
            </div>
            <div>
              <p className="font-display text-5xl md:text-7xl">{profile.name}</p>
              <p className="mt-3 max-w-xl text-ink-muted">{t.zones.start.lead}</p>
            </div>
            <div className="flex min-h-24 flex-col items-center gap-3">
              {phase === "intro" && (
                <>
                  <motion.button
                    ref={startRef}
                    type="button"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    transition={glide}
                    onClick={() => dispatch({ type: "START" })}
                    className="inline-flex h-12 items-center bg-navy px-8 text-[15px] text-paper"
                  >
                    {t.preloader.start} <span aria-hidden className="ms-2 rtl:-scale-x-100">→</span>
                  </motion.button>
                  <p className="font-mono text-[11px] text-ink-muted">{t.preloader.startHint}</p>
                </>
              )}
              <button
                type="button"
                onClick={() => dispatch({ type: "FORCE_EDITORIAL", reason: "user" })}
                className="hairline-link text-sm text-ink-muted hover:text-ink"
              >
                {t.preloader.editorial}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
