"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";
import { useT } from "@/i18n";
import { portfolio, usePortfolio } from "@/context/PortfolioStateContext";
import { uiTick } from "@/lib/uiSound";
import { EASE } from "@/lib/motion";
import { Roll } from "@/components/motion/primitives";

const FOCUSABLE = 'a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])';

/**
 * Slide-over drawer from the inline-end edge (right in LTR, left in RTL).
 * Modal: focus moves in, Tab is kept inside, Esc (global handler) or the scrim closes it,
 * and focus returns to the trigger. With Sound & motion off it simply fades.
 */
export function Drawer({
  id,
  open,
  kicker,
  title,
  children,
  footer,
}: {
  id: string;
  open: boolean;
  kicker?: ReactNode;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const t = useT();
  const rtl = usePortfolio((s) => s.locale === "ar");
  const still = usePortfolio((s) => s.soundAndMotion === "off");
  const panel = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (open) requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  }, [open]);

  const trap = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || !panel.current) return;
    const els = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
    if (!els.length) return;
    const first = els[0], last = els[els.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === heading.current)) (e.preventDefault(), last.focus());
    else if (!e.shiftKey && document.activeElement === last) (e.preventDefault(), first.focus());
  };

  const close = () => {
    uiTick("close");
    portfolio.closeDrawer();
  };
  const off = rtl ? "-100%" : "100%";
  const tr = still ? { duration: 0.15 } : { duration: 0.65, ease: EASE };
  const scrim = still ? { duration: 0.15 } : { duration: 0.4, ease: EASE };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key={`${id}-scrim`}
            aria-hidden
            onClick={close}
            className="fixed inset-0 z-[60] bg-ink/20 backdrop-blur-[3px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={scrim}
          />
          <motion.aside
            key={id}
            id={`drawer-${id}`}
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`drawer-${id}-title`}
            onKeyDown={trap}
            className="fixed inset-y-0 end-0 z-[61] flex will-change-transform w-full max-w-[640px] flex-col border-s border-rule bg-paper text-ink"
            initial={still ? { opacity: 0 } : { x: off }}
            animate={still ? { opacity: 1 } : { x: 0 }}
            exit={still ? { opacity: 0 } : { x: off }}
            transition={tr}
          >
            <header className="flex items-start justify-between gap-6 border-b border-rule px-6 pb-5 pt-6 md:px-10">
              <div className="min-w-0">
                {kicker && <p className="font-mono text-[11px] text-ink-muted">{kicker}</p>}
                <h2 id={`drawer-${id}-title`} ref={heading} tabIndex={-1} className="mt-2 font-display text-[clamp(2rem,4vw,2.9rem)] leading-none outline-none" dir="auto">
                  {title}
                </h2>
              </div>
              <button
                type="button"
                onClick={close}
                className="group mt-1 inline-flex shrink-0 items-center gap-2 text-[13px] text-ink-muted transition-colors duration-500 hover:text-ink"
              >
                <Roll>{t.drawer.close}</Roll>
                <kbd className="border border-rule px-1.5 py-0.5 font-mono text-[10px]">Esc</kbd>
              </button>
            </header>
            <div className="drawer-stagger flex-1 overflow-y-auto overscroll-contain px-6 py-8 md:px-10">{children}</div>
            {footer && <footer className="border-t border-rule px-6 py-4 md:px-10">{footer}</footer>}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
