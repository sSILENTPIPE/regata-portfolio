"use client";
import { EASE, glide } from "@/lib/motion";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef } from "react";
import { dispatch, useApp } from "@/state/machine";
import { useT, dirOf } from "@/i18n";
import { zones } from "@/data/profile";
import { ChapterHeader, ZoneContent } from "./ZoneContent";
import { HudButton } from "./ui";

/** Case-study / zone inspector: slides in from the inline-end edge (mirrors in RTL). */
export function Inspector() {
  const t = useT();
  const zone = useApp((s) => s.inspecting);
  const locale = useApp((s) => s.locale);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<Element | null>(null);
  const rtl = dirOf(locale) === "rtl";

  useEffect(() => {
    if (zone) {
      returnFocus.current = document.activeElement;
      requestAnimationFrame(() => closeRef.current?.focus());
    } else (returnFocus.current as HTMLElement | null)?.focus?.();
  }, [zone]);

  const idx = zones.findIndex((z) => z.id === zone);
  const def = zones[idx];
  const go = (d: number) => dispatch({ type: "AUTOPILOT", zone: zones[(idx + d + zones.length) % zones.length].id });

  return (
    <AnimatePresence>
      {zone && def && (
        <motion.aside
          key="inspector"
          role="dialog"
          aria-modal="false"
          aria-labelledby="inspector-title"
          className="fixed bottom-11 end-0 top-14 z-30 flex w-full max-w-[560px] flex-col border-s border-rule bg-paper/92 text-ink backdrop-blur-xl"
          initial={{ x: rtl ? "-100%" : "100%" }}
          animate={{ x: 0 }}
          exit={{ x: rtl ? "-100%" : "100%" }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          <div className="h-px w-full" style={{ background: def.buoyColor }} />
          <div className="flex items-center justify-between gap-2 border-b border-rule p-3">
            <div className="flex items-center gap-2 font-mono text-xs text-ink-muted">
              <span className="grid size-7 place-items-center rounded-full text-[#14191f]" style={{ background: def.buoyColor }}>{def.flag}</span>
              <span id="inspector-title" className="sr-only">{t.zones[zone].title}</span>
              <span className="tabular-nums">0{def.index} / 0{zones.length}</span>
            </div>
            <div className="flex gap-2">
              <HudButton aria-label="←" onClick={() => go(rtl ? 1 : -1)}><span aria-hidden>←</span></HudButton>
              <HudButton aria-label="→" onClick={() => go(rtl ? -1 : 1)}><span aria-hidden>→</span></HudButton>
              <HudButton ref={closeRef} onClick={() => dispatch({ type: "CLOSE_INSPECTOR" })} aria-label={`${t.common.close} (Esc)`}>
                {t.common.close} ✕
              </HudButton>
            </div>
          </div>
          <motion.div
            key={zone}
            className="flex-1 overflow-y-auto overscroll-contain p-6 md:p-8"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...glide, delay: 0.12 }}
          >
            <ChapterHeader zone={zone} t={t} />
            <ZoneContent zone={zone} t={t} onNavigate={(z) => dispatch({ type: "OPEN_INSPECTOR", zone: z })} />
          </motion.div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
