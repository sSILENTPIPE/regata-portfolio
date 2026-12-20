"use client";
import { useEffect, useRef, useState } from "react";
import { usePortfolio } from "@/context/PortfolioStateContext";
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
        </symbol>
        <symbol id="chart-needle" viewBox="-100 -100 200 200">
          <path d="M0 -56 L5 0 L0 6 L-5 0 Z" fill="currentColor" />
          <circle r="2.2" fill="currentColor" />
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
      {rose && (
        <>
          <use href="#chart-rose" x="62%" y="8%" width="34%" height="34%" />
          <use href="#chart-needle" x="62%" y="8%" width="34%" height="34%" />
        </>
      )}
    </svg>
  );
}

/**
 * Hero vignette: the cala, drawn from the same height field as the 3D world, in a hairline
 * frame. With Sound & motion on, the layers follow the pointer with damped parallax (the
 * contours drift less than the compass, so the chart reads as layered paper) and the needle
 * swings a few degrees, like a compass on a moving deck. Transform only; idle when still.
 */
export function ChartVignette({ caption, coords }: { caption: string; coords: string }) {
  const host = useRef<HTMLElement>(null);
  const far = useRef<SVGSVGElement>(null);
  const near = useRef<HTMLDivElement>(null);
  const motion = usePortfolio((st) => st.soundAndMotion);

  useEffect(() => {
    const el = host.current;
    if (!el || motion === "off" || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const target = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
    let raf = 0, visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);
    const apply = () => {
      if (far.current) far.current.style.transform = `translate3d(${cur.x * -6}px, ${cur.y * -5}px, 0) scale(1.04)`;
      if (near.current) near.current.style.transform = `translate3d(${cur.x * 12}px, ${cur.y * 9}px, 0)`;
    };
    const tick = () => {
      raf = 0;
      cur.x += (target.x - cur.x) * 0.08;
      cur.y += (target.y - cur.y) * 0.08;
      apply();
      if (Math.abs(target.x - cur.x) + Math.abs(target.y - cur.y) > 0.001) raf = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => {
      if (!visible) return;
      target.x = (e.clientX / window.innerWidth) * 2 - 1;
      target.y = (e.clientY / window.innerHeight) * 2 - 1;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      io.disconnect();
      cancelAnimationFrame(raf);
      target.x = target.y = cur.x = cur.y = 0;
      apply();
    };
  }, [motion]);

  return (
    <figure ref={host} className="ed-plate relative aspect-[4/5] overflow-hidden border border-rule bg-chart md:aspect-auto md:h-full md:min-h-[420px]">
      <svg ref={far} aria-hidden focusable="false" className="absolute inset-0 size-full text-ink/35 will-change-transform">
        <use href="#chart-contours" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" />
      </svg>
      <div ref={near} aria-hidden className="absolute end-[8%] top-[7%] size-[30%] text-ink/55 will-change-transform">
        <svg focusable="false" className="absolute inset-0 size-full">
          <use href="#chart-rose" width="100%" height="100%" />
        </svg>
        <svg focusable="false" className="needle-swing absolute inset-0 size-full text-kilo-ink">
          <use href="#chart-needle" width="100%" height="100%" />
        </svg>
      </div>
      <div aria-hidden className="ed-scanlines absolute inset-0" />
      <figcaption className="absolute inset-x-0 bottom-0 z-[3] flex items-end justify-between gap-3 border-t border-rule bg-paper px-4 py-3 font-mono text-[10px] text-ink-muted">
        <span className="caps">{caption}</span>
        <span className="shrink-0 whitespace-nowrap tabular-nums text-ink" dir="ltr">{coords}</span>
      </figcaption>
    </figure>
  );
}
