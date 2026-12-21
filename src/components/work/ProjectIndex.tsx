"use client";
import { useRef, useState } from "react";
import { projects } from "@/data/profile";
import type { Dict } from "@/i18n";
import { activeProject, portfolio, usePortfolio } from "@/context/PortfolioStateContext";
import { Showcase } from "./Showcase";
import { Roll } from "@/components/motion/primitives";

const num = (n: number) => String(n).padStart(3, "0");

/**
 * Scannable hairline index: No. / Project / Sector / Year / Role. Hovering or focusing a row
 * wipes its preview in (clip-path inset 100% → 0, scale 1.06 → 1); Enter / click opens the
 * Project info drawer. On touch screens, with no hover, the preview is simply shown.
 * ArrowUp/Down and ArrowLeft/Right move between rows, mirrored under RTL.
 */
export function ProjectIndex({ t }: { t: Dict }) {
  const activeId = usePortfolio((s) => s.activeProjectId);
  const current = usePortfolio(activeProject);
  const rtl = usePortfolio((s) => s.locale === "ar");
  const list = useRef<HTMLOListElement>(null);
  const [revealed, setRevealed] = useState(false);

  const focusRow = (i: number) => {
    const p = projects[(i + projects.length) % projects.length];
    portfolio.setProject(p.id);
    list.current?.querySelector<HTMLButtonElement>(`[data-project="${p.id}"]`)?.focus();
  };
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const fwd = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    if (e.key === "ArrowDown" || e.key === fwd) (e.preventDefault(), focusRow(i + 1));
    else if (e.key === "ArrowUp" || e.key === back) (e.preventDefault(), focusRow(i - 1));
  };

  return (
    <div className="grid gap-12 @4xl:grid-cols-12 @4xl:gap-14">
      <div className="@4xl:col-span-7">
        <h3 className="sr-only">{t.index.title}</h3>
        <div aria-hidden className="caps hidden grid-cols-[5.5rem_1fr_9rem_3.5rem] gap-4 pb-3 font-mono text-[10px] text-ink-muted @2xl:grid">
          <span className="ps-3"><bdi dir="ltr">No.</bdi></span>
          <span>{t.index.project}</span>
          <span>{t.index.sector}</span>
          <span className="text-end">{t.index.year}</span>
        </div>
        <ol
          ref={list}
          className="border-t border-rule"
          onPointerLeave={() => setRevealed(false)}
          onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setRevealed(false)}
        >
          {projects.map((p, i) => {
            const on = p.id === activeId;
            const copy = t.case[p.copyKey];
            return (
              <li key={p.id} className="border-b border-rule">
                <button
                  type="button"
                  data-project={p.id}
                  aria-label={`${p.client}: ${t.index.open}`}
                  onPointerEnter={() => (portfolio.setProject(p.id), setRevealed(true))}
                  onFocus={() => (portfolio.setProject(p.id), setRevealed(true))}
                  onKeyDown={(e) => onKey(e, i)}
                  onClick={(e) => portfolio.openDrawer("project", { projectId: p.id, trigger: e.currentTarget })}
                  className="group relative grid w-full grid-cols-[5.5rem_1fr] items-baseline gap-x-4 gap-y-1 py-6 text-start @2xl:grid-cols-[5.5rem_1fr_9rem_3.5rem]"
                >
                  <span aria-hidden className={`absolute inset-y-0 start-0 w-px origin-top bg-kilo transition-transform duration-700 ease-[var(--ease-sail)] ${on ? "scale-y-100" : "scale-y-0"}`} />
                  <span className="ps-3 font-mono text-xs text-ink-muted tabular-nums">
                    {num(i + 1)} <span className="text-ink-muted/60">/ {num(projects.length)}</span>
                  </span>
                  <span className="min-w-0">
                    <span className="block font-display text-[clamp(1.6rem,2.6vw,2.2rem)] leading-tight text-ink transition-transform duration-700 ease-[var(--ease-sail)] group-hover:translate-x-1.5 rtl:group-hover:-translate-x-1.5">
                      {p.client}
                    </span>
                    <span className="mt-1 block font-mono text-[11px] text-ink-muted" dir="auto">
                      {p.roles.map((r) => t.case.roles[r]).join(" · ")}
                    </span>
                  </span>
                  <span className="col-start-2 text-sm text-ink-muted @2xl:col-start-auto" dir="auto">{copy.sector}</span>
                  <span className="col-start-2 font-mono text-xs text-ink-muted tabular-nums @2xl:col-start-auto @2xl:text-end">{p.year}</span>
                  <span className="col-start-2 mt-2 inline-flex items-center gap-1.5 text-[13px] text-navy @2xl:col-end-5">
                    <Roll>{t.index.open}</Roll>
                    <span aria-hidden className="rtl:-scale-x-100">→</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      <figure className="overflow-hidden @4xl:col-span-5" aria-hidden>
        <div className={`wipe origin-top ${revealed ? "is-open" : ""}`}>
          <Showcase p={current} t={t} compact />
        </div>
      </figure>
    </div>
  );
}
