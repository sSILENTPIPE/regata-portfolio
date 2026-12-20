"use client";
import { useId, useState } from "react";
import type { Dict } from "@/i18n";

/**
 * International Code of Signals, flag K (Kilo): vertically divided, yellow at the hoist,
 * blue at the fly, 3:2. Drawn in muted sunlit tones. The flag never mirrors in RTL:
 * a flag's hoist is physical, not a reading direction.
 */
export function FlagK({ t, className = "" }: { t: Dict; className?: string }) {
  const [tip, setTip] = useState(false);
  const id = useId();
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
        className="group relative outline-none focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-accent"
      >
        <svg viewBox="0 0 66 44" className="h-auto w-[132px] text-fg" aria-hidden>
          {/* halyard + toggle at the hoist */}
          <line x1="2" y1="0" x2="2" y2="44" stroke="currentColor" strokeOpacity=".35" strokeWidth=".6" />
          <g className="origin-left transition-transform duration-[900ms] ease-[var(--ease-sail)] group-hover:[transform:skewY(-1.2deg)]">
            <rect x="3" y="2" width="30" height="40" fill="#d6b36a" />
            <rect x="33" y="2" width="30" height="40" fill="#2a4870" />
            <rect x="3" y="2" width="60" height="40" fill="none" stroke="currentColor" strokeOpacity=".18" strokeWidth=".5" />
          </g>
        </svg>
        <span
          id={id}
          role="tooltip"
          className={`absolute start-0 top-full z-10 mt-2 w-max max-w-[240px] border border-line bg-bg px-3 py-2 font-mono text-[11px] leading-relaxed text-muted shadow-[0_1px_0_rgba(26,29,33,.04)] transition-all duration-500 ease-[var(--ease-sail)] ${
            tip ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-1 opacity-0"
          }`}
        >
          K · Kilo — {t.flag.meaning}
          <br />
          {t.flag.code}
        </span>
      </div>
      <figcaption className="text-xs text-muted">{t.flag.name}</figcaption>
    </figure>
  );
}
