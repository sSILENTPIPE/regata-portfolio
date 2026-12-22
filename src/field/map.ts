/** The two maps the field is made of, as numbers. Baked by docs/signal/study/bake.py. */
import meta from "./bay.json";
import bay from "./bay.png";
import island from "./island.png";

/** Red is height. In the bay, green and blue are the light that reaches each cell from l'Avançada and from Formentor. */
export interface Relief {
  px: Uint8ClampedArray;
  w: number;
  h: number;
  west: number;
  east: number;
  north: number;
  south: number;
  /** Metres that 255 stands for. */
  hmax: number;
}
export type Maps = { bay: Relief; island: Relief };

/** A byte of a map as metres. Under 3 is sea: private modes blur what a page reads back, and no coast may move. */
export const metres = (byte: number, hmax: number) => (byte < 3 ? -1 : ((byte - 1) / 254) ** 2 * hmax);

async function read(src: string, about: Omit<Relief, "px">): Promise<Relief> {
  const answer = await fetch(src);
  if (!answer.ok) throw new Error(`map ${answer.status}`);
  const picture = await createImageBitmap(await answer.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  const canvas = Object.assign(document.createElement("canvas"), { width: picture.width, height: picture.height });
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("no canvas");
  ctx.drawImage(picture, 0, 0);
  const px = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  // the northern edge is all sea: anything else there, and the browser is hiding the pixels from the page
  for (let i = 0; i < canvas.width; i += 16) if (px[i * 4] > 2) throw new Error("map unreadable");
  return { ...about, px };
}

export async function loadMaps(): Promise<Maps> {
  const { island: small, ...large } = meta;
  const [a, b] = await Promise.all([read(bay.src, large), read(island.src, small)]);
  return { bay: a, island: b };
}
