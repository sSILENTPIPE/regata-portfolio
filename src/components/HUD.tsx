"use client";
import { glide } from "@/lib/motion";
import { AnimatePresence, motion } from "framer-motion";
import { legalHref } from "@/lib/links";
import { useEffect, useRef, useState } from "react";
import { dispatch, getState, onTelemetry, useApp, type CameraPreset, type Quality } from "@/state/machine";
import { useT } from "@/i18n";
import { zones } from "@/data/profile";
import { portfolio } from "@/context/PortfolioStateContext";
import { HudButton } from "./ui";

const pad = (n: number, w: number, d = 0) => n.toFixed(d).padStart(w, "0");

/** Telemetry is written straight into DOM nodes, never through React state, so the HUD costs ~0 per frame. */
function Telemetry() {
  const t = useT();
  const kts = useRef<HTMLSpanElement>(null);
  const hdg = useRef<HTMLSpanElement>(null);
  const twa = useRef<HTMLSpanElement>(null);
  const fps = useRef<HTMLSpanElement>(null);
  const heel = useRef<HTMLSpanElement>(null);
  const rose = useRef<SVGGElement>(null);
  const wind = useRef<SVGGElement>(null);
  const windKts = useRef<HTMLSpanElement>(null);

  useEffect(
    () =>
      onTelemetry((v) => {
        if (kts.current) kts.current.textContent = pad(v.kts, 4, 1);
        if (hdg.current) hdg.current.textContent = pad(Math.round(v.hdg) % 360, 3);
        if (twa.current) twa.current.textContent = `${v.twa >= 0 ? "S" : "P"}${pad(Math.abs(Math.round(v.twa)), 3)}`;
        if (heel.current) heel.current.textContent = pad(Math.abs(Math.round(v.heel)), 2);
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

  const Cell = ({ label, r, unit, className = "" }: { label: string; r: React.RefObject<HTMLSpanElement | null>; unit?: string; className?: string }) => (
    <div className={`flex flex-col items-start border-s border-rule px-3 first:border-s-0 ${className}`}>
      <span className="font-mono text-[9px] tracking-[0.16em] text-ink-muted">{label}</span>
      <span className="font-mono text-lg leading-tight tabular-nums text-ink data-[low=true]:text-regatta-ink" ref={r}>
        --
      </span>
      {unit && <span className="sr-only">{unit}</span>}
    </div>
  );

  return (
    <div className="glass pointer-events-auto flex items-center gap-1 rounded-[3px] py-2 pe-1 ps-2" aria-label="Telemetry" role="group" dir="ltr">
      <svg viewBox="0 0 80 80" className="size-12 text-ink" aria-hidden>
        <circle cx="40" cy="40" r="36" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth=".8" />
        <g ref={rose}>
          {Array.from({ length: 36 }).map((_, i) => (
            <line key={i} x1="40" y1="5" x2="40" y2={i % 9 === 0 ? 12 : 8} stroke="currentColor" strokeOpacity=".55" strokeWidth=".8" transform={`rotate(${i * 10} 40 40)`} />
          ))}
          <text x="40" y="21" textAnchor="middle" className="fill-current font-mono text-[9px]">N</text>
        </g>
        <g ref={wind}>
          <path d="M40 4 L45 16 L40 13 L35 16 Z" fill="var(--color-kilo)" />
        </g>
        <path d="M40 28 L44 50 L40 47 L36 50 Z" fill="currentColor" />
      </svg>
      <Cell label={t.hud.kts} r={kts} unit="knots" />
      <Cell label={t.hud.hdg} r={hdg} unit="degrees" />
      <Cell label={t.hud.twa} r={twa} />
      <Cell label={t.hud.heel} r={heel} className="hidden sm:flex" />
      <Cell label={`${t.hud.wind} kt`} r={windKts} className="hidden sm:flex" />
      <Cell label={t.hud.fps} r={fps} className="hidden md:flex" />
    </div>
  );
}

function QualitySelect() {
  const t = useT();
  const q = useApp((s) => s.quality);
  return (
    <div role="radiogroup" aria-label={t.hud.quality} className="glass pointer-events-auto flex h-9 items-center rounded-full p-0.5">
      <span className="px-2.5 font-mono text-[10px] text-ink-muted">{t.hud.quality}</span>
      {(["low", "med", "high"] as Quality[]).map((v) => (
        <motion.button
          key={v}
          role="radio"
          aria-checked={q === v}
          type="button"
          whileTap={{ scale: 0.94 }}
          transition={glide}
          onClick={() => dispatch({ type: "SET_QUALITY", quality: v })}
          className={`relative h-8 rounded-full px-3 font-mono text-[11px] ${q === v ? "text-paper" : "text-ink-muted hover:text-ink"}`}
        >
          {q === v && <motion.span layoutId="q-pill" transition={glide} className="absolute inset-0 rounded-full bg-ink" />}
          <span className="relative">{t.hud.qualityLevels[v]}</span>
        </motion.button>
      ))}
    </div>
  );
}

/** Editorial camera presets: Perfil · Cubierta · Popa · Carta. */
export function CameraPresets() {
  const t = useT();
  const preset = useApp((s) => s.cameraPreset);
  const phase = useApp((s) => s.phase);
  if (phase !== "explore" && phase !== "inspecting") return null;
  const items: CameraPreset[] = ["profile", "deck", "stern", "chart"];
  return (
    <div role="radiogroup" aria-label={t.camera.label} className="glass pointer-events-auto fixed bottom-14 start-3 z-30 flex h-9 items-center rounded-full p-0.5 md:start-5">
      {items.map((p) => (
        <button
          key={p}
          type="button"
          role="radio"
          aria-checked={preset === p}
          onClick={() => portfolio.setCamera(p)}
          className={`relative h-8 rounded-full px-3 text-[12px] transition-colors duration-500 ${preset === p ? "text-paper" : "text-ink-muted hover:text-ink"}`}
        >
          {preset === p && <motion.span layoutId="cam-pill" transition={glide} className="absolute inset-0 rounded-full bg-ink" />}
          <span className="relative">{t.camera[p]}</span>
        </button>
      ))}
    </div>
  );
}

/** Watches FPS; offers low quality, then the editorial page, if the device struggles. */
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
        <motion.div role="alert" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} transition={glide}
          className="glass pointer-events-auto max-w-sm rounded-[3px] p-4 text-sm">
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
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 16, opacity: 0 }}
            transition={glide}
            onClick={() => dispatch({ type: "OPEN_INSPECTOR", zone: zone.id })}
            className="glass pointer-events-auto flex items-center gap-3 rounded-full py-1.5 pe-5 ps-1.5"
          >
            <span className="grid size-8 place-items-center rounded-full font-mono text-sm text-[#14191f]" style={{ background: zone.buoyColor }}>
              {zone.flag}
            </span>
            <span className="text-start">
              <span className="block font-display text-lg leading-tight">{t.zones[zone.id].title}</span>
              <span className="block font-mono text-[10px] text-ink-muted">{t.hud.arrive}</span>
            </span>
          </motion.button>
        )}
        {irons && !zone && (
          <motion.p key="irons" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="glass rounded-full px-4 py-2 font-mono text-xs text-kilo-ink">
            {t.hud.inIrons}
          </motion.p>
        )}
      </AnimatePresence>
      <p className="glass hidden max-w-3xl rounded-full px-4 py-1.5 text-center font-mono text-[10px] text-ink-muted lg:block">{t.hud.controls}</p>
    </div>
  );
}

/** Cala 3D instruments. The persistent top / bottom chrome (TelemetryBar) frames it. */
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
          className="pointer-events-none fixed inset-x-0 bottom-11 top-14 z-20 flex flex-col justify-between p-3 text-ink md:p-5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <Telemetry />
            <div className="flex flex-wrap items-center justify-end gap-2">
              <HudButton active={chartOpen} aria-expanded={chartOpen} aria-controls="chart-drawer" onClick={() => dispatch({ type: "TOGGLE_CHART" })} title={`${t.hud.chart} (C)`}>
                <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                  <path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15 M15 6v15" />
                </svg>
                {t.hud.chart}
              </HudButton>
              <div className="hidden lg:block"><QualitySelect /></div>
            </div>
          </div>
          <div className="flex flex-col items-center gap-3 pb-12">
            <PerfGuard />
            <Hints />
          </div>
          <nav aria-label={t.legal.title} className="pointer-events-auto absolute bottom-3 end-3 hidden gap-3 font-mono text-[10px] text-ink-muted md:flex md:end-5">
            <a href={legalHref("aviso-legal")} className="glass rounded-full px-2.5 py-1 hover:text-ink">{t.legal.notice}</a>
            <a href={legalHref("privacidad")} className="glass rounded-full px-2.5 py-1 hover:text-ink">{t.legal.privacy}</a>
            <a href={legalHref("cookies")} className="glass rounded-full px-2.5 py-1 hover:text-ink">{t.legal.cookies}</a>
          </nav>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
