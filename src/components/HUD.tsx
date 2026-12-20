"use client";
import { AnimatePresence, motion } from "framer-motion";
import { legalHref } from "@/lib/links";
import { useEffect, useRef, useState } from "react";
import { dispatch, getState, onTelemetry, useApp, type Quality } from "@/state/machine";
import { useT } from "@/i18n";
import { zones } from "@/data/profile";
import { HudButton, LocaleSwitcher, spring } from "./ui";

const pad = (n: number, w: number, d = 0) => n.toFixed(d).padStart(w, "0");

/** Telemetry is written straight into DOM nodes, never through React state, so the HUD costs ~0 per frame. */
function Telemetry() {
  const t = useT();
  const kts = useRef<HTMLSpanElement>(null);
  const hdg = useRef<HTMLSpanElement>(null);
  const twa = useRef<HTMLSpanElement>(null);
  const fps = useRef<HTMLSpanElement>(null);
  const rose = useRef<SVGGElement>(null);
  const wind = useRef<SVGGElement>(null);
  const windKts = useRef<HTMLSpanElement>(null);

  useEffect(
    () =>
      onTelemetry((v) => {
        if (kts.current) kts.current.textContent = pad(v.kts, 4, 1);
        if (hdg.current) hdg.current.textContent = pad(Math.round(v.hdg) % 360, 3);
        if (twa.current) twa.current.textContent = `${v.twa >= 0 ? "S" : "P"}${pad(Math.abs(Math.round(v.twa)), 3)}`;
        if (fps.current) {
          fps.current.textContent = pad(Math.round(v.fps), 2);
          fps.current.dataset.low = String(v.fps < 30);
        }
        if (windKts.current) windKts.current.textContent = pad(v.windKts, 4, 1);
        rose.current?.setAttribute("transform", `rotate(${-v.hdg} 40 40)`);
        wind.current?.setAttribute("transform", `rotate(${v.windFrom - v.hdg} 40 40)`);
      }),
    []
  );

  const Cell = ({ label, r, unit }: { label: string; r: React.RefObject<HTMLSpanElement | null>; unit?: string }) => (
    <div className="flex flex-col items-start px-3">
      <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-paper/50">{label}</span>
      <span className="font-mono text-xl leading-none tabular-nums data-[low=true]:text-flare" ref={r}>
        --
      </span>
      {unit && <span className="sr-only">{unit}</span>}
    </div>
  );

  return (
    <div className="glass pointer-events-auto flex items-center gap-1 rounded-2xl py-2 pe-2 ps-1" aria-label="Telemetry" role="group">
      <svg viewBox="0 0 80 80" className="size-14" aria-hidden>
        <circle cx="40" cy="40" r="36" fill="none" stroke="currentColor" strokeOpacity=".2" />
        <g ref={rose}>
          {Array.from({ length: 36 }).map((_, i) => (
            <line key={i} x1="40" y1="5" x2="40" y2={i % 9 === 0 ? 12 : 8} stroke="currentColor" strokeOpacity=".5" transform={`rotate(${i * 10} 40 40)`} />
          ))}
          <text x="40" y="21" textAnchor="middle" className="fill-signal font-mono text-[9px]">N</text>
        </g>
        <g ref={wind}>
          <path d="M40 4 L45 16 L40 13 L35 16 Z" fill="var(--color-sea-bright)" />
        </g>
        <path d="M40 26 L45 52 L40 48 L35 52 Z" fill="currentColor" />
      </svg>
      <Cell label={t.hud.kts} r={kts} unit="knots" />
      <Cell label={t.hud.hdg} r={hdg} unit="degrees" />
      <Cell label={t.hud.twa} r={twa} />
      <div className="hidden sm:block">
        <Cell label={`${t.hud.wind} kt`} r={windKts} />
      </div>
      <Cell label={t.hud.fps} r={fps} />
    </div>
  );
}

function QualitySelect() {
  const t = useT();
  const q = useApp((s) => s.quality);
  return (
    <div role="radiogroup" aria-label={t.hud.quality} className="glass pointer-events-auto flex h-10 items-center rounded-full p-1">
      <span className="px-2 font-mono text-[10px] uppercase tracking-widest text-paper/50">{t.hud.quality}</span>
      {(["low", "med", "high"] as Quality[]).map((v) => (
        <motion.button
          key={v}
          role="radio"
          aria-checked={q === v}
          type="button"
          whileTap={{ scale: 0.9 }}
          transition={spring}
          onClick={() => dispatch({ type: "SET_QUALITY", quality: v })}
          className={`relative h-8 rounded-full px-3 font-mono text-[11px] ${q === v ? "text-night" : "text-paper/70 hover:text-paper"}`}
        >
          {q === v && <motion.span layoutId="q-pill" transition={spring} className="absolute inset-0 rounded-full bg-signal" />}
          <span className="relative">{t.hud.qualityLevels[v]}</span>
        </motion.button>
      ))}
    </div>
  );
}

function AudioToggle() {
  const t = useT();
  const audio = useApp((s) => s.audio);
  const label = !audio.enabled ? t.hud.audioOn : audio.muted ? t.hud.unmute : t.hud.mute;
  return (
    <HudButton aria-label={label} title={`${label} (M)`} aria-pressed={audio.enabled && !audio.muted} onClick={() => dispatch({ type: audio.enabled ? "TOGGLE_MUTE" : "ENABLE_AUDIO" })}>
      <svg viewBox="0 0 24 24" className="size-4" aria-hidden fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
        {audio.enabled && !audio.muted ? (
          <>
            <motion.path d="M16 8.5a5 5 0 0 1 0 7" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} />
            <motion.path d="M18.5 6a8.5 8.5 0 0 1 0 12" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.1 }} />
          </>
        ) : (
          <path d="M16 9l5 6M21 9l-5 6" />
        )}
      </svg>
    </HudButton>
  );
}

/** Watches FPS; offers low quality, then the editorial mode, if the device struggles. */
function PerfGuard() {
  const t = useT();
  const [offer, setOffer] = useState(false);
  useEffect(() => {
    let lowSince = 0;
    let dismissedAt = 0;
    return onTelemetry((v) => {
      const s = getState();
      if (s.phase !== "explore") return (lowSince = 0), undefined;
      const now = performance.now();
      if (v.fps < 26) {
        lowSince ||= now;
        if (now - lowSince > 5000 && now - dismissedAt > 30000) {
          setOffer(true);
          dismissedAt = now;
        }
      } else lowSince = 0;
    });
  }, []);
  const q = useApp((s) => s.quality);
  return (
    <AnimatePresence>
      {offer && (
        <motion.div role="alert" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} transition={spring}
          className="glass pointer-events-auto max-w-sm rounded-2xl p-4 text-sm">
          <p>{t.hud.lowFps}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {q !== "low" && (
              <HudButton onClick={() => { dispatch({ type: "SET_QUALITY", quality: "low" }); setOffer(false); }}>{t.hud.switchLow}</HudButton>
            )}
            <HudButton onClick={() => dispatch({ type: "FORCE_EDITORIAL", reason: "low-fps" })}>{t.hud.editorial}</HudButton>
            <HudButton aria-label={t.common.close} onClick={() => setOffer(false)}>✕</HudButton>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Hints() {
  const t = useT();
  const active = useApp((s) => s.activeZone);
  const phase = useApp((s) => s.phase);
  const [irons, setIrons] = useState(false);
  useEffect(() => onTelemetry((v) => setIrons((p) => (p === v.inIrons ? p : v.inIrons))), []);
  const zone = zones.find((z) => z.id === active);
  return (
    <div className="flex flex-col items-center gap-2" aria-live="polite">
      <AnimatePresence mode="popLayout">
        {zone && phase === "explore" && (
          <motion.button
            key={zone.id}
            type="button"
            initial={{ y: 16, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 16, opacity: 0, scale: 0.9 }}
            transition={spring}
            onClick={() => dispatch({ type: "OPEN_INSPECTOR", zone: zone.id })}
            className="glass pointer-events-auto flex items-center gap-3 rounded-full py-2 pe-5 ps-2 focus-visible:outline-2 focus-visible:outline-signal"
          >
            <span className="grid size-8 place-items-center rounded-full font-mono text-sm text-night" style={{ background: zone.buoyColor }}>
              {zone.flag}
            </span>
            <span className="text-start">
              <span className="block font-display text-lg leading-tight">{t.zones[zone.id].title}</span>
              <span className="block font-mono text-[10px] uppercase tracking-widest text-paper/60">{t.hud.arrive}</span>
            </span>
          </motion.button>
        )}
        {irons && !zone && (
          <motion.p key="irons" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="glass rounded-full px-4 py-2 font-mono text-xs text-signal">
            {t.hud.inIrons}
          </motion.p>
        )}
      </AnimatePresence>
      <p className="hidden max-w-3xl text-center font-mono text-[10px] text-paper/60 [text-shadow:0_1px_2px_rgba(0,0,0,.6)] md:block">{t.hud.controls}</p>
    </div>
  );
}

export function HUD() {
  const t = useT();
  const phase = useApp((s) => s.phase);
  const chartOpen = useApp((s) => s.chartOpen);
  const show = phase === "explore" || phase === "inspecting";
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="hud"
          className="theme-dark text-paper pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 md:p-5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <Telemetry />
            <div className="flex flex-wrap items-center justify-end gap-2">
              <HudButton active={chartOpen} aria-expanded={chartOpen} aria-controls="chart-drawer" onClick={() => dispatch({ type: "TOGGLE_CHART" })} title={`${t.hud.chart} (C)`}>
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15 M15 6v15" />
                </svg>
                {t.hud.chart}
              </HudButton>
              <AudioToggle />
              <div className="hidden lg:block"><QualitySelect /></div>
              <div className="hidden md:block"><LocaleSwitcher compact /></div>
            </div>
          </div>
          <div className="flex flex-col items-center gap-3">
            <PerfGuard />
            <Hints />
            <div className="pointer-events-auto flex w-full flex-wrap items-center justify-between gap-2 text-[10px] text-paper/50">
              <div className="flex gap-2 lg:hidden"><QualitySelect /></div>
              <div className="md:hidden"><LocaleSwitcher compact /></div>
              <nav aria-label={t.legal.title} className="ms-auto flex gap-3 font-mono [text-shadow:0_1px_2px_rgba(0,0,0,.6)]">
                <button type="button" className="underline-offset-2 hover:text-paper hover:underline" onClick={() => dispatch({ type: "FORCE_EDITORIAL", reason: "user" })}>
                  {t.hud.editorial}
                </button>
                <a href={legalHref("aviso-legal")} className="hover:text-paper hover:underline">{t.legal.notice}</a>
                <a href={legalHref("privacidad")} className="hover:text-paper hover:underline">{t.legal.privacy}</a>
                <a href={legalHref("cookies")} className="hover:text-paper hover:underline">{t.legal.cookies}</a>
              </nav>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
