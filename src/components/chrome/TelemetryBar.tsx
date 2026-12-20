"use client";
import { profile, zones } from "@/data/profile";
import { useT } from "@/i18n";
import { dispatch, getState } from "@/state/machine";
import { portfolio, usePortfolio, type DrawerId } from "@/context/PortfolioStateContext";
import { uiTick } from "@/lib/uiSound";
import { Odometer, Roll } from "@/components/motion/primitives";
import { LocaleSwitcher } from "../ui";
import { AmbientCompass, glideTo } from "../Instruments";
import { MallorcaClock } from "./MallorcaClock";

type Mode = "page" | "world";

/** Live section counter: re-renders only when the section changes. */
function SectionCounter() {
  const t = useT();
  const section = usePortfolio((s) => s.activeSection);
  return (
    <span className="font-mono text-[11px] tabular-nums text-ink" aria-live="polite" dir="ltr">
      <span className="sr-only">{t.chrome.section} </span>
      <Odometer value={section} className="text-kilo-ink" />
      <span className="text-ink-muted"> / {String(zones.length).padStart(2, "0")}</span>
    </span>
  );
}

function Bearing({ mode }: { mode: Mode }) {
  const t = useT();
  const section = usePortfolio((s) => s.activeSection);
  return <AmbientCompass active={Number(section) - 1} t={t} live={mode === "world"} />;
}

function DrawerTrigger({ drawer, label }: { drawer: Exclude<DrawerId, "none">; label: string }) {
  const open = usePortfolio((s) => s.activeDrawer === drawer);
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={`drawer-${drawer}`}
      onClick={(e) => {
        if (open) return portfolio.closeDrawer();
        uiTick("open");
        portfolio.openDrawer(drawer, { trigger: e.currentTarget });
      }}
      className={`hairline-link text-[13px] transition-colors duration-500 ${open ? "is-underlined text-ink" : "text-ink-muted hover:text-ink"}`}
    >
      <Roll>{label}</Roll>
    </button>
  );
}

function ModeSwitch({ mode }: { mode: Mode }) {
  const t = useT();
  const reason = usePortfolio((s) => s.editorialReason);
  if (mode === "page" && reason === "no-webgl") return null;
  return (
    <button
      type="button"
      onClick={() => dispatch(mode === "page" ? { type: "EXIT_EDITORIAL" } : { type: "FORCE_EDITORIAL", reason: "user" })}
      className="inline-flex h-8 items-center gap-2 rounded-full border border-rule px-3.5 text-[12px] text-ink transition-colors duration-500 hover:border-ink/40"
    >
      <span aria-hidden className="size-1.5 rounded-full bg-kilo" />
      <Roll>{mode === "page" ? t.nav.worldShort : t.hud.editorial}</Roll>
      {mode === "page" && <span className="sr-only"> — {t.nav.world}</span>}
    </button>
  );
}

/**
 * Top chrome: brand + Mallorca time | section counter, position, bearing | drawers + mode.
 * Ultra-thin, translucent, bounded by a hairline. Shared by the page and Cala 3D.
 */
export function TopBar({ mode }: { mode: Mode }) {
  const t = useT();
  return (
    <header className="chrome fixed inset-x-0 top-0 z-40 border-b border-rule">
      <div className="mx-auto grid h-14 max-w-[1440px] grid-cols-[1fr_auto] items-center gap-4 px-5 md:grid-cols-[1fr_auto_1fr] md:px-8">
        <div className="flex min-w-0 items-baseline gap-4">
          <a
            href="#zone-start"
            onClick={(e) => {
              e.preventDefault();
              if (mode === "world") dispatch({ type: "FORCE_EDITORIAL", reason: "user" });
              else glideTo("start");
            }}
            className="truncate font-display text-[1.2rem] leading-none text-ink"
          >
            {profile.name}
            <span className="sr-only"> — {t.chrome.brandHome}</span>
          </a>
          <MallorcaClock label={t.chrome.clock} className="ed-live hidden sm:inline" />
        </div>
        <div className="hidden items-center gap-4 md:flex" role="group" aria-label={t.chrome.position}>
          <SectionCounter />
          <span aria-hidden className="h-3 w-px bg-rule" />
          <span className="hidden font-mono text-[11px] tabular-nums text-ink-muted lg:inline" dir="ltr">
            {profile.places[1].coords}
          </span>
          <span aria-hidden className="hidden h-3 w-px bg-rule lg:block" />
          <Bearing mode={mode} />
        </div>
        <nav aria-label={t.chrome.toolbar} className="flex items-center justify-end gap-4 md:gap-6">
          <span className="md:hidden"><SectionCounter /></span>
          <DrawerTrigger drawer="approach" label={t.chrome.approach} />
          <DrawerTrigger drawer="contacts" label={t.chrome.contacts} />
          <span className="hidden md:block"><ModeSwitch mode={mode} /></span>
        </nav>
      </div>
    </header>
  );
}

function LightsToggle() {
  const t = useT();
  const lights = usePortfolio((s) => s.lights);
  const on = lights === "on";
  const label = on ? t.chrome.lightsOn : t.chrome.lightsOff;
  const toggle = () => {
    uiTick("toggle");
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    const motion = getState().soundAndMotion === "on";
    if (motion && doc.startViewTransition) doc.startViewTransition(() => portfolio.toggleLights());
    else if (motion) {
      // no View Transitions: a 0.45 s colour transition, scoped to this moment only
      const root = document.documentElement;
      root.classList.add("lights-fading");
      portfolio.toggleLights();
      window.setTimeout(() => root.classList.remove("lights-fading"), 500);
    } else portfolio.toggleLights();
  };
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={`${t.chrome.lights}: ${label}`}
      title={t.chrome.lightsHint}
      onClick={toggle}
      className="inline-flex h-8 items-center gap-2 text-[12px] text-ink-muted transition-colors duration-500 hover:text-ink"
    >
      <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.2">
        {on ? (
          <>
            <circle cx="8" cy="8" r="3" fill="var(--color-kilo)" stroke="none" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <line key={a} x1="8" y1="1.2" x2="8" y2="3" transform={`rotate(${a} 8 8)`} />
            ))}
          </>
        ) : (
          <path d="M11.5 10.6A5 5 0 0 1 5.4 4.5a5 5 0 1 0 6.1 6.1Z" fill="var(--color-kilo)" stroke="none" />
        )}
      </svg>
      <span className="hidden sm:inline-flex">
        <Roll>{label}</Roll>
      </span>
    </button>
  );
}

function MotionToggle() {
  const t = useT();
  const v = usePortfolio((s) => s.soundAndMotion);
  const on = v === "on";
  const label = on ? t.chrome.motionOn : t.chrome.motionOff;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => {
        portfolio.toggleSoundAndMotion();
        uiTick("toggle"); // plays only if the switch just turned on
      }}
      className="inline-flex h-8 items-center gap-2 text-[12px] text-ink-muted transition-colors duration-500 hover:text-ink"
    >
      <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
        <path d="M1.5 8c1.6-2.6 3.2-2.6 4.8 0s3.2 2.6 4.8 0 2.4-2 3.4-1" />
        {!on && <line x1="2" y1="14" x2="14" y2="2" stroke="var(--color-regatta)" />}
      </svg>
      <span className="hidden sm:inline-flex">
        <Roll>{label}</Roll>
      </span>
    </button>
  );
}

/** Bottom chrome: languages | Lights · Sound & motion (· mode switch on small screens). */
export function BottomBar({ mode }: { mode: Mode }) {
  const t = useT();
  return (
    <div className="chrome fixed inset-x-0 bottom-0 z-40 border-t border-rule">
      <div className="mx-auto flex h-11 max-w-[1440px] items-center justify-between gap-3 px-5 md:px-8">
        <LocaleSwitcher variant="plain" />
        <div role="group" aria-label={t.chrome.toolbar} className="flex items-center gap-4 md:gap-6">
          <LightsToggle />
          <MotionToggle />
          <span className="md:hidden"><ModeSwitch mode={mode} /></span>
        </div>
      </div>
    </div>
  );
}
