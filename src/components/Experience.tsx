"use client";
import { useEffect, useRef } from "react";
import { dispatch, getState, hydratePrefs, useApp } from "@/state/machine";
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

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "KeyB", "KeyA"];

/** Root orchestrator: boot detection, engine lifecycle, global shortcuts, <html lang/dir>. */
export function Experience() {
  const phase = useApp((s) => s.phase);
  const locale = useApp((s) => s.locale);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldActive = phase !== "editorial";

  // boot: prefs → device detection → maybe editorial
  useEffect(() => {
    let hadPrefs = false;
    try {
      hadPrefs = !!localStorage.getItem("regata:prefs");
    } catch {
      /* storage blocked (private mode / sandboxed frame) */
    }
    hydratePrefs();
    if (!hadPrefs) {
      const nav = navigator.language.slice(0, 2);
      if (nav === "ca" || nav === "en" || nav === "fr" || nav === "ar") dispatch({ type: "SET_LOCALE", locale: nav });
      dispatch({ type: "SET_QUALITY", quality: detectQuality() });
    }
    // the editorial page is the default; the 3D cove opens on request (top bar, or ?mode=world)
    const reason = detectEditorialReason();
    if (reason === "no-webgl") dispatch({ type: "FORCE_EDITORIAL", reason });
    else if (new URLSearchParams(location.search).get("mode") === "world" && reason !== "reduced-motion") dispatch({ type: "EXIT_EDITORIAL" });
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const onMq = () => mq.matches && getState().phase !== "editorial" && dispatch({ type: "FORCE_EDITORIAL", reason: "reduced-motion" });
    mq.addEventListener("change", onMq);
    return () => mq.removeEventListener("change", onMq);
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
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      konami = e.code === KONAMI[konami] ? konami + 1 : e.code === KONAMI[0] ? 1 : 0;
      if (konami === KONAMI.length) {
        konami = 0;
        dispatch({ type: "TOGGLE_NIGHT" });
      }
      const s = getState();
      if (e.key === "Escape") {
        if (s.phase === "inspecting") dispatch({ type: "CLOSE_INSPECTOR" });
        else if (s.chartOpen) dispatch({ type: "TOGGLE_CHART", open: false });
        return;
      }
      if (s.phase === "intro" && e.key === "Enter" && !(el instanceof HTMLButtonElement)) {
        dispatch({ type: "START" });
        return;
      }
      if (s.phase !== "explore" && s.phase !== "inspecting") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const isButton = el instanceof HTMLButtonElement || el instanceof HTMLAnchorElement;
      if ((e.code === "KeyE" || (e.key === "Enter" && !isButton)) && s.activeZone && s.phase === "explore") dispatch({ type: "OPEN_INSPECTOR", zone: s.activeZone });
      else if (e.code === "KeyC") dispatch({ type: "TOGGLE_CHART" });
      else if (e.code === "KeyM") dispatch({ type: s.audio.enabled ? "TOGGLE_MUTE" : "ENABLE_AUDIO" });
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
      {worldActive && (
        <div className="fixed inset-0 bg-night">
          <canvas ref={canvasRef} className="block size-full touch-none" aria-hidden />
        </div>
      )}
      <EditorialMode hidden={worldActive} />
      {worldActive && (
        <>
          <HUD />
          <ChartDrawer />
          <Inspector />
          <Preloader />
          <Toasts />
        </>
      )}
    </>
  );
}
