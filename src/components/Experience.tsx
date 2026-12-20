"use client";
import { useEffect, useRef } from "react";
import { dispatch, getState, useApp } from "@/state/machine";
import { glideTo } from "./Instruments";
import { portfolio } from "@/context/PortfolioStateContext";
import { dirOf, getDict } from "@/i18n";
import { zones } from "@/data/profile";
import { detectEditorialReason, detectQuality } from "@/scene/quality";
import type { Engine } from "@/scene/Engine";
import { Preloader } from "./Preloader";
import { HUD } from "./HUD";
import { Inspector } from "./Inspector";
import { ChartDrawer } from "./ChartDrawer";
import { EditorialMode } from "./EditorialMode";
import { Toasts } from "./Toasts";
import { ChartDefs } from "./ChartArt";
import { BottomBar, TopBar } from "./chrome/TelemetryBar";
import { Drawers } from "./chrome/Drawers";
import { CameraPresets } from "./HUD";

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "KeyB", "KeyA"];

/**
 * Root orchestrator: boot detection, engine lifecycle, global shortcuts, <html lang/dir>.
 * Keyboard: Esc closes the open drawer (focus returns to its trigger), then the inspector /
 * chart; ← → cycle projects while Project info is open. Nothing fires while typing in an
 * input, textarea or select.
 */
export function Experience() {
  const phase = useApp((s) => s.phase);
  const locale = useApp((s) => s.locale);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldActive = phase !== "editorial";
  const drawerOpen = useApp((s) => s.activeDrawer !== "none");

  // boot: prefs → device detection → maybe editorial
  useEffect(() => {
    let hadPrefs = false;
    try {
      hadPrefs = !!localStorage.getItem("regata:prefs");
    } catch {
      /* storage blocked (private mode / sandboxed frame) */
    }
    if (!hadPrefs) {
      const nav = navigator.language.slice(0, 2);
      if (nav === "ca" || nav === "en" || nav === "fr" || nav === "ar") dispatch({ type: "SET_LOCALE", locale: nav });
      dispatch({ type: "SET_QUALITY", quality: detectQuality() });
    }
    // the editorial page is the default; the 3D cove opens on request (top bar, or ?mode=world)
    const reason = detectEditorialReason();
    if (reason === "no-webgl") dispatch({ type: "FORCE_EDITORIAL", reason });
    else if (new URLSearchParams(location.search).get("mode") === "world" && reason !== "reduced-motion") dispatch({ type: "EXIT_EDITORIAL" });
  }, []);

  // engine lifecycle: created when the world is active, fully disposed otherwise
  useEffect(() => {
    if (!worldActive || !canvasRef.current) return;
    let engine: Engine | null = null;
    let cancelled = false;
    import("@/scene/Engine").then(({ Engine }) => {
      if (cancelled || !canvasRef.current) return;
      engine = new Engine(canvasRef.current);
      engine.init().catch((err) => {
        console.error("[regata] engine init failed", err);
        dispatch({ type: "FORCE_EDITORIAL", reason: "no-webgl" });
      });
    });
    return () => {
      cancelled = true;
      engine?.dispose();
    };
  }, [worldActive]);

  // html lang/dir + title follow the locale
  useEffect(() => {
    const d = getDict(locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = dirOf(locale);
    document.title = d.meta.title;
  }, [locale]);

  // global shortcuts (steering keys live in the engine)
  useEffect(() => {
    let konami = 0;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return;
      konami = e.code === KONAMI[konami] ? konami + 1 : e.code === KONAMI[0] ? 1 : 0;
      if (konami === KONAMI.length) {
        konami = 0;
        portfolio.toggleLights();
      }
      const s = getState();
      if (s.activeDrawer !== "none") {
        if (e.key === "Escape") {
          e.preventDefault();
          portfolio.closeDrawer();
        } else if (s.activeDrawer === "project" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
          if (e.metaKey || e.ctrlKey || e.altKey) return;
          e.preventDefault();
          const rtl = document.documentElement.dir === "rtl";
          portfolio.cycleProject((e.key === "ArrowRight") !== rtl ? 1 : -1);
        }
        return;
      }
      if (e.key === "Escape") {
        if (s.phase === "inspecting") dispatch({ type: "CLOSE_INSPECTOR" });
        else if (s.chartOpen) dispatch({ type: "TOGGLE_CHART", open: false });
        return;
      }
      if (s.phase === "intro" && e.key === "Enter" && !(el instanceof HTMLButtonElement)) {
        dispatch({ type: "START" });
        return;
      }
      // page: ArrowUp / ArrowDown step between sections 01–05. Inside a long section the arrows
      // still scroll normally; only at its edge do they glide to the next or previous one.
      if (
        s.phase === "editorial" &&
        (e.key === "ArrowDown" || e.key === "ArrowUp") &&
        !e.defaultPrevented &&
        !(e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) &&
        !el?.closest("a,button,[role=radiogroup],[role=listbox],[role=slider],[role=region][tabindex],[role=dialog]")
      ) {
        const i = zones.findIndex((z) => z.index === Number(s.activeSection));
        const sec = document.getElementById(`zone-${zones[i]?.id}`);
        if (sec) {
          const r = sec.getBoundingClientRect();
          const down = e.key === "ArrowDown";
          const atEdge = down ? r.bottom <= window.innerHeight - 44 + 4 : r.top >= 56 - 4;
          const next = zones[i + (down ? 1 : -1)];
          if (atEdge && next) {
            e.preventDefault();
            glideTo(next.id);
          }
        }
        return;
      }
      if (s.phase !== "explore" && s.phase !== "inspecting") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const isButton = el instanceof HTMLButtonElement || el instanceof HTMLAnchorElement;
      if ((e.code === "KeyE" || (e.key === "Enter" && !isButton)) && s.activeZone && s.phase === "explore") dispatch({ type: "OPEN_INSPECTOR", zone: s.activeZone });
      else if (e.code === "KeyC") dispatch({ type: "TOGGLE_CHART" });
      else if (e.code === "KeyM") portfolio.toggleSoundAndMotion();
      else if (/^Digit[1-5]$/.test(e.code)) {
        const z = zones.find((z) => z.index === Number(e.code.slice(5)));
        if (z) dispatch({ type: "AUTOPILOT", zone: z.id });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <ChartDefs />
      {/* everything behind an open drawer is inert, so the dialog is truly modal */}
      <div inert={drawerOpen}>
        {worldActive && (
          <div className="fixed inset-0 bg-night">
            <canvas ref={canvasRef} className="block size-full touch-none" aria-hidden />
          </div>
        )}
        <EditorialMode hidden={worldActive} />
        <TopBar mode={worldActive ? "world" : "page"} />
        {worldActive && (
          <>
            <HUD />
            <CameraPresets />
            <ChartDrawer />
            <Inspector />
            <Preloader />
            <Toasts />
          </>
        )}
        <BottomBar mode={worldActive ? "world" : "page"} />
      </div>
      <Drawers />
    </>
  );
}
