"use client";
import { useState } from "react";
import { caseStudies, labBench, profile, workflow, type ZoneId } from "@/data/profile";
import type { Dict } from "@/i18n";

/**
 * Content for each zone. Rendered by BOTH the 3D inspector and the editorial
 * fallback, which guarantees there is no content loss between modes.
 */
export function ZoneContent({ zone, t, headingLevel = 2 }: { zone: ZoneId; t: Dict; headingLevel?: 2 | 3 }) {
  const z = t.zones[zone];
  const H = (headingLevel === 2 ? "h2" : "h3") as "h2";
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p dir="auto" className="font-mono text-xs uppercase tracking-[0.18em] text-accent">{z.kicker}</p>
        <H dir="auto" className="font-display text-4xl leading-[1.02] md:text-5xl text-balance">{z.title}</H>
        <p dir="auto" className="text-lg text-fg/80 text-pretty">{z.lead}</p>
      </header>
      {z.body.map((p, i) => (
        <p key={i} dir="auto" className="text-fg/75 leading-relaxed text-pretty">
          {p}
        </p>
      ))}
      {zone === "start" && <Sailing t={t} />}
      {zone === "marina" && <Cases t={t} />}
      {zone === "chart" && <Workflow t={t} />}
      {zone === "lab" && <Lab t={t} />}
      {zone === "signals" && <Contact t={t} />}
    </div>
  );
}

function Sailing({ t }: { t: Dict }) {
  return (
    <section className="rounded-2xl border border-fg/10 bg-fg/[0.04] p-5">
      <h3 className="font-mono text-xs uppercase tracking-[0.18em] text-fg/70">{t.sailing.title}</h3>
      <p dir="auto" className="mt-2 text-fg/80 leading-relaxed">{t.sailing.body}</p>
      <p className="mt-3 font-mono text-xs text-fg/65">{profile.sailing.club} · {profile.sailing.location}</p>
    </section>
  );
}

function Cases({ t }: { t: Dict }) {
  return (
    <div className="space-y-4">
      {caseStudies.map((c) => (
        <article key={c.id} className="overflow-hidden rounded-2xl border border-fg/10 bg-fg/[0.04]">
          {/* Placeholder frame: swap for a real screenshot at /public/cases/rafa.webp (see README) */}
          <div className="relative aspect-[16/9] bg-gradient-to-br from-flare/80 via-signal/60 to-sea/70">
            <div className="absolute inset-x-6 top-6 h-5 rounded-full bg-ink/25" />
            <div className="absolute bottom-6 start-6 font-display text-3xl text-ink">{c.client}</div>
            <div className="absolute bottom-6 end-6 font-mono text-xs text-ink/70">{c.urlDisplay}</div>
          </div>
          <div className="space-y-4 p-5">
            <p dir="auto" className="text-fg/80 leading-relaxed">{t.case[c.id as "rafa"].summary}</p>
            <ul className="flex flex-wrap gap-2">
              {c.roles.map((r) => (
                <li key={r} className="rounded-full border border-fg/15 px-3 py-1 font-mono text-xs">
                  {t.case.roles[r]}
                </li>
              ))}
            </ul>
            <dl className="grid grid-cols-3 gap-3 text-sm">
              {(["year", "results", "testimonial"] as const).map((k) => (
                <div key={k} className="rounded-lg border border-dashed border-fg/20 p-3">
                  <dt className="font-mono text-[10px] uppercase tracking-widest text-fg/65">{t.case[`${k}Label`]}</dt>
                  <dd className="mt-1 text-fg/70">{c.pending[k] ? t.common.pending : ""}</dd>
                </div>
              ))}
            </dl>
            <p className="text-xs text-fg/65">{t.case.pendingNote}</p>
            <a
              href={c.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-fg px-4 py-2 text-sm font-medium text-bg transition hover:bg-accent hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {t.common.visitSite} <span aria-hidden>↗</span>
            </a>
          </div>
        </article>
      ))}
    </div>
  );
}

function Workflow({ t }: { t: Dict }) {
  return (
    <ol className="relative space-y-4 ps-8 before:absolute before:inset-y-2 before:start-3 before:w-px before:bg-fg/20">
      {workflow.map((s, i) => (
        <li key={s.key} className="relative">
          <span className="absolute -start-8 top-0.5 grid size-6 place-items-center rounded-full bg-sea font-mono text-xs text-ink tabular-nums">
            {i + 1}
          </span>
          <h3 className="font-display text-2xl">{s.label}</h3>
          <p dir="auto" className="text-fg/70">{t.workflow[s.key]}</p>
        </li>
      ))}
    </ol>
  );
}

function Lab({ t }: { t: Dict }) {
  const Group = ({ title, items }: { title: string; items: string[] }) => (
    <div>
      <h3 className="font-mono text-xs uppercase tracking-[0.18em] text-fg/70">{title}</h3>
      <ul className="mt-2 flex flex-wrap gap-2">
        {items.map((i) => (
          <li key={i} className="rounded-md bg-fg/[0.06] px-2.5 py-1 font-mono text-xs">
            {i}
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <div className="space-y-5">
      <Group title={t.lab.webTitle} items={labBench.web} />
      <Group title={t.lab.designTitle} items={labBench.design} />
      <Group title={t.lab.studiesTitle} items={labBench.studies} />
      <div className="rounded-2xl border border-lab/40 bg-lab/10 p-5">
        <h3 className="font-mono text-xs uppercase tracking-[0.18em] text-accent">{t.lab.goalTitle}</h3>
        <p dir="auto" className="mt-2 text-fg/85">{t.lab.goal}</p>
      </div>
      <div className="rounded-2xl border border-dashed border-fg/20 p-5">
        <h3 className="font-mono text-xs uppercase tracking-[0.18em] text-fg/70">{t.lab.projectsTitle}</h3>
        {labBench.electronicsProjects.length === 0 ? (
          <p dir="auto" className="mt-2 text-sm text-fg/65">{t.lab.projectsPending}</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {labBench.electronicsProjects.map((p) => (
              <li key={p.title}>
                <strong>{p.title}</strong> · {p.note}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Contact({ t }: { t: Dict }) {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (v: string) => {
    try {
      await navigator.clipboard.writeText(v);
      setCopied(v);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      /* clipboard blocked: the link still works */
    }
  };
  const rows = [
    { label: t.contact.email, value: profile.contact.email, href: `mailto:${profile.contact.email}` },
    { label: t.contact.phone, value: profile.contact.phoneDisplay, href: `tel:${profile.contact.phoneE164}` },
    { label: t.contact.whatsapp, value: profile.contact.phoneDisplay, href: profile.contact.whatsapp },
  ];
  return (
    <div className="space-y-5">
      <ul className="divide-y divide-fg/10 rounded-2xl border border-fg/10">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-widest text-fg/65">{r.label}</p>
              <a href={r.href} className="block truncate text-lg hover:text-accent focus-visible:outline-2 focus-visible:outline-accent" dir="ltr"
                {...(r.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                {r.value}
              </a>
            </div>
            <button
              type="button"
              onClick={() => copy(r.value)}
              className="shrink-0 rounded-full border border-fg/20 px-3 py-1 font-mono text-xs hover:border-accent hover:text-accent"
            >
              {copied === r.value ? t.contact.copied : t.contact.copy}
            </button>
          </li>
        ))}
      </ul>
      <div>
        <h3 className="font-mono text-xs uppercase tracking-[0.18em] text-fg/70">{t.contact.languagesTitle}</h3>
        <ul className="mt-2 flex flex-wrap gap-2">
          {profile.languages.map((l) => (
            <li key={l.code} lang={l.code} dir={l.dir} className="rounded-full border border-fg/15 px-3 py-1 text-sm">
              {l.native}
            </li>
          ))}
        </ul>
      </div>
      <a
        href={`mailto:${profile.contact.email}`}
        className="inline-flex items-center gap-2 rounded-full bg-signal px-5 py-3 font-medium text-ink transition hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg"
      >
        {t.contact.cta} <span aria-hidden className="rtl:-scale-x-100">→</span>
      </a>
    </div>
  );
}
