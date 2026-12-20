"use client";
import { motion, type HTMLMotionProps } from "framer-motion";
import { forwardRef } from "react";
import { dispatch, useApp } from "@/state/machine";
import { locales } from "@/i18n";

export const spring = { type: "spring", stiffness: 520, damping: 28, mass: 0.7 } as const;

/** HUD button with spring micro-interactions. Every HUD control dispatches to the store. */
export const HudButton = forwardRef<HTMLButtonElement, HTMLMotionProps<"button"> & { active?: boolean }>(function HudButton(
  { className = "", active, children, ...rest },
  ref
) {
  return (
    <motion.button
      ref={ref}
      type="button"
      whileHover={{ scale: 1.06, y: -1 }}
      whileTap={{ scale: 0.92 }}
      transition={spring}
      className={`glass pointer-events-auto inline-flex h-10 items-center gap-2 rounded-full px-4 font-mono text-xs uppercase tracking-[0.14em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal ${
        active ? "bg-paper text-night" : "text-paper hover:text-signal"
      } ${className}`}
      {...rest}
    >
      {children}
    </motion.button>
  );
});

export function LocaleSwitcher({ compact = false, variant = "glass" }: { compact?: boolean; variant?: "glass" | "plain" }) {
  const locale = useApp((s) => s.locale);
  if (variant === "plain") {
    return (
      <div role="group" aria-label="Language / Idioma" className="flex items-center gap-0.5 font-mono text-[11px]" dir="ltr">
        {locales.map((l, i) => (
          <span key={l.code} className="flex items-center">
            {i > 0 && <span aria-hidden className="mx-1 h-2.5 w-px bg-line" />}
            <button
              type="button"
              lang={l.code}
              aria-pressed={locale === l.code}
              title={l.label}
              onClick={() => dispatch({ type: "SET_LOCALE", locale: l.code })}
              className={`relative px-1 py-2 transition-colors duration-500 focus-visible:outline-1 focus-visible:outline-accent ${
                locale === l.code ? "text-fg after:absolute after:inset-x-1 after:bottom-1 after:h-px after:bg-accent" : "text-muted hover:text-fg"
              }`}
            >
              {l.label}
            </button>
          </span>
        ))}
      </div>
    );
  }
  return (
    <div role="group" aria-label="Language / Idioma" className="glass pointer-events-auto flex h-10 items-center rounded-full p-1">
      {locales.map((l) => (
        <motion.button
          key={l.code}
          type="button"
          lang={l.code}
          aria-pressed={locale === l.code}
          title={l.label}
          onClick={() => dispatch({ type: "SET_LOCALE", locale: l.code })}
          whileTap={{ scale: 0.9 }}
          transition={spring}
          className={`relative h-8 rounded-full font-mono text-[11px] ${compact ? "px-2" : "px-3"} ${
            locale === l.code ? "text-night" : "text-paper/70 hover:text-paper"
          }`}
        >
          {locale === l.code && <motion.span layoutId="locale-pill" transition={spring} className="absolute inset-0 rounded-full bg-paper" />}
          <span className="relative">{l.label}</span>
        </motion.button>
      ))}
    </div>
  );
}
