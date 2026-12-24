/** The field, with Three.js: loaded after the first paint. */
import { ratio, type Tier } from "@/lib/tier";
import { Field } from "./Field";
import type { Maps } from "./map";
import type { Parts } from "./parts";
import { Readings } from "./Readings";

export type { Readings };

export async function light(root: HTMLElement, page: HTMLElement, maps: Maps, parts: Parts, dec: string, tier: Tier) {
  const W = root.offsetWidth, H = root.offsetHeight, field = await Field.open(root.querySelector<HTMLCanvasElement>("[data-gl]")!, maps, tier, W, H, ratio(tier, W, H));
  try {
    return new Readings(root, page, field, parts, dec, tier);
  } catch (reason) {
    field.dispose();
    throw reason;
  }
}
