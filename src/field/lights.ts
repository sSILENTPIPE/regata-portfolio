/** The two characters in time: seconds in, brightness out. The shader has the same two (glsl.ts, LAMPS). */
import type { Light } from "./chart";

const mod = (v: number, n: number) => ((v % n) + n) % n;
const step = (a: number, b: number, x: number) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const gate = (t: number, a: number, b: number) => step(a - 0.1, a + 0.1, t) * (1 - step(b - 0.1, b + 0.1, t));

/** Oc(2) 8s: light 4.5, dark 1, light 1.5, dark 1. */
export function occulting(t: number) {
  t = mod(t - 2, 8);
  return 1 - gate(t, 2.5, 3.5) - gate(t, 5, 6);
}

/** Fl(4) 20s: four short flashes, each with an afterglow. */
export function flashing(t: number) {
  t = mod(t, 20);
  let sum = 0;
  for (let i = 0; i < 4; i++) {
    const u = t - 3 * i;
    if (u >= 0) sum += (1 - Math.exp(-u * 30)) * (0.82 * Math.exp(-u * 3.2) + 0.18 * Math.exp(-u * 0.9));
  }
  return sum;
}

/** The same as they are printed on the trace: on or off. */
export const PRINTED: Record<Light, (t: number) => 0 | 1> = {
  a: (t) => { t = mod(t, 8); return (t > 4.5 && t < 5.5) || t > 7 ? 0 : 1; },
  f: (t) => { t = mod(t, 20); return t % 3 < 0.34 && t < 9.5 ? 1 : 0; },
};
