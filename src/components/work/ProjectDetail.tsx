import { projects, type Project } from "@/data/profile";
import type { Dict } from "@/i18n";
import { Showcase } from "./Showcase";

const num = (n: number) => String(n).padStart(3, "0");

/** Body of the Project info drawer: frames, summary, scope / outcome and the live link. */
export function ProjectDetail({ p, t }: { p: Project; t: Dict }) {
  const copy = t.case[p.copyKey];
  const i = projects.findIndex((x) => x.id === p.id);
  return (
    <article data-stagger className="@container space-y-10">
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono text-[11px] text-ink-muted">
        <span className="tabular-nums text-kilo-ink">{num(i + 1)} / {num(projects.length)}</span>
        <span dir="auto">{copy.sector}</span>
        <span aria-hidden>·</span>
        <span className="tabular-nums">{p.year}</span>
        <span aria-hidden>·</span>
        <span dir="auto">{copy.discipline}</span>
      </p>
      <Showcase p={p} t={t} compact />
      <p className="max-w-[48ch] text-[17px] leading-relaxed text-ink" dir="auto">{copy.summary}</p>
      <div className="grid gap-8 border-t border-rule pt-6 @md:grid-cols-2">
        <section>
          <h3 className="text-xs text-ink-muted">{t.case.scope}</h3>
          <ul className="mt-3">
            {p.roles.map((r) => (
              <li key={r} className="border-b border-rule py-2 text-[15px]" dir="auto">{t.case.roles[r]}</li>
            ))}
          </ul>
        </section>
        <section>
          <h3 className="text-xs text-ink-muted">{t.drawer.outcome}</h3>
          <ul className="mt-3">
            {copy.points.map((pt) => (
              <li key={pt} className="border-b border-rule py-2 text-[15px]" dir="auto">{pt}</li>
            ))}
          </ul>
        </section>
      </div>
      <a
        href={p.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group inline-flex h-12 items-center gap-3 bg-navy px-6 text-[15px] text-paper transition-colors duration-500 ease-[var(--ease-sail)] hover:bg-ink"
      >
        <span className="text-xs opacity-80">{t.drawer.live}</span>
        <span dir="ltr">{p.urlDisplay} ↗</span>
      </a>
    </article>
  );
}
