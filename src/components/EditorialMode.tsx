"use client";
import { useEffect, useRef } from "react";
import { legalHref } from "@/lib/links";
import { dispatch, useApp } from "@/state/machine";
import { useT } from "@/i18n";
import { zones, profile, type ZoneId } from "@/data/profile";
import { ChapterHeader, ZoneContent } from "./ZoneContent";
import { LocaleSwitcher } from "./ui";
import { ChartBackdrop, ChartVignette } from "./ChartArt";
import { AmbientCompass, CourseLine, glideTo, useChapters } from "./Instruments";

/**
 * The default reading experience: an editorial, print-like page. The 3D cove is an
 * optional extra reached from the top bar. When `hidden` (3D showing) the same content
 * stays in the DOM, visually hidden, so screen readers and crawlers always get it.
 */
export function EditorialMode({ hidden }: { hidden: boolean }) {
  const t = useT();
  const reason = useApp((s) => s.editorialReason);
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

  const toWorld = reason !== "no-webgl" && (
    <button type="button" onClick={() => dispatch({ type: "EXIT_EDITORIAL" })} className="hairline-link text-[13px] text-muted hover:text-fg">
      {t.nav.worldShort}
      <span className="sr-only"> — {t.nav.world}</span>
    </button>
  );

  return (
    <div className="relative min-h-dvh bg-bg text-fg">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:bg-fg focus:px-4 focus:py-2 focus:text-bg">
        {t.common.skip}
      </a>

      <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur-[6px]">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-4 px-6 md:px-10">
          <a href="#zone-start" onClick={(e) => (e.preventDefault(), glideTo("start"))} className="font-display text-[1.3rem] leading-none text-fg">
            {profile.name}
          </a>
          <div className="flex items-center gap-5 md:gap-7">
            <div className="hidden sm:block"><AmbientCompass active={active} t={t} /></div>
            <LocaleSwitcher variant="plain" />
            <div className="hidden md:block">{toWorld}</div>
          </div>
        </div>
      </header>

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
              className={`relative isolate border-b border-line last:border-b-0 ${isHero ? "pb-24 pt-16 md:pb-32 md:pt-24" : "py-24 md:py-36"}`}
            >
              {(z.id === "chart" || z.id === "signals") && <ChartBackdrop rose={z.id === "chart"} />}
              {isHero ? (
                <div className="grid items-end gap-12 md:grid-cols-12 md:gap-10">
                  <div className="md:col-span-7">
                    <ChapterHeader zone="start" t={t} />
                    <h1 id="hero-title" data-chapter-heading tabIndex={-1}
                      className="-mt-4 mb-8 font-display text-[clamp(3rem,7.4vw,6.4rem)] font-normal leading-[0.95] tracking-[-0.02em] outline-none">
                      {profile.name}
                    </h1>
                    <ZoneContent zone="start" t={t} onNavigate={glideTo} />
                  </div>
                  <div className="md:col-span-4 md:col-start-9">
                    {profile.portrait ? (
                      <figure className="overflow-hidden rounded-[3px] border border-line">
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
                      <p className="-mt-4 mb-14 max-w-[52ch] text-[17px] leading-relaxed text-muted md:mb-20" dir="auto">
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

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-6 px-6 py-10 text-[13px] text-muted md:flex-row md:items-center md:justify-between md:px-10 lg:ps-28 xl:ps-32">
          <p>© {new Date().getFullYear()} · {t.footer.rights}</p>
          <nav aria-label={t.legal.title} className="flex flex-wrap gap-x-6 gap-y-2">
            <a href={legalHref("aviso-legal")} className="hairline-link">{t.legal.notice}</a>
            <a href={legalHref("privacidad")} className="hairline-link">{t.legal.privacy}</a>
            <a href={legalHref("cookies")} className="hairline-link">{t.legal.cookies}</a>
            {toWorld && <span className="md:hidden">{toWorld}</span>}
          </nav>
          <p className="font-mono text-[11px] tabular-nums" dir="ltr">{profile.places[1].coords}</p>
        </div>
      </footer>
    </div>
  );
}
