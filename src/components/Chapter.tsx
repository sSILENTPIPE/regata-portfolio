"use client";
import { motion, useSpring, type MotionValue } from "framer-motion";
import type { CSSProperties } from "react";
import { headings, profile, zones, type ZoneId } from "@/data/profile";
import type { Dict } from "@/i18n";
import { usePortfolio } from "@/context/PortfolioStateContext";
import { MarkedIndex } from "./ZoneContent";

/**
 * The static architecture of the page: what separates one chapter from the next.
 * Nothing here is interactive, and nothing here renders in Cala 3D or in the drawers.
 */

/** The page's one reading measure. Rules and surfaces run full width; content hangs from this. */
export const MEASURE = "mx-auto w-full max-w-[1240px] px-6 md:px-10 lg:ps-28 xl:ps-32";

/** Surface of each chapter: the page alternates between the void and charcoal. */
export const toneOf = (i: number) => (i % 2 ? "charcoal" : "void");

/** Full-width header strip. It stays under the top bar while its chapter is being read. */
export function ChapterStrip({ zone, t }: { zone: ZoneId; t: Dict }) {
  const z = zones.find((x) => x.id === zone)!;
  return (
    <div className="ed-strip">
      <p className={`${MEASURE} flex h-full items-center gap-3 font-mono text-[11px] text-ink-muted`}>
        <MarkedIndex n={z.index} />
        <span className="caps truncate text-ink">{t.zones[zone].chapter}</span>
        <span aria-hidden className="h-px min-w-4 flex-1 bg-rule" />
        <span aria-hidden className="caps hidden whitespace-nowrap sm:inline">
          {t.nav.heading} <span className="tabular-nums text-ink" dir="ltr">{String(headings[zone]).padStart(3, "0")}°</span>
        </span>
        <span aria-hidden className="tabular-nums" dir="ltr">0{z.index}/0{zones.length}</span>
      </p>
    </div>
  );
}

/** The biography, one entry per chapter: a statement on the left, the prose from the centre guide. */
export function ChapterEntry({ zone, t }: { zone: ZoneId; t: Dict }) {
  const { lead, entry } = t.zones[zone];
  return (
    <div className="grid gap-y-10 lg:grid-cols-12">
      <p className="reveal max-w-[22ch] font-display text-[clamp(1.55rem,2.3vw,2.05rem)] leading-[1.2] tracking-[-0.022em] text-ink text-balance lg:col-span-5">
        <span aria-hidden className="mb-6 block h-px w-10 bg-kilo" />
        {lead}
      </p>
      <div className="max-w-[62ch] space-y-7 text-[17px] leading-[1.75] text-pretty lg:col-span-6 lg:col-start-7">
        {entry.map((p, i) => (
          <p key={i} className={`reveal ${i ? "text-ink-muted" : "text-ink"}`}>{p}</p>
        ))}
      </div>
    </div>
  );
}

/** Contrast band: the one inverted surface, where sailing explains the way of working. */
export function SailingBand({ t }: { t: Dict }) {
  return (
    <aside className="ed-band reveal-fade" aria-label={profile.sailing.clubShort}>
      <div className={`${MEASURE} grid gap-y-10 py-[clamp(4rem,11vh,8.5rem)] lg:grid-cols-12`}>
        <p className="caps flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-ink-muted lg:col-span-12">
          <span aria-hidden className="size-[7px] bg-kilo" />
          <span dir="ltr">{profile.sailing.clubShort}</span>
          <span className="tabular-nums" dir="ltr">{profile.places[1].coords}</span>
        </p>
        <div className="reveal lg:col-span-12">
          <p className="mask-reveal font-display text-[clamp(2.35rem,7vw,5.75rem)] leading-[1] tracking-[-0.045em] text-ink">
            {t.sailing.lines.map((line, i) => (
              <span key={i} className="mask-line" style={{ "--i": i * 1.6 } as CSSProperties}>
                <span>{line}</span>{" "}
              </span>
            ))}
          </p>
        </div>
        <p className="reveal max-w-[62ch] text-[17px] leading-[1.75] text-ink-muted text-pretty lg:col-span-6 lg:col-start-7">{t.sailing.body}</p>
      </div>
    </aside>
  );
}

/**
 * Hair-thin progress line on the lower edge of the top bar, with a tick per chapter. The
 * number itself (01 / 05) is the live counter inside the bar, so this is decoration only.
 */
export function ChapterProgress({ active, progress }: { active: number; progress: MotionValue<number> }) {
  const still = usePortfolio((s) => s.soundAndMotion === "off");
  const eased = useSpring(progress, { stiffness: 90, damping: 28 });
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-14 z-[41] h-px">
      <motion.div className="h-full origin-left bg-kilo rtl:origin-right" style={{ scaleX: still ? progress : eased }} />
      {zones.slice(1, -1).map((z, i) => (
        <span
          key={z.id}
          className={`absolute -top-[3px] h-[7px] w-px transition-colors duration-700 ${i + 1 <= active ? "bg-kilo" : "bg-rule-strong"}`}
          style={{ insetInlineStart: `${((i + 1) / (zones.length - 1)) * 100}%` }}
        />
      ))}
    </div>
  );
}
