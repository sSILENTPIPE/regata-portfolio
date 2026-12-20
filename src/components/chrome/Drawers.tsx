"use client";
import { useRef, type ReactNode } from "react";
import { projects } from "@/data/profile";
import { useT } from "@/i18n";
import { activeProject, portfolio, usePortfolio } from "@/context/PortfolioStateContext";
import { Drawer } from "./Drawer";
import { ProjectDetail } from "../work/ProjectDetail";
import { ApproachContent, Contact } from "../ZoneContent";

const num = (n: number) => String(n).padStart(3, "0");

/**
 * Drag / swipe between projects. The content gives a little under the pointer (a third of
 * the drag, transform only) and springs back on release; past 64 px it changes project.
 * Inline-start drag = next in LTR, mirrored in RTL. Text selection still works on a click.
 */
function SwipeArea({ children, rtl, still }: { children: ReactNode; rtl: boolean; still: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; id: number; moved: boolean } | null>(null);
  const set = (dx: number, settle: boolean) => {
    if (!el.current) return;
    el.current.style.transition = settle && !still ? "transform 0.45s cubic-bezier(0.22,1,0.36,1)" : "none";
    el.current.style.transform = dx ? `translate3d(${dx}px,0,0)` : "";
  };
  return (
    <div
      ref={el}
      className="cursor-grab touch-pan-y active:cursor-grabbing"
      onPointerDown={(e) => {
        if (e.button !== 0 || (e.target as HTMLElement).closest("a,button,input,textarea,select")) return;
        drag.current = { x: e.clientX, id: e.pointerId, moved: false };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const dx = e.clientX - d.x;
        if (!d.moved && Math.abs(dx) > 6) {
          d.moved = true;
          el.current?.setPointerCapture(e.pointerId);
        }
        if (d.moved) set(still ? 0 : dx / 3, false);
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        drag.current = null;
        if (!d?.moved) return;
        const dx = e.clientX - d.x;
        set(0, true);
        if (Math.abs(dx) > 64) portfolio.cycleProject((dx < 0) !== rtl ? 1 : -1);
      }}
      onPointerCancel={() => ((drag.current = null), set(0, true))}
    >
      {children}
    </div>
  );
}

/** The three slide-over drawers. Only one is open at a time (store: activeDrawer). */
export function Drawers() {
  const t = useT();
  const drawer = usePortfolio((s) => s.activeDrawer);
  const project = usePortfolio(activeProject);
  const i = projects.findIndex((p) => p.id === project.id);
  const single = projects.length < 2;
  const rtl = usePortfolio((s) => s.locale === "ar");
  const still = usePortfolio((s) => s.soundAndMotion === "off");

  return (
    <>
      <Drawer
        id="project"
        open={drawer === "project"}
        kicker={<span className="tabular-nums">{t.drawer.project} · {num(i + 1)} / {num(projects.length)}</span>}
        title={project.client}
        footer={
          <div className="flex items-center justify-between gap-4">
            <div className="flex gap-2" role="group" aria-label={t.index.title}>
              <button
                type="button"
                disabled={single}
                onClick={() => portfolio.cycleProject(-1)}
                className="inline-flex h-9 items-center gap-2 border border-rule px-3 text-[13px] text-ink transition-colors hover:border-ink/40 disabled:opacity-40"
              >
                <span aria-hidden className="rtl:-scale-x-100">←</span> {t.drawer.prev}
              </button>
              <button
                type="button"
                disabled={single}
                onClick={() => portfolio.cycleProject(1)}
                className="inline-flex h-9 items-center gap-2 border border-rule px-3 text-[13px] text-ink transition-colors hover:border-ink/40 disabled:opacity-40"
              >
                {t.drawer.next} <span aria-hidden className="rtl:-scale-x-100">→</span>
              </button>
            </div>
            <p className="hidden font-mono text-[10px] text-ink-muted sm:block">{t.drawer.keys}</p>
          </div>
        }
      >
        <SwipeArea rtl={rtl} still={still}>
          <ProjectDetail p={project} t={t} />
        </SwipeArea>
      </Drawer>

      <Drawer id="approach" open={drawer === "approach"} kicker="03 · 04" title={t.drawer.approach}>
        <ApproachContent t={t} />
      </Drawer>

      <Drawer id="contacts" open={drawer === "contacts"} kicker={`05 · ${t.zones.signals.chapter}`} title={t.drawer.contacts}>
        <div className="@container">
          <Contact t={t} compact />
        </div>
      </Drawer>
    </>
  );
}
