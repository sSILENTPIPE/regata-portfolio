"use client";
import { useState, type CSSProperties } from "react";
import { headings, labBench, profile, workflow, zones, type ZoneId } from "@/data/profile";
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
 * Darkroom & Grid tokens, and layout adapts to the container's width (@container), so the
 * same markup sets wide on the page and single-column in a 560px panel.
 */
interface Props {
  zone: ZoneId;
  t: Dict;
  /** Where in-content links go: glide on the page, open the inspector in 3D. */
  onNavigate: (zone: ZoneId) => void;
  /** Heading level for the hero headline: h1 on the page, h2 elsewhere. */
  heroAs?: "h1" | "h2";
  /**
   * On the page the chapter entry carries the lead and the logbook facts (Chapter.tsx), so the
   * hero and the contact column leave them out. The 3D inspector and drawers show them here.
   */
  page?: boolean;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

/** [01]: the chapter index. Screen readers hear the number without the brackets. */
export function MarkedIndex({ n }: { n: number }) {
  return (
    <span className="tabular-nums text-kilo-ink" dir="ltr">
      <span aria-hidden>[</span>{pad2(n)}<span aria-hidden>]</span>
    </span>
  );
}

/**
 * Chapter strip: [01] · CHAPTER ──────── RUMBO 000°, then the title in the tight grotesque.
 * The header is its own size container, so the title scales to the page, a drawer or the
 * 3D inspector alike. The heading's focus contract (data-chapter-heading, tabIndex -1) is unchanged.
 * `kicker={false}` on the page, where the chapter strip already carries that row.
 */
export function ChapterHeader({ zone, t, as = "h2", kicker = true }: { zone: ZoneId; t: Dict; as?: "h1" | "h2"; kicker?: boolean }) {
  const z = zones.find((x) => x.id === zone)!;
  const H = as;
  return (
    <header className="@container mb-10 @3xl:mb-16">
      {kicker && (
        <p className="mb-7 flex items-center gap-3 font-mono text-[11px] text-ink-muted" dir="auto">
          <MarkedIndex n={z.index} />
          <span className="caps text-ink">{t.zones[zone].chapter}</span>
          <span aria-hidden className="h-px min-w-6 flex-1 bg-rule" />
          <span aria-hidden className="caps whitespace-nowrap">
            {t.nav.heading} <span className="tabular-nums text-ink" dir="ltr">{String(headings[zone]).padStart(3, "0")}°</span>
          </span>
        </p>
      )}
      {zone !== "start" && (
        <H data-chapter-heading tabIndex={-1} className="mask-reveal font-display text-[clamp(2.5rem,8.6cqi,5.5rem)] font-medium leading-[0.95] tracking-[-0.038em] text-ink outline-none" dir="auto">
          <span className="mask-line">
            <span>{t.zones[zone].title}</span>
          </span>
        </H>
      )}
    </header>
  );
}

export function ZoneContent({ zone, t, onNavigate, heroAs = "h2", page = false }: Props) {
  return (
    <div className="@container">
      {zone === "start" && <Hero t={t} onNavigate={onNavigate} as={heroAs} page={page} />}
      {zone === "marina" && <Work t={t} />}
      {zone === "chart" && <Workflow t={t} />}
      {zone === "lab" && <Lab t={t} />}
      {zone === "signals" && <Contact t={t} page={page} />}
    </div>
  );
}

/* ------------------------------------------------------------------ 01 */

function Hero({ t, onNavigate, as, page }: { t: Dict; onNavigate: Props["onNavigate"]; as: "h1" | "h2"; page: boolean }) {
  const H = as;
  return (
    <div className="space-y-9">
      <H
        id={as === "h1" ? "hero-title" : undefined}
        data-chapter-heading={as === "h1" ? true : undefined}
        tabIndex={as === "h1" ? -1 : undefined}
        className="mask-hero max-w-[16ch] font-display text-[clamp(2.6rem,min(13.4cqi,10.5dvh),6.25rem)] font-medium leading-[0.95] tracking-[-0.042em] text-ink outline-none"
        dir="auto"
      >
        {t.hero.headlineLines.map((line, i) => (
          <span key={i} className="mask-line" style={{ "--i": i } as CSSProperties}>
            <span>{line}</span>
            {i < t.hero.headlineLines.length - 1 && " "}
          </span>
        ))}
      </H>
      <p className="max-w-[44ch] border-s border-kilo ps-4 text-[clamp(1.05rem,1.5vw,1.25rem)] leading-relaxed text-ink-muted text-pretty" dir="auto">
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
      {!page && <Bitacora t={t} />}
    </div>
  );
}

/** Calm secondary metadata strip: the personal context, after the commercial message. */
export function Bitacora({ t }: { t: Dict }) {
  return (
    <section aria-label={t.bitacora.title}>
      <p aria-hidden className="flex items-center gap-3 font-mono text-[10px] text-ink-muted">
        <span className="caps text-kilo-ink">{t.bitacora.title}</span>
        <span className="h-px flex-1 bg-rule" />
        <span className="tabular-nums" dir="ltr">{pad2(t.bitacora.items.length)}</span>
      </p>
      {/* metadata cells: 1px ledger grid, mono index per entry, coordinates across the foot */}
      <ul className="mt-3 grid border-s border-t border-rule text-[13px] leading-snug text-ink-muted @lg:grid-cols-2">
        {t.bitacora.items.map((it, i) => (
          <li key={it} className="flex gap-3 border-b border-e border-rule px-3 py-2.5" dir="auto">
            <span aria-hidden className="pt-px font-mono text-[10px] tabular-nums text-ink-muted/70" dir="ltr">{pad2(i + 1)}</span>
            <span>{it}</span>
          </li>
        ))}
        <li className="border-b border-e border-rule px-3 py-2.5 font-mono text-[11px] tabular-nums text-ink @lg:col-span-2" dir="ltr">{profile.places[1].coords}</li>
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ 02 */

function Work({ t }: { t: Dict }) {
  return (
    <div className="space-y-16 @3xl:space-y-24">
      <div className="reveal"><Marquee t={t} /></div>
      <div className="reveal"><ProjectIndex t={t} /></div>
    </div>
  );
}

/* ------------------------------------------------------------------ 03 */

export function Workflow({ t }: { t: Dict }) {
  return (
    // spec cells: 4 columns on the page, 2 in a drawer, stacked on phones; borders collapse to 1px
    <ol className="grid border-s border-t border-rule @lg:grid-cols-2 @4xl:grid-cols-4">
      {workflow.map((k, i) => (
        <li key={k} className="reveal flex min-h-[19rem] flex-col border-b border-e border-rule p-5 @4xl:min-h-[27rem] @4xl:p-6">
          <div className="flex items-start justify-between gap-3">
            <span dir="ltr" className="font-display text-[clamp(3.25rem,7.4cqi,5.75rem)] font-medium leading-[0.78] tracking-[-0.06em] tabular-nums text-ink">
              {pad2(i + 1)}
            </span>
            <span aria-hidden dir="ltr" className="font-mono text-[10px] tabular-nums text-ink-muted">
              <span className="me-1.5 inline-block size-[7px] bg-kilo" />
              {i + 1}/{workflow.length}
            </span>
          </div>
          <h3 className="mt-9 font-display text-[1.65rem] leading-[1.05] tracking-[-0.03em] text-ink" dir="auto">{t.workflow[k].label}</h3>
          <p className="mt-4 text-[15px] leading-relaxed text-ink" dir="auto">{t.workflow[k].line}</p>
          <p className="mt-3 text-[14px] leading-relaxed text-ink-muted" dir="auto">{t.workflow[k].detail}</p>
          <p className="mt-auto pt-7 font-mono text-[10px]" dir="auto">
            <span className="caps block text-ink-muted">{t.workflowMeta.deliverable}</span>
            <span className="ed-token mt-2">{t.workflow[k].deliverable}</span>
          </p>
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------------ 04 */

export function Lab({ t }: { t: Dict }) {
  return (
    // bill of materials: two panels, designators A1–A4 / B1–B4, the stack as boxed mono tokens
    <div className="grid border-s border-t border-rule @2xl:grid-cols-2">
      <section className="reveal border-b border-e border-rule">
        <BomHead title={t.lab.valueTitle} range={`A1–A${t.lab.value.length}`} />
        <ul>
          {t.lab.value.map((v, i) => (
            <BomRow key={v} designator={`A${i + 1}`} last={i === t.lab.value.length - 1}>
              <span className="justify-self-start font-display text-[1.5rem] leading-tight tracking-[-0.03em] text-ink" dir="auto">{v}</span>
              {i === 0 && (
                <span className="col-span-full flex flex-wrap gap-1.5 justify-self-start @md:col-start-2" dir="ltr">
                  {labBench.web.slice(0, 6).map((tool) => (
                    <span key={tool} className="ed-token" dir="ltr">{tool}</span>
                  ))}
                </span>
              )}
            </BomRow>
          ))}
        </ul>
      </section>
      <section className="reveal border-b border-e border-rule">
        <BomHead title={t.lab.trainingTitle} range={`B1–B${t.lab.training.length}`} />
        <ul>
          {t.lab.training.map((v, i) => (
            <BomRow key={v} designator={`B${i + 1}`} last={i === t.lab.training.length - 1}>
              <span className="justify-self-start font-display text-[1.5rem] leading-tight tracking-[-0.03em] text-ink" dir="auto">{v}</span>
            </BomRow>
          ))}
        </ul>
        {/* engineering note */}
        <div className="m-4 border border-rule-strong p-4">
          <p className="flex items-center gap-2 font-mono text-[10px] text-cobalt-ink">
            <span aria-hidden className="inline-block size-[7px] bg-cobalt" />
            <span className="caps">{t.lab.goalTitle}</span>
          </p>
          <p className="mt-2 max-w-[42ch] text-sm leading-relaxed text-ink-muted" dir="auto">{t.lab.goal}</p>
        </div>
      </section>
    </div>
  );
}

function BomHead({ title, range }: { title: string; range: string }) {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-rule px-4 py-3 font-mono text-[10px] text-ink-muted">
      <h3 className="caps text-ink" dir="auto">{title}</h3>
      <span aria-hidden className="tabular-nums" dir="ltr">{range}</span>
    </header>
  );
}

function BomRow({ designator, last, children }: { designator: string; last: boolean; children: React.ReactNode }) {
  return (
    <li className={`grid grid-cols-[2.75rem_1fr] items-baseline gap-x-3 gap-y-3 px-4 py-3.5 ${last ? "" : "border-b border-rule"}`}>
      <span aria-hidden className="font-mono text-[10px] tabular-nums text-kilo-ink" dir="ltr">{designator}</span>
      {children}
    </li>
  );
}

/* ------------------------------------------------------------------ 05 */

export function Contact({ t, compact = false, page = false }: { t: Dict; compact?: boolean; page?: boolean }) {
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
    <div data-stagger={compact ? "" : undefined} className={`grid gap-14 ${compact ? "" : "@3xl:grid-cols-12 @3xl:gap-x-0"}`}>
      <div className={`reveal space-y-10 ${compact ? "" : "@3xl:col-span-5"}`}>
        <FlagK t={t} />
        {!page && <p className="max-w-[36ch] text-[17px] leading-relaxed text-ink-muted" dir="auto">{t.zones.signals.lead}</p>}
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
                  <p className="caps font-mono text-[10px] text-ink-muted">{r.label}</p>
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
          <h3 className="caps font-mono text-[10px] text-ink-muted">{t.contact.languagesTitle}</h3>
          <ul className="mt-3 flex flex-wrap gap-1.5 text-[14px] text-ink">
            {profile.languages.map((l) => (
              <li key={l.code} lang={l.code} dir={l.dir} className="border border-rule px-2.5 py-1">
                {l.native}
              </li>
            ))}
          </ul>
        </div>
      </div>
      {/* the frame only draws a 1px border and re-scopes --rule for the form's underlines */}
      <div className={`ed-frame reveal ${compact ? "" : "@3xl:col-span-6 @3xl:col-start-7 @3xl:self-start"}`}>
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
