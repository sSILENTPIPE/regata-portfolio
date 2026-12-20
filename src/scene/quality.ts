import type { Quality } from "@/state/machine";

export interface QualityPreset {
  /** Upper clamp for devicePixelRatio. */
  dpr: number;
  waterSegments: number;
  trees: number;
  windStreaks: number;
  waves: number; // number of Gerstner waves evaluated in the water shader (1..4)
  antialias: boolean;
  /** Sun shadow map resolution (halved on touch devices). */
  shadowMap: number;
}

export const QUALITY: Record<Quality, QualityPreset> = {
  low: { dpr: 1, waterSegments: 72, trees: 160, windStreaks: 120, waves: 2, antialias: false, shadowMap: 512 },
  med: { dpr: 1.5, waterSegments: 140, trees: 420, windStreaks: 320, waves: 3, antialias: true, shadowMap: 1024 },
  high: { dpr: 2, waterSegments: 220, trees: 900, windStreaks: 700, waves: 4, antialias: true, shadowMap: 2048 },
};

export const MAX_TREES = QUALITY.high.trees;
export const MAX_STREAKS = QUALITY.high.windStreaks;

/** Picks a starting preset from device signals. Stored user preference wins over this. */
export function detectQuality(): Quality {
  if (typeof window === "undefined") return "med";
  const nav = navigator as Navigator & { deviceMemory?: number };
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const cores = nav.hardwareConcurrency ?? 4;
  const mem = nav.deviceMemory ?? 4;
  if (coarse || cores <= 4 || mem <= 4) return "low";
  if (cores >= 8 && mem >= 8 && window.devicePixelRatio <= 2) return "high";
  return "med";
}

/** Signals that the 3D world should not even be attempted. */
export function detectEditorialReason(): "reduced-motion" | "no-webgl" | "low-power" | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  if (params.get("mode") === "world") return supportsWebGL() ? null : "no-webgl";
  if (!supportsWebGL()) return "no-webgl";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "reduced-motion";
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return "low-power";
  if ((nav.deviceMemory ?? 8) <= 2 || (nav.hardwareConcurrency ?? 8) <= 2) return "low-power";
  return null;
}

export function supportsWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") || c.getContext("webgl");
    const ok = !!gl;
    (gl as WebGLRenderingContext | null)?.getExtension("WEBGL_lose_context")?.loseContext();
    return ok;
  } catch {
    return false;
  }
}
