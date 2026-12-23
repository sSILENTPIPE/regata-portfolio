/** The dot that every point is drawn with, here and in the cove: a small texture, so that one look at it is all a pixel costs. */
import { DataTexture, LinearFilter, RGFormat } from "three";

const SIDE = 64;
const RIM = Math.exp(-4.4);

/**
 * Brightness by the distance from the middle, 0 to 1 at the rim. In focus: a small bright middle in a faint skirt. Out of
 * focus: an even disc that melts away. Neither has an edge.
 */
const SHAPES = [
  (r: number) => (0.88 * (Math.exp(-4.4 * r * r) - RIM)) / (1 - RIM) + 0.12 * (1 - r * r) ** 2,
  (r: number) => { const x = Math.max(0, (r - 0.25) / 0.75); return 1 - x * x * (3 - 2 * x); },
];

/** The light in each of the two, for a dot one pixel wide. The shader needs it to draw the same light at any width. */
export const LIT = SHAPES.map((shape) => {
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += shape((i + 0.5) / 256) * (i + 0.5);
  return ((sum / 256 ** 2) * Math.PI) / 2;
});

/** Red: in focus. Green: out of focus. No smaller copies of it are needed: there is nothing in it that a coarse look could miss. */
export function dot() {
  const px = new Uint8Array(SIDE * SIDE * 2);
  for (let y = 0, i = 0; y < SIDE; y++)
    for (let x = 0; x < SIDE; x++) {
      const r = Math.min(1, Math.hypot(x + 0.5 - SIDE / 2, y + 0.5 - SIDE / 2) / (SIDE / 2));
      for (const shape of SHAPES) px[i++] = Math.round(255 * shape(r));
    }
  const texture = new DataTexture(px, SIDE, SIDE, RGFormat);
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
