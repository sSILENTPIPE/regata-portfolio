"use client";
import { useEffect, useRef } from "react";

const fmt = () =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Madrid",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZoneName: "short",
  });

/**
 * Live local time in Mallorca (Europe/Madrid, CET / CEST). It ticks by writing straight
 * into its own text node once a second, so nothing else in the app re-renders.
 * Server HTML shows a neutral placeholder; the first client tick fills it in.
 */
export function MallorcaClock({ label, className = "" }: { label: string; className?: string }) {
  const out = useRef<HTMLTimeElement>(null);
  useEffect(() => {
    const f = fmt();
    let id = 0;
    const tick = () => {
      const now = new Date();
      const parts = f.formatToParts(now);
      const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
      const tz = get("timeZoneName").replace("GMT+1", "CET").replace("GMT+2", "CEST");
      if (out.current) {
        out.current.textContent = `${get("hour")}:${get("minute")}:${get("second")} ${tz}`;
        out.current.dateTime = now.toISOString();
      }
      // align the next tick to the top of the second
      id = window.setTimeout(tick, 1000 - (now.getMilliseconds() % 1000) + 5);
    };
    tick();
    return () => clearTimeout(id);
  }, []);
  return (
    <span className={`font-mono text-[11px] tabular-nums text-ink-muted ${className}`} dir="ltr">
      <span className="sr-only">{label}: </span>
      <time ref={out} suppressHydrationWarning aria-live="off">
        --:--:-- CET
      </time>
    </span>
  );
}
