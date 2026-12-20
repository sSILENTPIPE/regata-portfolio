"use client";
import { useState, type CSSProperties } from "react";
import { labBench, profile, workflow, zones, type ZoneId } from "@/data/profile";
import type { Dict } from "@/i18n";
import { ContactForm } from "./ContactForm";
import { FlagK } from "./FlagK";
import { Marquee } from "./work/Marquee";
import { ProjectIndex } from "./work/ProjectIndex";
import { portfolio } from "@/context/PortfolioStateContext";
import { Roll } from "./motion/primitives";

/**
 * The content of each chapter. Rendered by the editorial page, the 3D inspector and the
 * Approach / Contacts drawers, so the modes can never drift apart. Colours come from the
 * Paper & Brass tokens, and layout adapts to the container's width (@container), so the
 * same markup sets wide on the page and single-column in a 560px panel.
 */
interface Props {
  zone: ZoneId;
  t: Dict;
  /** Where in-content links go: glide on the page, open the inspector in 3D. */
  onNavigate: (zone: ZoneId) => void;
  /** Heading level for the hero headline: h1 on the page, h2 elsewhere. */
  heroAs?: "h1" | "h2";
}

export function ChapterHeader({ zone, t, as = "h2" }: { zone: ZoneId; t: Dict; as?: "h1" | "h2" }) {
  const z = zones.find((x) => x.id === zone)!;
  const H = as;
  return (
    <header className="mb-10 @3xl:mb-16">
      <p className="flex items-baseline gap-3 text-sm text-ink-muted" dir="auto">
        <span className="font-mono text-xs tabular-nums text-kilo-ink">0{z.index}</span>
        <span aria-hidden className="h-px w-8 translate-y-[-3px] bg-rule" />
        <span>{t.zones[zone].chapter}</span>
      </p>
      {zone !== "start" && (
        <H data-chapter-heading tabIndex={-1} className="mask-reveal mt-5 font-display text-[clamp(2.4rem,5.2vw,4.25rem)] font-normal leading-[1.02] tracking-[-0.01em] text-ink outline-none" dir="auto">
          <span className="mask-line">
            <span>{t.zones[zone].title}</span>
          </span>
        </H>
      )}
    </header>
  );
}

export function ZoneContent({ zone, t, onNavigate, heroAs = "h2" }: Props) {
  return (
    <div className="@container">
      {zone === "start" && <Hero t={t} onNavigate={onNavigate} as={heroAs} />}
      {zone === "marina" && <Work t={t} />}
      {zone === "chart" && <Workflow t={t} />}
      {zone === "lab" && <Lab t={t} />}
      {zone === "signals" && <Contact t={t} />}
    </div>
  );
}

/* ------------------------------------------------------------------ 01 */

function Hero({ t, onNavigate, as }: { t: Dict; onNavigate: Props["onNavigate"]; as: "h1" | "h2" }) {
  const H = as;
  return (
    <div className="space-y-9">
      <H
        id={as === "h1" ? "hero-title" : undefined}
        data-chapter-heading={as === "h1" ? true : undefined}
        tabIndex={as === "h1" ? -1 : undefined}
        className="mask-hero max-w-[16ch] font-display text-[clamp(2.7rem,min(6.4vw,10.5dvh),5.6rem)] font-normal leading-[0.97] tracking-[-0.02em] text-ink outline-none"
        dir="auto"
      >
        {t.hero.headlineLines.map((line, i) => (
          <span key={i} className="mask-line" style={{ "--i": i } as CSSProperties}>
            <span>{line}</span>
            {i < t.hero.headlineLines.length - 1 && " "}
          </span>
        ))}
      </H>
      <p className="max-w-[44ch] text-[clamp(1.05rem,1.5vw,1.25rem)] leading-relaxed text-ink-muted text-pretty" dir="auto">
        {t.hero.sub}
      </p>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <button
          type="button"
          onClick={() => onNavigate("signals")}
          className="group inline-flex h-12 items-center gap-3 bg-navy px-7 text-[15px] text-paper transition-colors duration-500 ease-[var(--ease-sail)] hover:bg-ink"
        >
          <Roll>{t.hero.cta}</Roll>
          <span aria-hidden className="transition-transform duration-500 ease-[var(--ease-sail)] group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1">→</span>
        </button>
        <button type="button" onClick={() => onNavigate("marina")} className="inline-flex h-12 items-center border border-rule px-6 text-[15px] text-ink transition-colors duration-500 ease-[var(--ease-sail)] hover:border-ink/40">
          <Roll>{t.hero.secondary}</Roll>
        </button>
      </div>
      <Bitacora t={t} />
    </div>
  );
}

/** Calm secondary metadata strip: the personal context, after the commercial message. */
export function Bitacora({ t }: { t: Dict }) {
  return (
    <section aria-label={t.bitacora.title} className="border-t border-rule pt-5">
      <p aria-hidden className="font-mono text-[10px] text-kilo-ink">{t.bitacora.title}</p>
      <ul className="mt-2.5 flex flex-wrap gap-x-6 gap-y-1.5 text-[13px] text-ink-muted">
        {t.bitacora.items.map((it) => (
          <li key={it} dir="auto">{it}</li>
        ))}
        <li className="font-mono text-[11px] tabular-nums" dir="ltr">{profile.places[1].coords}</li>
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ 02 */

function Work({ t }: { t: Dict }) {
  return (
    <div className="space-y-14">
      <Marquee t={t} />
      <ProjectIndex t={t} />
    </div>
  );
}

/* ------------------------------------------------------------------ 03 */

export function Workflow({ t }: { t: Dict }) {
  return (
    <ol className="border-t border-rule">
      {workflow.map((k, i) => (
        <li
          key={k}
          className="grid grid-cols-[2.5rem_1fr] items-baseline gap-x-4 gap-y-1 border-b border-rule py-6 @3xl:grid-cols-[3.5rem_13rem_1fr_15rem] @3xl:py-7"
        >
          <span className="font-mono text-xs text-kilo-ink tabular-nums">0{i + 1}</span>
          <h3 className="font-display text-2xl text-ink @3xl:text-[1.65rem]" dir="auto">{t.workflow[k].label}</h3>
          <p className="col-start-2 text-[16px] text-ink-muted @3xl:col-start-3" dir="auto">{t.workflow[k].line}</p>
          <p className="col-start-2 mt-1 font-mono text-[11px] text-ink @3xl:col-start-4 @3xl:mt-0 @3xl:text-end" dir="auto">
            <span className="text-ink-muted">{t.workflowMeta.deliverable} · </span>
            {t.workflow[k].deliverable}
          </p>
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------------ 04 */

export function Lab({ t }: { t: Dict }) {
  return (
    <div className="grid border-t border-rule @2xl:grid-cols-2">
      <section className="py-8 @2xl:pe-10">
        <h3 className="text-xs text-ink-muted">{t.lab.valueTitle}</h3>
        <ul className="mt-4">
          {t.lab.value.map((v, i) => (
            <li key={v} className="flex items-baseline justify-between gap-4 border-b border-rule py-3">
              <span className="font-display text-[1.5rem] leading-tight text-ink" dir="auto">{v}</span>
              {i === 0 && <span className="min-w-0 text-end font-mono text-[10px] leading-relaxed text-ink-muted" dir="ltr">{labBench.web.slice(0, 6).join(" · ")}</span>}
            </li>
          ))}
        </ul>
      </section>
      <section className="border-rule py-8 @2xl:border-s @2xl:ps-10">
        <h3 className="text-xs text-ink-muted">{t.lab.trainingTitle}</h3>
        <ul className="mt-4">
          {t.lab.training.map((v) => (
            <li key={v} className="border-b border-rule py-3 font-display text-[1.5rem] leading-tight text-ink" dir="auto">
              {v}
            </li>
          ))}
        </ul>
        <p className="mt-5 max-w-[42ch] text-sm leading-relaxed text-ink-muted" dir="auto">{t.lab.goal}</p>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ 05 */

export function Contact({ t, compact = false }: { t: Dict; compact?: boolean }) {
  const [copied, setCopied] = useState<{ v: string; ok: boolean } | null>(null);
  const copy = async (v: string) => {
    let ok = true;
    try {
      await navigator.clipboard.writeText(v);
    } catch {
      ok = false;
    }
    setCopied({ v, ok });
    setTimeout(() => setCopied(null), 1800);
  };
  const rows = [
    { key: "wa", label: t.contact.whatsapp, value: profile.contact.phoneDisplay, href: profile.contact.whatsapp, external: true },
    { key: "mail", label: t.contact.email, value: profile.contact.email, href: `mailto:${profile.contact.email}` },
    { key: "tel", label: t.contact.phone, value: profile.contact.phoneDisplay, href: `tel:${profile.contact.phoneE164}` },
  ];
  return (
    <div data-stagger={compact ? "" : undefined} className={`grid gap-14 ${compact ? "" : "@3xl:grid-cols-12 @3xl:gap-16"}`}>
      <div className={`space-y-10 ${compact ? "" : "@3xl:col-span-5"}`}>
        <FlagK t={t} />
        <p className="max-w-[36ch] text-[17px] leading-relaxed text-ink-muted" dir="auto">{t.zones.signals.lead}</p>
        <a
          href={profile.contact.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex h-14 w-full items-center justify-between gap-3 bg-navy px-6 text-[15px] text-paper transition-colors duration-500 ease-[var(--ease-sail)] hover:bg-ink @md:w-auto @md:min-w-[320px]"
        >
          <span className="flex items-center gap-3">
            <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden fill="currentColor">
              <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
            </svg>
            {t.contact.whatsappCta}
          </span>
          <span aria-hidden className="transition-transform duration-500 ease-[var(--ease-sail)] group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1">→</span>
        </a>
        <ul className="border-t border-rule">
          {rows.map((r) => {
            const state = copied?.v === r.value && copied ? (copied.ok ? t.contact.copied : t.contact.copyFailed) : null;
            return (
              <li key={r.key} className="flex items-center justify-between gap-4 border-b border-rule py-4">
                <div className="min-w-0">
                  <p className="text-xs text-ink-muted">{r.label}</p>
                  <a href={r.href} dir="ltr" className="hairline-link mt-0.5 inline-block truncate text-[17px] text-ink"
                    {...(r.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                    {r.value}
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => copy(r.value)}
                  aria-label={`${t.contact.copy}: ${r.label}`}
                  className={`shrink-0 font-mono text-[11px] transition-colors duration-500 hover:text-navy ${state ? "text-kilo-ink" : "text-ink-muted"}`}
                >
                  <span aria-live="polite">{state ?? t.contact.copy}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div>
          <h3 className="text-xs text-ink-muted">{t.contact.languagesTitle}</h3>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[15px] text-ink">
            {profile.languages.map((l) => (
              <li key={l.code} lang={l.code} dir={l.dir}>
                {l.native}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className={compact ? "" : "@3xl:col-span-6 @3xl:col-start-7"}>
        <ContactForm t={t} />
      </div>
    </div>
  );
}

/** Approach drawer body: the four bordos, the bench, and the personal logbook. */
export function ApproachContent({ t }: { t: Dict }) {
  return (
    <div data-stagger className="@container space-y-14">
      <section>
        <ChapterHeader zone="chart" t={t} />
        <Workflow t={t} />
      </section>
      <section>
        <ChapterHeader zone="lab" t={t} />
        <Lab t={t} />
      </section>
      <Bitacora t={t} />
      <button
        type="button"
        onClick={(e) => portfolio.openDrawer("contacts", { trigger: e.currentTarget })}
        className="group inline-flex h-12 items-center gap-3 bg-navy px-6 text-[15px] text-paper transition-colors duration-500 ease-[var(--ease-sail)] hover:bg-ink"
      >
        {t.hero.cta}
        <span aria-hidden className="rtl:-scale-x-100">→</span>
      </button>
    </div>
  );
}
