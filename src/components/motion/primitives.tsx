import type { ReactNode } from "react";

/**
 * Dual-layer text roll: on hover / focus of the nearest link or button the label slides up out
 * of its mask while an identical copy rolls in from below. CSS only (globals.css › .roll), so
 * it costs nothing at rest and is skipped when Sound & motion is off. The copy is aria-hidden.
 */
export function Roll({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span className={`roll ${className}`}>
      <span>{children}</span>
      <span aria-hidden>{children}</span>
    </span>
  );
}

const DIGITS = "0123456789".split("");

/**
 * Odometer: each digit is a column of 0–9 behind a 1em window, moved with a transform so a
 * change rolls like a ship's log. Screen readers get the plain value.
 */
export function Odometer({ value, className = "" }: { value: string; className?: string }) {
  return (
    <span className={className}>
      <span className="sr-only">{value}</span>
      <span aria-hidden className="inline-flex">
        {value.split("").map((c, i) =>
          /\d/.test(c) ? (
            <span key={i} className="odo">
              <span className="odo-strip" style={{ transform: `translateY(${-Number(c) * 10}%)` }}>
                {DIGITS.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          ) : (
            <span key={i}>{c}</span>
          ),
        )}
      </span>
    </span>
  );
}
