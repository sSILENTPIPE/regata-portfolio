"use client";
import { useId, useState } from "react";
import type { Dict } from "@/i18n";

const STRIPS = 12;
const W = 60, H = 40, X0 = 4, Y0 = 2;

/**
 * International Code of Signals, flag K (Kilo): yellow at the hoist, blue at the fly, 3:2.
 * Drawn as 12 vertical strips so a hover can ripple the cloth, amplitude growing toward
 * the fly the way a real flag moves (CSS, see .flag-wave in globals.css). The wave only
 * runs while Sound & motion is on. The flag never mirrors in RTL: a flag's hoist is
 * physical, not a reading direction.
 */
export function FlagK({ t, className = "" }: { t: Dict; className?: string }) {
  const [tip, setTip] = useState(false);
  const id = useId();
  const sw = W / STRIPS;
  return (
    <figure className={`relative inline-flex flex-col items-start gap-3 ${className}`}>
      <div
        tabIndex={0}
        role="img"
        aria-label={`${t.flag.name}: ${t.flag.meaning}`}
        aria-describedby={id}
        onMouseEnter={() => setTip(true)}
        onMouseLeave={() => setTip(false)}
        onFocus={() => setTip(true)}
        onBlur={() => setTip(false)}
        className="flag-wave relative"
      >
        <svg viewBox="0 0 66 44" className="h-auto w-[132px] overflow-visible text-ink" aria-hidden shapeRendering="crispEdges">
          {/* halyard and toggle at the hoist */}
          <line x1="2" y1="-2" x2="2" y2="46" stroke="currentColor" strokeOpacity=".4" strokeWidth=".6" />
          <circle cx="2" cy={Y0} r=".9" fill="currentColor" fillOpacity=".6" />
          {Array.from({ length: STRIPS }).map((_, i) => (
            <rect
              key={i}
              className="flag-strip"
              style={{ ["--i" as string]: i, ["--amp" as string]: (0.35 + (i / STRIPS) * 1.6).toFixed(2) }}
              x={X0 + i * sw - 0.02}
              y={Y0}
              width={sw + 0.06}
              height={H}
              fill={i < STRIPS / 2 ? "#D8AE45" : "#24466E"}
            />
          ))}
          <rect x={X0} y={Y0} width={W} height={H} fill="none" stroke="currentColor" strokeOpacity=".16" strokeWidth=".4" />
        </svg>
        <span
          id={id}
          role="tooltip"
          className={`absolute start-0 top-full z-10 mt-2 w-max max-w-[260px] border border-rule bg-paper px-3 py-2 font-mono text-[11px] leading-relaxed text-ink-muted transition-all duration-500 ease-[var(--ease-sail)] ${
            tip ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-1 opacity-0"
          }`}
        >
          <span className="text-kilo-ink">K · Kilo</span> — {t.flag.meaning}
          <br />
          {t.flag.code}
        </span>
      </div>
      <figcaption className="text-xs text-ink-muted">{t.flag.name}</figcaption>
    </figure>
  );
}
