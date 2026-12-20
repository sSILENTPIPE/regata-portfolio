"use client";
import { useState } from "react";
import { caseStudies, labBench, profile, workflow, zones, type CaseStudy, type ZoneId } from "@/data/profile";
import type { Dict } from "@/i18n";
import { ContactForm } from "./ContactForm";
import { FlagK } from "./FlagK";

/**
 * The content of each chapter. Rendered by BOTH the editorial page and the 3D inspector
 * (so the two modes can never drift apart). Colours come from surface tokens
 * (fg / muted / line / accent), and layout adapts to the container's width (@container),
 * so the same markup sets wide on the page and single-column in the 560px panel.
 */
interface Props {
  zone: ZoneId;
  t: Dict;
  /** Where in-content links go: glide on the page, open the inspector in 3D. */
  onNavigate: (zone: ZoneId) => void;
}

export function ChapterHeader({ zone, t, as = "h2" }: { zone: ZoneId; t: Dict; as?: "h1" | "h2" }) {
  const z = zones.find((x) => x.id === zone)!;
  const H = as;
  return (
    <header className="mb-10 @3xl:mb-16">
      <p className="flex items-baseline gap-3 text-sm text-muted" dir="auto">
        <span className="font-mono text-xs tabular-nums">0{z.index}</span>
        <span aria-hidden className="h-px w-8 translate-y-[-3px] bg-line" />
        <span>{t.zones[zone].chapter}</span>
      </p>
      {zone !== "start" && (
        <H data-chapter-heading tabIndex={-1} className="mt-5 font-display text-[clamp(2.4rem,5.2vw,4.25rem)] font-normal leading-[1.02] tracking-[-0.01em] text-fg outline-none" dir="auto">
          {t.zones[zone].title}
        </H>
      )}
    </header>
  );
}

export function ZoneContent({ zone, t, onNavigate }: Props) {
  return (
    <div className="@container">
      {zone === "start" && <Hero t={t} onNavigate={onNavigate} />}
      {zone === "marina" && <Cases t={t} />}
      {zone === "chart" && <Workflow t={t} />}
      {zone === "lab" && <Lab t={t} />}
      {zone === "signals" && <Contact t={t} />}
    </div>
  );
}

function Hero({ t, onNavigate }: { t: Dict; onNavigate: Props["onNavigate"] }) {
  return (
    <div className="space-y-8">
      <p className="max-w-[30ch] font-display text-[clamp(1.6rem,3.1vw,2.45rem)] leading-[1.18] text-fg text-pretty" dir="auto">
        {t.hero.statement}
      </p>
      <div className="max-w-[58ch] space-y-3 text-[17px] leading-relaxed text-muted">
        <p dir="auto">{t.hero.body}</p>
        <p dir="auto">{t.hero.sailing}</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4 pt-2">
        <button
          type="button"
          onClick={() => onNavigate("signals")}
          className="group inline-flex h-12 items-center gap-3 bg-accent px-7 text-[15px] text-bg transition-colors duration-500 ease-[var(--ease-sail)] hover:bg-fg focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          {t.hero.cta}
          <span aria-hidden className="transition-transform duration-500 ease-[var(--ease-sail)] group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1">→</span>
        </button>
        <button type="button" onClick={() => onNavigate("marina")} className="hairline-link text-[15px] text-fg">
          {t.hero.secondary}
        </button>
      </div>
      <ul className="flex flex-wrap gap-x-8 gap-y-2 border-t border-line pt-5 font-mono text-[11px] text-muted" dir="ltr">
        {profile.places.map((p) => (
          <li key={p.name}>
            <span className="font-sans text-xs">{p.name}</span> · <span className="tabular-nums">{p.coords}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Shot({ src, alt, ratio, cover }: { src?: string; alt: string; ratio: string; cover: React.ReactNode }) {
  return (
    <div className={`relative overflow-hidden ${ratio} bg-[#efebe2]`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- static export, relative path
        <img src={src} alt={alt} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover object-top" />
      ) : (
        cover
      )}
    </div>
  );
}

/** Desktop + mobile showcase. Without screenshots, the frames carry a typographic cover, never an "empty" label. */
function Showcase({ c, t }: { c: CaseStudy; t: Dict }) {
  const cover = (size: "lg" | "sm") => (
    <div className="absolute inset-0 grid place-items-center text-ink" dir="ltr">
      <svg aria-hidden className="absolute inset-0 size-full text-aegean/20">
        <use href="#chart-contours" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" />
      </svg>
      <div className="relative px-2 text-center">
        <p className={`font-display ${size === "lg" ? "text-[clamp(1.6rem,3vw,2.6rem)]" : "text-[13px] leading-tight"}`}>{c.client}</p>
        {size === "lg" && <p className="mt-1 font-mono text-[10px] text-slate">{c.urlDisplay}</p>}
      </div>
    </div>
  );
  return (
    <div className="relative pb-10 pe-6 @3xl:pe-10">
      <div className="overflow-hidden rounded-[3px] border border-line bg-[#faf9f6]">
        <div className="flex items-center gap-1.5 border-b border-line px-3 py-2" dir="ltr">
          {[0, 1, 2].map((i) => (
            <span key={i} className="size-[7px] rounded-full border border-ink/20" />
          ))}
          <span className="ms-3 truncate font-mono text-[10px] text-slate">{c.urlDisplay}</span>
        </div>
        <Shot src={c.shots?.desktop} alt={`${c.client} · ${t.case.desktop}`} ratio="aspect-[16/10]" cover={cover("lg")} />
      </div>
      <div className="absolute bottom-0 end-0 w-[24%] min-w-[92px] overflow-hidden rounded-[6px] border border-line bg-[#faf9f6] p-1 shadow-[0_1px_0_rgba(26,29,33,.06)]">
        <div className="overflow-hidden rounded-[3px]">
          <Shot src={c.shots?.mobile} alt={`${c.client} · ${t.case.mobile}`} ratio="aspect-[9/19.5]" cover={cover("sm")} />
        </div>
      </div>
    </div>
  );
}

function Cases({ t }: { t: Dict }) {
  return (
    <div className="space-y-24">
      {caseStudies.map((c) => {
        const copy = t.case[c.id];
        return (
          <article key={c.id} className="grid gap-10 @3xl:grid-cols-12 @3xl:gap-14">
            <div className="space-y-6 @3xl:col-span-5 @3xl:pt-2">
              <p className="text-sm text-muted" dir="auto">{copy.sector}</p>
              <h3 className="font-display text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.05] text-fg">{c.client}</h3>
              <p className="font-mono text-[11px] text-muted" dir="auto">{c.roles.map((r) => t.case.roles[r]).join("  ·  ")}</p>
              <p className="max-w-[46ch] text-[17px] leading-relaxed text-muted" dir="auto">{copy.summary}</p>
              <div>
                <h4 className="text-xs text-muted">{t.case.scope}</h4>
                <ul className="mt-2 border-t border-line">
                  {copy.points.map((item) => (
                    <li key={item} className="border-b border-line py-2.5 text-[15px] text-fg" dir="auto">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <a href={c.url} target="_blank" rel="noopener noreferrer" className="hairline-link inline-flex items-center gap-1.5 text-[15px] text-accent">
                {t.common.visitSite} <span aria-hidden>↗</span>
                <span className="sr-only">({c.urlDisplay})</span>
              </a>
            </div>
            <div className="@3xl:col-span-7">
              <Showcase c={c} t={t} />
            </div>
          </article>
        );
      })}
    </div>
  );
}

function Workflow({ t }: { t: Dict }) {
  return (
    <ol className="border-t border-line">
      {workflow.map((k, i) => (
        <li key={k} className="grid grid-cols-[2.5rem_1fr] items-baseline gap-x-4 border-b border-line py-6 @3xl:grid-cols-[3.5rem_16rem_1fr] @3xl:py-7">
          <span className="font-mono text-xs text-muted tabular-nums">0{i + 1}</span>
          <h3 className="font-display text-2xl text-fg @3xl:text-[1.7rem]" dir="auto">{t.workflow[k].label}</h3>
          <p className="col-start-2 mt-1 text-[16px] text-muted @3xl:col-start-3 @3xl:mt-0" dir="auto">{t.workflow[k].line}</p>
        </li>
      ))}
    </ol>
  );
}

function Lab({ t }: { t: Dict }) {
  const cols = [
    { title: t.lab.webTitle, items: labBench.web, mono: true },
    { title: t.lab.designTitle, items: t.lab.design },
    { title: t.lab.studiesTitle, items: t.lab.studies },
  ];
  return (
    <div className="grid gap-x-10 gap-y-12 border-t border-line pt-10 @xl:grid-cols-2 @4xl:grid-cols-4">
      {cols.map((c) => (
        <section key={c.title}>
          <h3 className="text-xs text-muted">{c.title}</h3>
          <ul className="mt-4 space-y-2">
            {c.items.map((i) => (
              <li key={i} className={`text-[17px] text-fg ${c.mono ? "" : ""}`} dir="auto">
                {i}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section>
        <h3 className="text-xs text-muted">{t.lab.goalTitle}</h3>
        <p className="mt-4 font-display text-[1.45rem] leading-snug text-fg" dir="auto">{t.lab.goal}</p>
      </section>
    </div>
  );
}

function Contact({ t }: { t: Dict }) {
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
    <div className="grid gap-14 @3xl:grid-cols-12 @3xl:gap-16">
      <div className="space-y-10 @3xl:col-span-5">
        <FlagK t={t} />
        <p className="max-w-[36ch] text-[17px] leading-relaxed text-muted" dir="auto">{t.zones.signals.lead}</p>
        <a
          href={profile.contact.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex h-14 w-full items-center justify-between gap-3 bg-accent px-6 text-[15px] text-bg transition-colors duration-500 ease-[var(--ease-sail)] hover:bg-fg focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-accent @md:w-auto @md:min-w-[320px]"
        >
          <span className="flex items-center gap-3">
            <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden fill="currentColor">
              <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
            </svg>
            {t.contact.whatsappCta}
          </span>
          <span aria-hidden className="transition-transform duration-500 ease-[var(--ease-sail)] group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1">→</span>
        </a>
        <ul className="border-t border-line">
          {rows.map((r) => {
            const state = copied?.v === r.value && copied ? (copied.ok ? t.contact.copied : t.contact.copyFailed) : null;
            return (
              <li key={r.key} className="flex items-center justify-between gap-4 border-b border-line py-4">
                <div className="min-w-0">
                  <p className="text-xs text-muted">{r.label}</p>
                  <a href={r.href} dir="ltr" className="hairline-link mt-0.5 inline-block truncate text-[17px] text-fg"
                    {...(r.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                    {r.value}
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => copy(r.value)}
                  aria-label={`${t.contact.copy}: ${r.label}`}
                  className="shrink-0 font-mono text-[11px] text-muted transition-colors duration-500 hover:text-accent focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-accent"
                >
                  <span aria-live="polite">{state ?? t.contact.copy}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div>
          <h3 className="text-xs text-muted">{t.contact.languagesTitle}</h3>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[15px] text-fg">
            {profile.languages.map((l) => (
              <li key={l.code} lang={l.code} dir={l.dir}>
                {l.native}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="@3xl:col-span-6 @3xl:col-start-7">
        <ContactForm t={t} />
      </div>
    </div>
  );
}
