"use client";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { legalHref } from "@/lib/links";
import { useRef } from "react";
import { dispatch, useApp } from "@/state/machine";
import { useT } from "@/i18n";
import { zones, profile } from "@/data/profile";
import { ZoneContent } from "./ZoneContent";
import { LocaleSwitcher } from "./ui";

/**
 * Editorial Chart Mode: scroll-driven, no WebGL. Same ZoneContent as the 3D inspector.
 * When `hidden` it stays in the DOM visually hidden, so screen readers and crawlers
 * always get the full content even while the 3D world is showing.
 */
export function EditorialMode({ hidden }: { hidden: boolean }) {
  const t = useT();
  const reason = useApp((s) => s.editorialReason);
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref });
  const course = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  const boatY = useTransform(course, [0, 1], ["0%", "100%"]);

  if (hidden) {
    return (
      <div className="sr-only">
        <h1>{profile.name}</h1>
        {zones.map((z) => (
          <section key={z.id} aria-label={t.zones[z.id].title}>
            <ZoneContent zone={z.id} t={t} />
          </section>
        ))}
      </div>
    );
  }

  return (
    <div ref={ref} className="relative min-h-dvh bg-chart text-ink">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
        {t.common.skip}
      </a>
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 bg-chart/85 px-5 py-3 backdrop-blur">
        <span className="font-display text-xl">{profile.name}</span>
        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-full bg-ink"><LocaleSwitcher compact /></div>
          {reason !== "no-webgl" && (
            <button type="button" onClick={() => dispatch({ type: "EXIT_EDITORIAL" })} className="rounded-full bg-ink px-4 py-2 font-mono text-xs uppercase tracking-wider text-paper hover:bg-sea">
              {t.editorial.toWorld}
            </button>
          )}
        </div>
      </header>

      {/* scroll-driven course line, the "track" of the passage */}
      <div aria-hidden className="pointer-events-none fixed inset-y-24 start-4 z-10 hidden w-6 md:block lg:start-10">
        <div className="absolute inset-y-0 start-1/2 w-px border-s border-dashed border-ink/30" />
        <motion.div className="absolute start-1/2 top-0 w-px origin-top bg-flare" style={{ scaleY: course, height: "100%" }} />
        <motion.div className="absolute start-1/2 -ms-2 size-4 -translate-y-1/2 rotate-180 text-flare" style={{ top: boatY }}>▲</motion.div>
      </div>

      <main id="main" className="mx-auto max-w-3xl px-6 pb-24 md:ps-20">
        <section className="py-20 md:py-28">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#14657a]">{t.editorial.title}</p>
          <p className="mt-3 text-ink/70">{t.editorial.intro}</p>
          {reason && <p className="mt-2 font-mono text-xs text-ink/70">{t.editorial.reasons[reason]}</p>}
          <nav aria-label={t.editorial.toc} className="mt-8">
            <ol className="grid gap-2 sm:grid-cols-2">
              {zones.map((z) => (
                <li key={z.id}>
                  <a href={`#zone-${z.id}`} className="flex items-center gap-3 rounded-xl border border-ink/15 p-3 hover:border-ink">
                    <span className="grid size-7 place-items-center rounded-full font-mono text-xs" style={{ background: z.buoyColor }}>{z.flag}</span>
                    <span className="font-display text-lg">{t.zones[z.id].title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </section>

        {zones.map((z) => (
          <motion.section
            key={z.id}
            id={`zone-${z.id}`}
            className="editorial-zone scroll-mt-20 border-t border-ink/10 py-16 md:py-24"
            initial={reduce ? false : { opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-15% 0px" }}
            transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}
          >
            <ZoneContent zone={z.id} t={t} headingLevel={z.id === "start" ? 2 : 2} />
          </motion.section>
        ))}

        <footer className="border-t border-ink/10 pt-8 font-mono text-xs text-ink/75">
          <p>{t.footer.rights}</p>
          <nav aria-label={t.legal.title} className="mt-3 flex flex-wrap gap-4">
            <a href={legalHref("aviso-legal")} className="underline">{t.legal.notice}</a>
            <a href={legalHref("privacidad")} className="underline">{t.legal.privacy}</a>
            <a href={legalHref("cookies")} className="underline">{t.legal.cookies}</a>
          </nav>
        </footer>
      </main>
    </div>
  );
}
