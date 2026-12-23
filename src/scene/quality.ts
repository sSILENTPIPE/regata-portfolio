import type { Tier } from "@/lib/tier";

/** How much of the cove a tier draws (src/lib/tier.ts): so many points on the water, on land and in the wake. */
export interface Quality {
  sea: number;
  land: number;
  wake: number;
  /** How wide a dot is, for the light it gives. */
  grain: number;
  /** The highest pixel ratio. Edges are smoothed here, which costs more than points do. */
  ratio: number;
}

export const QUALITY: Record<Tier, Quality> = {
  high: { sea: 96e3, land: 100e3, wake: 4000, grain: 0.88, ratio: 2 },
  medium: { sea: 62e3, land: 72e3, wake: 2800, grain: 0.82, ratio: 2 },
  low: { sea: 34e3, land: 40e3, wake: 1800, grain: 0.66, ratio: 1.75 },
  least: { sea: 20e3, land: 22e3, wake: 1800, grain: 0.66, ratio: 1.25 },
};
/** The light of all the points together is that of so many. With fewer, each has more of it, and is wider. */
export const PLAIN = { sea: 62e3, land: 72e3, wake: 2800 } as const;
