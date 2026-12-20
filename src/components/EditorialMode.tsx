"use client";
import { useEffect, useRef } from "react";
import { legalHref } from "@/lib/links";
import { useT } from "@/i18n";
import { zones, profile, type ZoneId } from "@/data/profile";
import { ChapterHeader, ZoneContent } from "./ZoneContent";
import { ChartBackdrop, ChartVignette } from "./ChartArt";
import { CourseLine, glideTo, useChapters } from "./Instruments";

/**
 * The default reading experience: an editorial, print-like page. The 3D cove is an
 * optional extra reached from the top bar. When `hidden` (3D showing) the same content
 * stays in the DOM, visually hidden, so screen readers and crawlers always get it.
 */
export function EditorialMode({ hidden }: { hidden: boolean }) {
  const t = useT();
  const { active, progress } = useChapters(!hidden);
  const mainRef = useRef<HTMLElement>(null);

  // quiet fade-up reveals; content is visible without JS (see .js .reveal in globals.css)
  useEffect(() => {
    if (hidden || !mainRef.current) return;
    const els = mainRef.current.querySelectorAll<HTMLElement>(".reveal");
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && (e.target.classList.add("is-in"), io.unobserve(e.target))),
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [hidden]);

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
            <ZoneContent zone={z.id} t={t} onNavigate={() => {}} />
          </section>
        ))}
      </div>
    );
  }

  return (
    <div className="relative min-h-dvh bg-paper pb-11 pt-14 text-ink">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-16 focus:z-50 focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
        {t.common.skip}
      </a>

      <CourseLine active={active} progress={progress} t={t} />

      <main id="main" ref={mainRef} className="mx-auto max-w-[1240px] px-6 md:px-10 lg:ps-28 xl:ps-32">
        {zones.map((z) => {
          const isHero = z.id === "start";
          return (
            <section
              key={z.id}
              id={`zone-${z.id}`}
              aria-labelledby={isHero ? "hero-title" : undefined}
              aria-label={isHero ? undefined : t.zones[z.id].title}
              className={`relative isolate border-b border-rule last:border-b-0 ${isHero ? "pb-20 pt-14 md:flex md:min-h-[calc(100dvh-6.25rem)] md:flex-col md:justify-center md:py-10" : "py-24 md:py-36"}`}
            >
              {(z.id === "chart" || z.id === "signals") && <ChartBackdrop rose={z.id === "chart"} />}
              {isHero ? (
                // viewport-locked stage on desktop: the hero fills the space between the two bars
                // (grows rather than overflows on short screens); 65 / 35 split
                <div className="grid gap-12 md:grid-cols-[minmax(0,65fr)_minmax(0,35fr)] md:items-stretch md:gap-10">
                  <div className="flex flex-col justify-center">
                    <ChapterHeader zone="start" t={t} />
                    <ZoneContent zone="start" t={t} onNavigate={glideTo} heroAs="h1" />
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
              ) : (
                <>
                  <div className="reveal">
                    <ChapterHeader zone={z.id} t={t} />
                    {z.id !== "signals" && (
                      <p className="-mt-4 mb-14 max-w-[52ch] text-[17px] leading-relaxed text-ink-muted md:mb-20" dir="auto">
                        {t.zones[z.id].lead}
                      </p>
                    )}
                  </div>
                  <div className="reveal" style={{ transitionDelay: "80ms" }}>
                    <ZoneContent zone={z.id} t={t} onNavigate={glideTo} />
                  </div>
                </>
              )}
            </section>
          );
        })}
      </main>

      <footer className="border-t border-rule">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-6 px-6 py-10 text-[13px] text-ink-muted md:flex-row md:items-center md:justify-between md:px-10 lg:ps-28 xl:ps-32">
          <p>© {new Date().getFullYear()} · {t.footer.rights}</p>
          <nav aria-label={t.legal.title} className="flex flex-wrap gap-x-6 gap-y-2">
            <a href={legalHref("aviso-legal")} className="hairline-link">{t.legal.notice}</a>
            <a href={legalHref("privacidad")} className="hairline-link">{t.legal.privacy}</a>
            <a href={legalHref("cookies")} className="hairline-link">{t.legal.cookies}</a>
          </nav>
          <p className="font-mono text-[11px] tabular-nums" dir="ltr">{profile.places[1].coords}</p>
        </div>
      </footer>
    </div>
  );
}
