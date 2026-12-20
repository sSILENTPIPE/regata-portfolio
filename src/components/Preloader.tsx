"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { dispatch, useApp } from "@/state/machine";
import { useT } from "@/i18n";
import { profile } from "@/data/profile";
import { LocaleSwitcher, spring } from "./ui";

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
          className="theme-dark text-paper fixed inset-0 z-40 grid place-items-center bg-night/70 backdrop-blur-[2px]"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.8 } }}
        >
          <div className="absolute end-4 top-4">
            <LocaleSwitcher compact />
          </div>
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
                  cx="110" cy="110" r={R} fill="none" stroke="var(--color-signal)" strokeWidth="3" strokeLinecap="round"
                  strokeDasharray={C} strokeDashoffset={C * (1 - shown)} transform="rotate(-90 110 110)"
                />
                {["N", "E", "S", "W"].map((l, i) => (
                  <text key={l} x="110" y="40" textAnchor="middle" className="fill-paper/70 font-mono text-[11px]" transform={`rotate(${i * 90} 110 110)`}>
                    {l}
                  </text>
                ))}
                <g style={{ transform: `rotate(${shown * 360 * 1.25}deg)`, transformOrigin: "110px 110px", transition: "transform .2s" }}>
                  <path d="M110 52 L116 110 L110 118 L104 110 Z" fill="var(--color-flare)" />
                  <path d="M110 168 L116 110 L110 102 L104 110 Z" fill="currentColor" opacity="0.6" />
                </g>
              </svg>
              <div className="absolute inset-0 grid place-items-center">
                <div className="mt-16 font-mono text-2xl tabular-nums">{String(Math.round(shown * 100)).padStart(3, "0")}</div>
              </div>
            </div>
            <div className="space-y-1">
              <p className="font-mono text-xs uppercase tracking-[0.22em] text-paper/60">{t.preloader.label}</p>
              <p className="font-mono text-sm text-signal" aria-live="polite">{steps[stepIdx]}</p>
            </div>
            <div>
              <h1 className="font-display text-5xl md:text-7xl">{profile.name}</h1>
              <p className="mt-3 max-w-xl text-paper/70">{t.zones.start.lead}</p>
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
                    transition={spring}
                    onClick={() => dispatch({ type: "START" })}
                    className="rounded-full bg-paper px-8 py-3 font-medium text-night focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-signal"
                  >
                    {t.preloader.start} <span aria-hidden>⛵</span>
                  </motion.button>
                  <p className="font-mono text-[11px] text-paper/50">{t.preloader.startHint}</p>
                </>
              )}
              <button
                type="button"
                onClick={() => dispatch({ type: "FORCE_EDITORIAL", reason: "user" })}
                className="text-sm text-paper/60 underline decoration-paper/30 underline-offset-4 hover:text-paper"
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
