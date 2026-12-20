"use client";
import { useEffect, useState } from "react";
import { heightAt } from "@/scene/height";

/**
 * Nautical-chart artwork, drawn from the same height field as the 3D cove:
 * bathymetric contours (marching squares), the coastline, and a hairline compass rose
 * with rhumb lines. Defined once as SVG <symbol>s and reused with <use>, computed on the
 * client after first paint so it never delays reading.
 */
const W = 1000, H = 1000;
const X0 = -190, X1 = 190, Z0 = -210, Z1 = 170;
const LEVELS = [-7, -4, -1.5, 0, 12, 28];
const N = 72;

function contours() {
  const g: number[][] = [];
  for (let j = 0; j <= N; j++) {
    g.push([]);
    for (let i = 0; i <= N; i++) g[j].push(heightAt(X0 + ((X1 - X0) * i) / N, Z0 + ((Z1 - Z0) * j) / N));
  }
  const px = (i: number) => ((i / N) * W).toFixed(1);
  const pz = (j: number) => ((j / N) * H).toFixed(1);
  const out: Record<number, string[]> = {};
  for (const lv of LEVELS) {
    const segs: string[] = [];
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const a = g[j][i], b = g[j][i + 1], c = g[j + 1][i + 1], d = g[j + 1][i];
        const pts: string[] = [];
        const edge = (v1: number, v2: number, x1: number, y1: number, x2: number, y2: number) => {
          if ((v1 < lv) !== (v2 < lv)) {
            const t = (lv - v1) / (v2 - v1);
            pts.push(`${px(x1 + (x2 - x1) * t)} ${pz(y1 + (y2 - y1) * t)}`);
          }
        };
        edge(a, b, i, j, i + 1, j);
        edge(b, c, i + 1, j, i + 1, j + 1);
        edge(c, d, i + 1, j + 1, i, j + 1);
        edge(d, a, i, j + 1, i, j);
        for (let k = 0; k + 1 < pts.length; k += 2) segs.push(`M${pts[k]}L${pts[k + 1]}`);
      }
    out[lv] = segs;
  }
  return out;
}

export function ChartDefs() {
  const [paths, setPaths] = useState<Record<number, string[]> | null>(null);
  useEffect(() => {
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback;
    const run = () => setPaths(contours());
    if (idle) idle(run);
    else setTimeout(run, 200);
  }, []);
  return (
    <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
      <defs>
        <symbol id="chart-contours" viewBox={`0 0 ${W} ${H}`}>
          {paths &&
            LEVELS.map((lv) => (
              <path
                key={lv}
                d={paths[lv].join("")}
                fill="none"
                stroke="currentColor"
                strokeWidth={lv === 0 ? 1.6 : 0.8}
                strokeDasharray={lv < -3 ? "5 4" : undefined}
                vectorEffect="non-scaling-stroke"
              />
            ))}
        </symbol>
        <symbol id="chart-rose" viewBox="-100 -100 200 200">
          {Array.from({ length: 32 }).map((_, i) => (
            <line key={i} x1="0" y1="0" x2="0" y2="-100" stroke="currentColor" strokeWidth="0.6" vectorEffect="non-scaling-stroke"
              transform={`rotate(${i * 11.25})`} opacity={i % 4 === 0 ? 1 : 0.5} />
          ))}
          <circle r="62" fill="none" stroke="currentColor" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
          <circle r="58" fill="none" stroke="currentColor" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
          {Array.from({ length: 72 }).map((_, i) => (
            <line key={i} x1="0" y1="-58" x2="0" y2={i % 2 ? -61 : -62} stroke="currentColor" strokeWidth="0.5" vectorEffect="non-scaling-stroke"
              transform={`rotate(${i * 5})`} />
          ))}
          <path d="M0 -56 L5 0 L0 6 L-5 0 Z" fill="currentColor" />
        </symbol>
      </defs>
    </svg>
  );
}

/** Ultra-faint chart behind a section break (3–5% opacity). */
export function ChartBackdrop({ rose = false, className = "" }: { rose?: boolean; className?: string }) {
  return (
    <svg aria-hidden focusable="false" className={`pointer-events-none absolute inset-0 -z-10 size-full text-ink opacity-[0.045] ${className}`}>
      <use href="#chart-contours" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" />
      {rose && <use href="#chart-rose" x="62%" y="8%" width="34%" height="34%" />}
    </svg>
  );
}

/** Hero vignette: shown in the portrait slot until a real portrait is added. */
export function ChartVignette({ caption, coords }: { caption: string; coords: string }) {
  return (
    <figure className="relative aspect-[4/5] overflow-hidden rounded-[3px] border border-line bg-[#f2efe7]">
      <svg aria-hidden focusable="false" className="absolute inset-0 size-full text-aegean/45">
        <use href="#chart-contours" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" />
      </svg>
      <svg aria-hidden focusable="false" className="absolute end-[8%] top-[7%] size-[30%] text-ink/55">
        <use href="#chart-rose" width="100%" height="100%" />
      </svg>
      <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 border-t border-line bg-sail/85 px-4 py-3 text-xs text-slate backdrop-blur-[2px]">
        <span>{caption}</span>
        <span className="font-mono tabular-nums" dir="ltr">{coords}</span>
      </figcaption>
    </figure>
  );
}
