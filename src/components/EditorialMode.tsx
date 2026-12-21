"use client";
import { useEffect, useRef } from "react";
import { legalHref } from "@/lib/links";
import { useT } from "@/i18n";
import { zones, profile, type ZoneId } from "@/data/profile";
import { Bitacora, ChapterHeader, ZoneContent } from "./ZoneContent";
import { ChapterEntry, ChapterProgress, ChapterStrip, MEASURE, SailingBand, toneOf } from "./Chapter";
import { useReveal } from "@/lib/useReveal";
import { ChartBackdrop, ChartVignette } from "./ChartArt";
import { CourseLine, glideTo, useChapters } from "./Instruments";
import { MallorcaClock } from "./chrome/MallorcaClock";

/**
 * The default reading experience: an editorial, print-like page. The 3D cove is an
 * optional extra reached from the top bar. When `hidden` (3D showing) the same content
 * stays in the DOM, visually hidden, so screen readers and crawlers always get it.
 */
export function EditorialMode({ hidden }: { hidden: boolean }) {
  const t = useT();
  const { active, progress } = useChapters(!hidden);
  const mainRef = useRef<HTMLElement>(null);

  useReveal(mainRef, !hidden, t);

  // deep links (#zone-marina) on first load
  useEffect(() => {
    if (hidden) return;
    const id = location.hash.match(/^#zone-(\w+)$/)?.[1] as ZoneId | undefined;
    if (id && zones.some((z) => z.id === id)) requestAnimationFrame(() => glideTo(id));
  }, [hidden]);

  if (hidden) {
    return (
      <div className="sr-only">
        <h1>{profile.name}</h1>
        {zones.map((z) => (
          <section key={z.id} aria-label={t.zones[z.id].title}>
            <h2>{t.zones[z.id].title}</h2>
            {t.zones[z.id].entry.map((p, i) => <p key={i}>{p}</p>)}
            <ZoneContent zone={z.id} t={t} onNavigate={() => {}} />
          </section>
        ))}
      </div>
    );
  }

  return (
    <div className="relative min-h-dvh bg-paper pb-11 pt-14 text-ink">
      {/* film grain: decorative, fixed, pointer-events none (globals.css › .ed-grain) */}
      <div aria-hidden className="ed-grain" />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-16 focus:z-50 focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
        {t.common.skip}
      </a>

      <CourseLine active={active} progress={progress} t={t} />
      <ChapterProgress active={active} progress={progress} />

      {/* Five chapters. Each one is a full-width sheet: hairline, header strip, its own surface. */}
      <main id="main" ref={mainRef}>
        {zones.map((z, i) => {
          const isHero = z.id === "start";
          return (
            <section
              key={z.id}
              id={`zone-${z.id}`}
              data-tone={toneOf(i)}
              data-active={i === active || undefined}
              aria-labelledby={isHero ? "hero-title" : undefined}
              aria-label={isHero ? undefined : t.zones[z.id].title}
              className="ed-section relative isolate border-rule [&:not(:first-child)]:border-t"
            >
              <div aria-hidden className="ed-surface" />
              <ChapterStrip zone={z.id} t={t} />
              {/* the column guides run the full height of the sheet, behind its content */}
              <div className={`${MEASURE} ed-columns ed-sheet relative`}>
                {(z.id === "chart" || z.id === "signals") && <ChartBackdrop rose={z.id === "chart"} />}
                {isHero ? (
                  <>
                    {/* viewport-locked stage on desktop: the hero fills the space between the bars
                        (grows rather than overflows on short screens); 65 / 35 split */}
                    <div className="ed-stage grid gap-12 pb-20 pt-14 md:grid-cols-[minmax(0,65fr)_minmax(0,35fr)] md:items-stretch md:gap-10 md:py-10">
                      <div className="flex flex-col justify-center">
                        <ZoneContent zone="start" t={t} onNavigate={glideTo} heroAs="h1" page />
                      </div>
                      <div className="md:py-2">
                        {profile.portrait ? (
                          <figure className="overflow-hidden rounded-[3px] border border-rule">
                            {/* eslint-disable-next-line @next/next/no-img-element -- static export */}
                            <img src={profile.portrait.src} width={profile.portrait.width} height={profile.portrait.height}
                              alt={profile.name} className="aspect-[4/5] w-full object-cover grayscale-[15%]" />
                          </figure>
                        ) : (
                          <ChartVignette caption={t.hero.chartCaption} coords={profile.places[1].coords} />
                        )}
                      </div>
                    </div>
                    <div className="ed-body border-t border-rule">
                      <ChapterEntry zone="start" t={t} />
                      <div className="reveal @container"><Bitacora t={t} /></div>
                    </div>
                  </>
                ) : (
                  <div className="ed-body">
                    <div className="reveal"><ChapterHeader zone={z.id} t={t} kicker={false} /></div>
                    <ChapterEntry zone={z.id} t={t} />
                    <ZoneContent zone={z.id} t={t} onNavigate={glideTo} page />
                  </div>
                )}
              </div>
              {z.id === "chart" && <SailingBand t={t} />}
            </section>
          );
        })}
      </main>

      {/* Colophon: a wordmark anchor over a row of instrument cells. Legal links unchanged. */}
      <footer className="border-t border-rule">
        <div className={`${MEASURE} pb-8 pt-14 md:pt-20`}>
          <p aria-hidden className="font-display text-[clamp(2.9rem,10.4vw,9.75rem)] font-medium leading-[0.86] tracking-[-0.055em] text-ink text-balance">
            {profile.name}
          </p>
          <div className="mt-10 grid border-s border-t border-rule font-mono text-[11px] text-ink-muted sm:grid-cols-2 lg:grid-cols-4 md:mt-14">
            <div className="border-b border-e border-rule p-4">
              <p aria-hidden className="caps text-[10px] text-kilo-ink">©</p>
              <p className="mt-2 leading-relaxed" dir="auto">{new Date().getFullYear()} · {t.footer.rights}</p>
            </div>
            <div className="border-b border-e border-rule p-4">
              <p aria-hidden className="caps text-[10px] text-kilo-ink" dir="auto">{t.legal.title}</p>
              <nav aria-label={t.legal.title} className="mt-2 flex flex-wrap gap-x-5 gap-y-2 font-sans text-[13px]">
                <a href={legalHref("aviso-legal")} className="hairline-link">{t.legal.notice}</a>
                <a href={legalHref("privacidad")} className="hairline-link">{t.legal.privacy}</a>
                <a href={legalHref("cookies")} className="hairline-link">{t.legal.cookies}</a>
              </nav>
            </div>
            <div className="border-b border-e border-rule p-4">
              <p aria-hidden className="caps text-[10px] text-kilo-ink" dir="auto">{t.chrome.clock}</p>
              <MallorcaClock label={t.chrome.clock} className="ed-live mt-2 inline-block" />
            </div>
            <div className="border-b border-e border-rule p-4">
              <p aria-hidden className="caps text-[10px] text-kilo-ink" dir="auto">{t.chrome.position}</p>
              <p className="mt-2 tabular-nums text-ink" dir="ltr">{profile.places[1].coords}</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
