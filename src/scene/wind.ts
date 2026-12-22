/**
 * The wind. It comes from 300°, as it always did here, and veers slowly. Gusts drift down it: the sea shows them (GUST in
 * sea.ts) from the same noise the boat feels them by, so they can be seen before they arrive.
 */
import { hash, smooth } from "./height";

const MEAN = (300 * Math.PI) / 180;
export const CELLS = 64; // of noise, along each side
export const PERIOD = 384; // metres until the pattern repeats
export const GUST = [0.5, 0.78] as const; // noise at which a gust begins, and at which it is all there

/** Smooth noise that fits together at its edges, 0 to 255. */
function tile() {
  const sum = new Float32Array(CELLS * CELLS);
  [[7, 1], [14, 0.45], [28, 0.2]].forEach(([n, amp], salt) => {
    const at = (i: number, j: number) => hash((i % n) + salt * 31, (j % n) + salt * 17);
    for (let y = 0; y < CELLS; y++)
      for (let x = 0; x < CELLS; x++) {
        const u = (x / CELLS) * n, v = (y / CELLS) * n, i = u | 0, j = v | 0, f = smooth(0, 1, u - i), g = smooth(0, 1, v - j);
        sum[y * CELLS + x] += amp * ((at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g);
      }
  });
  const low = Math.min(...sum), high = Math.max(...sum);
  return Uint8Array.from(sum, (v) => Math.round(((v - low) / (high - low)) * 255));
}

export class Wind {
  readonly noise = tile();
  /** Where it comes from, in radians, and how hard it blows between two gusts, in m/s. */
  from = MEAN;
  speed = 6.2;
  /** How far the gusts have drifted, in metres. */
  readonly drift = { x: 0, z: 0 };
  private t: number;

  /** `seed`, 0 to 1: every round has another wind. */
  constructor(seed = Math.random()) {
    this.t = seed * 1000;
    this.drift.x = seed * PERIOD;
    this.drift.z = ((seed * 7.3) % 1) * PERIOD;
    this.step(0);
  }

  step(dt: number) {
    const t = (this.t += dt);
    this.from = MEAN + Math.sin(t * 0.045) * 0.16 + Math.sin(t * 0.17) * 0.04;
    this.speed = 6.2 + Math.sin(t * 0.13) * 0.9;
    const go = this.speed * 0.8 * dt; // a gust is a little slower than its wind
    this.drift.x = (this.drift.x - Math.sin(this.from) * go + PERIOD) % PERIOD;
    this.drift.z = (this.drift.z + Math.cos(this.from) * go + PERIOD) % PERIOD;
  }

  /** How much of a gust is at a place, 0 to 1. Read between four cells, like the graphics card does. */
  gust(x: number, z: number) {
    const u = ((x - this.drift.x) / PERIOD) * CELLS - 0.5, v = ((z - this.drift.z) / PERIOD) * CELLS - 0.5;
    const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, round = (n: number) => ((n % CELLS) + CELLS) % CELLS;
    const at = (a: number, b: number) => this.noise[round(b) * CELLS + round(a)] / 255;
    return smooth(GUST[0], GUST[1], (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g);
  }

  /** What the boat has: stronger in a gust, and from a little farther right. */
  at(x: number, z: number) {
    const g = this.gust(x, z);
    return { from: this.from + (g - 0.3) * 0.1, speed: this.speed * (0.9 + 0.42 * g), gust: g };
  }
}
