"use client";
/**
 * Portfolio UI + scene state, as one typed surface for React.
 *
 * The state itself lives in the tiny external store in `src/state/machine.ts`, which the
 * Three.js engine also subscribes to directly, so the DOM chrome and the Cala 3D scene
 * always agree. Components select the slice they need with `usePortfolio(s => s.lights)`,
 * so they only re-render when that slice changes; a toggle never re-renders the page.
 *
 *   activeSection   "01".."05"          which chapter is being read (or sailed)
 *   lights          "on" | "off"        rag paper by day / night-watch chart; persisted
 *   soundAndMotion  "on" | "off"        master switch; "off" by default under reduced motion
 *   activeDrawer    "none" | "project" | "approach" | "contacts"
 *   activeProjectId string              id from `projects` (src/data/profile.ts)
 */
import { useEffect, type ReactNode } from "react";
import {
  dispatch,
  getState,
  hydratePrefs,
  subscribe,
  useApp,
  type ActiveSection,
  type AppState,
  type CameraPreset,
  type DrawerId,
  type Lights,
  type SoundAndMotion,
} from "@/state/machine";
import { projects } from "@/data/profile";

export type { ActiveSection, CameraPreset, DrawerId, Lights, SoundAndMotion };
export type PortfolioState = Pick<
  AppState,
  "activeSection" | "lights" | "soundAndMotion" | "activeDrawer" | "activeProjectId" | "cameraPreset"
>;

/** Select one slice of state. Re-renders only when the selected value changes. */
export const usePortfolio = <T,>(selector: (s: AppState) => T): T => useApp(selector);

/** Element that opened the current drawer, so Esc / close can hand focus back to it. */
let drawerTrigger: HTMLElement | null = null;

export const portfolio = {
  setLights: (lights: Lights) => dispatch({ type: "SET_LIGHTS", lights }),
  toggleLights: () => dispatch({ type: "TOGGLE_LIGHTS" }),
  setSoundAndMotion: (value: SoundAndMotion) => dispatch({ type: "SET_SOUND_MOTION", value, user: true }),
  toggleSoundAndMotion: () => dispatch({ type: "TOGGLE_SOUND_MOTION" }),
  setSection: (section: ActiveSection) => dispatch({ type: "SET_SECTION", section }),
  setCamera: (preset: CameraPreset) => dispatch({ type: "SET_CAMERA", preset }),
  setProject: (id: string) => dispatch({ type: "SET_PROJECT", id }),
  cycleProject: (dir: 1 | -1) => dispatch({ type: "CYCLE_PROJECT", dir }),
  openDrawer(drawer: Exclude<DrawerId, "none">, opts: { projectId?: string; trigger?: Element | null } = {}) {
    const el = opts.trigger ?? (typeof document !== "undefined" ? document.activeElement : null);
    drawerTrigger = el instanceof HTMLElement && el !== document.body ? el : null;
    dispatch({ type: "OPEN_DRAWER", drawer, projectId: opts.projectId });
  },
  /** Close the open drawer and restore focus to whatever opened it. */
  closeDrawer() {
    if (getState().activeDrawer === "none") return;
    dispatch({ type: "CLOSE_DRAWER" });
    const back = drawerTrigger;
    drawerTrigger = null;
    if (back?.isConnected) requestAnimationFrame(() => back.focus({ preventScroll: true }));
  },
};

export const activeProject = (s: AppState) => projects.find((p) => p.id === s.activeProjectId) ?? projects[0];

/**
 * Mount once near the root. Restores preferences, defaults Sound & motion to "off" for
 * visitors who ask for reduced motion, and mirrors `lights` / `soundAndMotion` onto <html>
 * (data-lights, data-motion) so pure CSS can follow them without React.
 */
export function PortfolioStateProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) dispatch({ type: "SET_SOUND_MOTION", value: "off" });
    hydratePrefs(); // an explicit, stored choice wins over the media query
    const onMq = () => {
      if (!getState().motionChosen) dispatch({ type: "SET_SOUND_MOTION", value: mq.matches ? "off" : "on" });
    };
    mq.addEventListener("change", onMq);

    const root = document.documentElement;
    let last = { lights: "", motion: "" };
    const sync = () => {
      const s = getState();
      if (s.lights !== last.lights) {
        root.dataset.lights = s.lights;
        root.style.colorScheme = s.lights === "on" ? "light" : "dark";
        document.querySelector('meta[name="theme-color"]')?.setAttribute("content", s.lights === "on" ? "#070707" : "#0A0605");
      }
      if (s.soundAndMotion !== last.motion) root.dataset.motion = s.soundAndMotion;
      last = { lights: s.lights, motion: s.soundAndMotion };
    };
    sync();
    const unsub = subscribe(sync);
    return () => {
      unsub();
      mq.removeEventListener("change", onMq);
    };
  }, []);
  return <>{children}</>;
}
