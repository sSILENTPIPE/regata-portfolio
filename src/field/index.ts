/** The field, with Three.js: loaded after the first paint. */
import { Field } from "./Field";
import type { Maps } from "./map";
import type { Parts } from "./parts";
import { Readings } from "./Readings";

export type { Readings };

export async function light(root: HTMLElement, text: HTMLElement, maps: Maps, parts: Parts, dec: string) {
  const field = new Field(root.querySelector<HTMLCanvasElement>("[data-gl]")!, maps);
  try {
    await field.compile();
    return new Readings(root, text, field, parts, dec);
  } catch (reason) {
    field.dispose();
    throw reason;
  }
}
