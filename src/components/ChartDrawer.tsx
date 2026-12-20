"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef } from "react";
import { dispatch, onTelemetry, useApp } from "@/state/machine";
import { useT, dirOf } from "@/i18n";
import { zones } from "@/data/profile";
import { heightAt } from "@/scene/height";
import { spring } from "./ui";

const SPAN = 300; // metres shown on the chart, centred on the cove
const toChart = (x: number, z: number) => [((x + SPAN / 2) / SPAN) * 100, ((z + SPAN / 2 - 10) / SPAN) * 100] as const;

/** Nautical chart drawer: live boat position, zone list with logbook ticks, every entry drives the store. */
export function ChartDrawer() {
  const t = useT();
  const open = useApp((s) => s.chartOpen);
  const visited = useApp((s) => s.visited);
  const locale = useApp((s) => s.locale);
  const canvas = useRef<HTMLCanvasElement>(null);
  const boat = useRef<SVGGElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  const rtl = dirOf(locale) === "rtl";

  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => first.current?.focus());
    const c = canvas.current;
    if (c && !c.dataset.drawn) {
      const g = c.getContext("2d")!;
      const N = 150;
      c.width = c.height = N;
      const img = g.createImageData(N, N);
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const x = (i / N) * SPAN - SPAN / 2, z = (j / N) * SPAN - SPAN / 2 + 10;
          const h = heightAt(x, z);
          const k = (j * N + i) * 4;
          const contour = Math.abs(h % 5) < 0.6 && h > 0;
          const [r, gg, b] = h > 0 ? (contour ? [184, 160, 116] : [232, 219, 186]) : h > -3 ? [196, 226, 226] : [228, 240, 240];
          img.data.set([r, gg, b, 255], k);
        }
      g.putImageData(img, 0, 0);
      c.dataset.drawn = "1";
    }
    return onTelemetry((v) => {
      const [cx, cy] = toChart(v.x, v.z);
      boat.current?.setAttribute("transform", `translate(${cx} ${cy}) rotate(${v.hdg})`);
    });
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          id="chart-drawer"
          key="chart"
          role="dialog"
          aria-modal="false"
          aria-label={t.hud.chart}
          className="fixed inset-y-0 start-0 z-30 flex w-full max-w-[420px] flex-col gap-4 overflow-y-auto bg-[#f3ecd9] p-5 text-ink shadow-2xl"
          initial={{ x: rtl ? "100%" : "-100%" }}
          animate={{ x: 0 }}
          exit={{ x: rtl ? "100%" : "-100%" }}
          transition={{ type: "spring", stiffness: 260, damping: 32 }}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-3xl">{t.hud.chart}</h2>
            <button type="button" onClick={() => dispatch({ type: "TOGGLE_CHART", open: false })} className="rounded-full border border-ink/20 px-3 py-1 font-mono text-xs hover:bg-ink hover:text-paper">
              {t.common.close} ✕
            </button>
          </div>
          <div className="relative aspect-square overflow-hidden rounded-xl border border-ink/20">
            <canvas ref={canvas} className="absolute inset-0 size-full [image-rendering:pixelated]" aria-hidden />
            <svg viewBox="0 0 100 100" className="absolute inset-0 size-full">
              {zones.map((z) => {
                const [x, y] = toChart(...z.position);
                return (
                  <g key={z.id} className="cursor-pointer" onClick={() => dispatch({ type: "AUTOPILOT", zone: z.id })}>
                    <circle cx={x} cy={y} r={(z.radius / SPAN) * 100} fill={z.buoyColor} fillOpacity=".18" stroke={z.buoyColor} strokeWidth=".4" strokeDasharray="1 1" />
                    <circle cx={x} cy={y} r="1.6" fill={z.buoyColor} stroke="#0a1926" strokeWidth=".4" />
                    <text x={x + 3} y={y + 1} className="fill-ink font-mono text-[3px]">{`${z.flag} 0${z.index}`}</text>
                  </g>
                );
              })}
              <g ref={boat}>
                <path d="M0 -3 L1.6 2 L0 1.2 L-1.6 2 Z" fill="#e4572e" stroke="#0a1926" strokeWidth=".3" />
              </g>
              <text x="50" y="6" textAnchor="middle" className="fill-ink/60 font-mono text-[3px]">N ↑</text>
            </svg>
          </div>
          <ol className="space-y-2">
            {zones.map((z, i) => (
              <li key={z.id}>
                <motion.div whileHover={{ x: rtl ? -4 : 4 }} transition={spring} className="flex items-stretch gap-2">
                  <button
                    ref={i === 0 ? first : undefined}
                    type="button"
                    onClick={() => dispatch({ type: "AUTOPILOT", zone: z.id })}
                    className="flex flex-1 items-center gap-3 rounded-xl border border-ink/15 bg-white/50 p-3 text-start hover:border-ink focus-visible:outline-2 focus-visible:outline-ink"
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-full font-mono text-sm" style={{ background: z.buoyColor }}>{z.flag}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-mono text-[10px] uppercase tracking-widest text-ink/60">{`0${z.index} · ${t.zones[z.id].chapter}`}</span>
                      <span className="block truncate font-display text-xl">{t.zones[z.id].title}</span>
                    </span>
                    {visited.includes(z.id) && <span className="font-mono text-[10px] text-ink/50" title={t.hud.visited}>✓</span>}
                    <kbd className="rounded border border-ink/20 px-1.5 font-mono text-[10px] text-ink/60">{z.index}</kbd>
                  </button>
                  <button
                    type="button"
                    aria-label={`${t.common.open}: ${t.zones[z.id].title}`}
                    onClick={() => { dispatch({ type: "TOGGLE_CHART", open: false }); dispatch({ type: "OPEN_INSPECTOR", zone: z.id }); }}
                    className="rounded-xl border border-ink/15 px-3 font-mono text-xs hover:bg-ink hover:text-paper"
                  >
                    {t.common.open}
                  </button>
                </motion.div>
              </li>
            ))}
          </ol>
          <p className="font-mono text-[10px] text-ink/50">{t.hud.autopilot}: 1–5 · {t.hud.chart}: C · Esc</p>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
