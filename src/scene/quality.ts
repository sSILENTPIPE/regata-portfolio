/** How much of the cove is drawn. A slow picture takes it down a step by itself (Engine.pace). */
export interface Quality {
  /** Upper clamp for devicePixelRatio. */
  dpr: number;
  /** Shares of the points on the water and in the wake. */
  sea: number;
  wake: number;
  trees: number;
  antialias: boolean;
}

export const QUALITY = {
  low: { dpr: 1, sea: 0.55, wake: 0.6, trees: 300, antialias: false },
  med: { dpr: 1.75, sea: 0.85, wake: 0.8, trees: 600, antialias: true },
  high: { dpr: 2, sea: 1, wake: 1, trees: 900, antialias: true },
} as const satisfies Record<string, Quality>;

/** A first guess, from what the device says about itself. */
export function detectQuality(): Quality {
  const { deviceMemory: memory = 4, hardwareConcurrency: cores = 4 } = navigator as Navigator & { deviceMemory?: number };
  if (cores <= 2 || memory <= 2) return QUALITY.low;
  return matchMedia("(pointer: coarse)").matches || cores <= 4 || memory <= 4 ? QUALITY.med : QUALITY.high;
}
