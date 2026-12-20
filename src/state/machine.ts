/**
 * App state machine.
 *
 * The editorial chart is the DEFAULT phase (rendered on the server, readable at the first
 * pixel). The 3D cove is opt-in: EXIT_EDITORIAL starts the engine.
 *
 *            LOADED              START
 *  loading ───────────▶ intro ───────────▶ explore ◀──┐
 *     │                   │                  │  ▲     │ CLOSE_INSPECTOR
 *     │ FORCE_EDITORIAL   │ FORCE_EDITORIAL  │  │     │
 *     ▼                   ▼                  ▼  │     │
 *  editorial ◀────────────┴──── SET_MODE ── inspecting(zone)
 *
 * Orthogonal state (valid in any phase): locale, quality, chartOpen, activeZone (proximity),
 * and the shared UI/scene state that both the DOM chrome and the 3D cove read:
 * lights (paper / night-watch), soundAndMotion (master switch), activeDrawer,
 * activeProjectId, activeSection and cameraPreset. React reads it through
 * src/context/PortfolioStateContext.tsx with per-slice selectors. Telemetry (speed/heading/fps)
 * is NOT in this store: it changes every frame and is pushed to the HUD via
 * the telemetry channel below so React never re-renders at 60 Hz.
 */
import { useSyncExternalStore } from "react";
import { projects, zones, type LocaleCode, type ZoneId } from "@/data/profile";

/** "01".."05" for a zone, in chart order. */
export const sectionOf = (zone: ZoneId): ActiveSection => `0${zones.find((z) => z.id === zone)!.index}` as ActiveSection;
/** The zone behind a section number. */
export const zoneOf = (section: ActiveSection): ZoneId => zones[Number(section) - 1].id;

export type Phase = "loading" | "intro" | "explore" | "inspecting" | "editorial";
export type Quality = "low" | "med" | "high";
export type EditorialReason = "user" | "reduced-motion" | "no-webgl" | "low-power" | "low-fps" | null;
export type ActiveSection = "01" | "02" | "03" | "04" | "05";
export type Lights = "on" | "off";
export type SoundAndMotion = "on" | "off";
export type DrawerId = "none" | "project" | "approach" | "contacts";
export type CameraPreset = "profile" | "deck" | "stern" | "chart";

export interface AppState {
  phase: Phase;
  /** Zone shown in the inspector (phase === "inspecting"). */
  inspecting: ZoneId | null;
  /** Zone the boat is currently inside (proximity), drives HUD prompt. */
  activeZone: ZoneId | null;
  /** Zones visited at least once – drives the chart's "logbook" ticks. */
  visited: ZoneId[];
  chartOpen: boolean;
  locale: LocaleCode;
  quality: Quality;
  editorialReason: EditorialReason;
  loadProgress: number; // 0..1
  /** "on" = warm rag paper by day; "off" = night-watch chart (and a night scene in 3D). Persisted. */
  lights: Lights;
  /** Master switch for audio cues and non-essential motion. Defaults to "off" under reduced motion. */
  soundAndMotion: SoundAndMotion;
  /** True once the visitor chose soundAndMotion themselves (only then is it persisted). */
  motionChosen: boolean;
  activeDrawer: DrawerId;
  activeProjectId: string;
  activeSection: ActiveSection;
  cameraPreset: CameraPreset;
  secretFound: boolean;
  /** Request for the engine to sail to a zone (from chart / keyboard 1–5). Consumed by the engine. */
  autopilot: ZoneId | null;
}

export type Action =
  | { type: "PROGRESS"; value: number }
  | { type: "LOADED" }
  | { type: "START" }
  | { type: "FORCE_EDITORIAL"; reason: EditorialReason }
  | { type: "EXIT_EDITORIAL" }
  | { type: "ENTER_ZONE"; zone: ZoneId | null }
  | { type: "OPEN_INSPECTOR"; zone: ZoneId }
  | { type: "CLOSE_INSPECTOR" }
  | { type: "TOGGLE_CHART"; open?: boolean }
  | { type: "AUTOPILOT"; zone: ZoneId | null }
  | { type: "SET_LOCALE"; locale: LocaleCode }
  | { type: "SET_QUALITY"; quality: Quality }
  | { type: "SET_LIGHTS"; lights: Lights }
  | { type: "TOGGLE_LIGHTS" }
  | { type: "SET_SOUND_MOTION"; value: SoundAndMotion; user?: boolean }
  | { type: "TOGGLE_SOUND_MOTION" }
  | { type: "OPEN_DRAWER"; drawer: Exclude<DrawerId, "none">; projectId?: string }
  | { type: "CLOSE_DRAWER" }
  | { type: "SET_PROJECT"; id: string }
  | { type: "CYCLE_PROJECT"; dir: 1 | -1 }
  | { type: "SET_SECTION"; section: ActiveSection }
  | { type: "SET_CAMERA"; preset: CameraPreset }
  | { type: "SECRET_FOUND" };

export const initialState: AppState = {
  phase: "editorial",
  inspecting: null,
  activeZone: null,
  visited: [],
  chartOpen: false,
  locale: "es",
  quality: "med",
  editorialReason: null,
  loadProgress: 0,
  lights: "on",
  soundAndMotion: "on",
  motionChosen: false,
  activeDrawer: "none",
  activeProjectId: projects[0].id,
  activeSection: "01",
  cameraPreset: "stern",
  secretFound: false,
  autopilot: null,
};

export function reducer(s: AppState, a: Action): AppState {
  switch (a.type) {
    case "PROGRESS":
      return s.phase === "loading" ? { ...s, loadProgress: Math.max(s.loadProgress, a.value) } : s;
    case "LOADED":
      return s.phase === "loading" ? { ...s, phase: "intro", loadProgress: 1 } : s;
    case "START":
      return s.phase === "intro" ? { ...s, phase: "explore" } : s;
    case "FORCE_EDITORIAL":
      return { ...s, phase: "editorial", editorialReason: a.reason, inspecting: null, chartOpen: false, autopilot: null };
    case "EXIT_EDITORIAL":
      // Only allowed if the device can render WebGL at all.
      if (s.phase !== "editorial" || s.editorialReason === "no-webgl") return s;
      return { ...s, phase: "loading", loadProgress: 0, editorialReason: null };
    case "ENTER_ZONE": {
      if (s.activeZone === a.zone) return s;
      const visited = a.zone && !s.visited.includes(a.zone) ? [...s.visited, a.zone] : s.visited;
      return { ...s, activeZone: a.zone, visited, activeSection: a.zone ? sectionOf(a.zone) : s.activeSection };
    }
    case "OPEN_INSPECTOR":
      if (s.phase !== "explore" && s.phase !== "inspecting") return s;
      return {
        ...s,
        activeDrawer: "none",
        activeSection: sectionOf(a.zone),
        phase: "inspecting",
        inspecting: a.zone,
        chartOpen: false,
        autopilot: null,
        visited: s.visited.includes(a.zone) ? s.visited : [...s.visited, a.zone],
      };
    case "CLOSE_INSPECTOR":
      return s.phase === "inspecting" ? { ...s, phase: "explore", inspecting: null } : s;
    case "TOGGLE_CHART":
      if (s.phase !== "explore" && s.phase !== "inspecting") return s;
      return { ...s, chartOpen: a.open ?? !s.chartOpen };
    case "AUTOPILOT":
      if (s.phase !== "explore" && s.phase !== "inspecting") return s;
      return { ...s, autopilot: a.zone, chartOpen: false, phase: "explore", inspecting: null };
    case "SET_LOCALE":
      return { ...s, locale: a.locale };
    case "SET_QUALITY":
      return { ...s, quality: a.quality };
    case "SET_LIGHTS":
      return s.lights === a.lights ? s : { ...s, lights: a.lights };
    case "TOGGLE_LIGHTS":
      return { ...s, lights: s.lights === "on" ? "off" : "on" };
    case "SET_SOUND_MOTION":
      if (s.soundAndMotion === a.value && (!a.user || s.motionChosen)) return s;
      return { ...s, soundAndMotion: a.value, motionChosen: s.motionChosen || !!a.user };
    case "TOGGLE_SOUND_MOTION":
      return { ...s, soundAndMotion: s.soundAndMotion === "on" ? "off" : "on", motionChosen: true };
    case "OPEN_DRAWER": {
      const inspecting = s.phase === "inspecting";
      return {
        ...s,
        activeDrawer: a.drawer,
        activeProjectId: a.projectId && projects.some((p) => p.id === a.projectId) ? a.projectId : s.activeProjectId,
        chartOpen: false,
        phase: inspecting ? "explore" : s.phase,
        inspecting: inspecting ? null : s.inspecting,
      };
    }
    case "CLOSE_DRAWER":
      return s.activeDrawer === "none" ? s : { ...s, activeDrawer: "none" };
    case "SET_PROJECT":
      return projects.some((p) => p.id === a.id) && s.activeProjectId !== a.id ? { ...s, activeProjectId: a.id } : s;
    case "CYCLE_PROJECT": {
      const i = projects.findIndex((p) => p.id === s.activeProjectId);
      const next = projects[(i + a.dir + projects.length) % projects.length];
      return next.id === s.activeProjectId ? s : { ...s, activeProjectId: next.id };
    }
    case "SET_SECTION":
      return s.activeSection === a.section ? s : { ...s, activeSection: a.section };
    case "SET_CAMERA":
      return s.cameraPreset === a.preset ? s : { ...s, cameraPreset: a.preset };
    case "SECRET_FOUND":
      return { ...s, secretFound: true };
  }
}

/* ---------------- tiny store (no external dependency) ---------------- */

type Listener = () => void;
let state = initialState;
const listeners = new Set<Listener>();

export function dispatch(a: Action) {
  const next = reducer(state, a);
  if (next !== state) {
    state = next;
    listeners.forEach((l) => l());
    persist(next);
  }
}
export const getState = () => state;
export function subscribe(l: Listener) {
  listeners.add(l);
  return () => void listeners.delete(l);
}
export function useApp<T>(selector: (s: AppState) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state), () => selector(initialState));
}

/** Restore user preferences (not navigation state) from localStorage. */
export function hydratePrefs() {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem("regata:prefs");
    if (!raw) return;
    const p = JSON.parse(raw) as Partial<Pick<AppState, "locale" | "quality" | "lights">> & { motion?: SoundAndMotion };
    if (p.locale) dispatch({ type: "SET_LOCALE", locale: p.locale });
    if (p.quality) dispatch({ type: "SET_QUALITY", quality: p.quality });
    if (p.lights === "on" || p.lights === "off") dispatch({ type: "SET_LIGHTS", lights: p.lights });
    if (p.motion === "on" || p.motion === "off") dispatch({ type: "SET_SOUND_MOTION", value: p.motion, user: true });
  } catch {
    /* ignore corrupted prefs */
  }
}
function persist(s: AppState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      "regata:prefs",
      JSON.stringify({ locale: s.locale, quality: s.quality, lights: s.lights, motion: s.motionChosen ? s.soundAndMotion : undefined })
    );
  } catch {
    /* private mode */
  }
}

/* ---------------- telemetry channel (per-frame, outside React) ---------------- */

export interface Telemetry {
  kts: number;
  hdg: number; // degrees 0..359
  twa: number; // true wind angle, degrees -180..180
  fps: number;
  heel: number;
  inIrons: boolean;
  windFrom: number; // degrees
  windKts: number;
  x: number;
  z: number;
}
const telemetry: Telemetry = { kts: 0, hdg: 0, twa: 0, fps: 60, heel: 0, inIrons: false, windFrom: 300, windKts: 12, x: 0, z: 14 };
const tListeners = new Set<(t: Telemetry) => void>();
export function pushTelemetry(t: Partial<Telemetry>) {
  Object.assign(telemetry, t);
  tListeners.forEach((l) => l(telemetry));
}
export function onTelemetry(l: (t: Telemetry) => void) {
  tListeners.add(l);
  return () => void tListeners.delete(l);
}
