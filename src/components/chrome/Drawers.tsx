"use client";
import { projects } from "@/data/profile";
import { useT } from "@/i18n";
import { activeProject, portfolio, usePortfolio } from "@/context/PortfolioStateContext";
import { Drawer } from "./Drawer";
import { ProjectDetail } from "../work/ProjectDetail";
import { ApproachContent, Contact } from "../ZoneContent";

const num = (n: number) => String(n).padStart(3, "0");

/** The three slide-over drawers. Only one is open at a time (store: activeDrawer). */
export function Drawers() {
  const t = useT();
  const drawer = usePortfolio((s) => s.activeDrawer);
  const project = usePortfolio(activeProject);
  const i = projects.findIndex((p) => p.id === project.id);
  const single = projects.length < 2;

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
        <ProjectDetail p={project} t={t} />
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
