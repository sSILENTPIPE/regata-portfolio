/** The points: rows along parallels of latitude, like scan lines. The same ones make every form. */
import { onIsland, SMALL, toXY, PALMA } from "./chart";
import { metres, type Maps, type Relief } from "./map";

/** Numbers per point: position 3, light 2, base, seed, sea, rank, place and brightness on the island 4. */
export const STRIDE = 13;

const ROW = 2.4; // cells between two rows: 141 m
const STEP = 0.42; // cells between two points of a row: 25 m
const SEA = 0.5; // of the points at sea, half are kept
const SHORT = [6.1, 7.6, 5.7]; // where the picture fades out, in miles: west, east, north and south
const EYE = [0.35, 0.55]; // from here

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Always the same points: a small random generator with a fixed start. */
function dice(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

export function scatter({ bay, island }: Maps): Float32Array {
  const { px, w, h, hmax } = bay, roll = dice(4711);
  const all = new Float32Array(Math.ceil(h / ROW) * Math.ceil(w / STEP) * STRIDE);
  const lon = (x: number) => bay.west + ((bay.east - bay.west) * x) / w, lat = (y: number) => bay.north + ((bay.south - bay.north) * y) / h;
  /** Channel k between four cells. */
  const at = (x: number, y: number, k: number) => {
    const i = clamp(x, 0, w - 1.001), j = clamp(y, 0, h - 1.001), a = i | 0, b = j | 0, u = i - a, v = j - b, q = (b * w + a) * 4 + k;
    return (px[q] * (1 - u) + px[q + 4] * u) * (1 - v) + (px[q + w * 4] * (1 - u) + px[q + w * 4 + 4] * u) * v;
  };
  const height = (x: number, y: number) => (Math.max(0, at(x, y, 0) - 1) / 254) ** 2 * hmax;

  let n = 0;
  for (let y = 1; y < h - 1; y += ROW)
    for (let x = 1; x < w - 1; x += STEP) {
      const jx = x + (roll() - 0.5) * STEP * 0.7, sea = px[((y | 0) * w + (jx | 0)) * 4] < 3, keep = roll();
      if (sea && keep > SEA) continue;
      const p = toXY(lat(y), lon(jx)), dx = p[0] - EYE[0], dy = p[1] - EYE[1];
      let fade = 1 - clamp((Math.sqrt((dx / SHORT[dx < 0 ? 0 : 1]) ** 2 + (dy / SHORT[2]) ** 2) - 0.5) / 0.5, 0, 1);
      fade = fade * fade * (3 - 2 * fade);
      if (fade < 0.01) continue;
      const high = sea ? 0 : height(jx, y), slope = sea ? 0 : clamp(0.5 + (high - height(jx - 1.4, y - 0.6)) / 55, 0, 1);
      all.set([p[0], p[1], high / 1852, (at(jx, y, 1) / 255) ** 2 * fade, (at(jx, y, 2) / 255) ** 2 * fade, (sea ? 0.3 : 0.55 + 1.25 * slope) * fade, roll(), sea ? 1 : 0], n++ * STRIDE);
    }
  const points = all.slice(0, n * STRIDE);
  settle(points, n, island);
  return points;
}

/** Every point also gets a rank, and a place on the island: same order, rows from north to south. */
function settle(points: Float32Array, n: number, m: Relief) {
  const cell = (x: number, y: number) => metres(m.px[(clamp(y, 0, m.h - 1) * m.w + clamp(x, 0, m.w - 1)) * 4], m.hmax);
  const land = (x: number, y: number) => Math.max(0, cell(x, y));
  const height = (x: number, y: number) => {
    const a = Math.floor(x - 0.5), b = Math.floor(y - 0.5), u = x - 0.5 - a, v = y - 0.5 - b;
    return (land(a, b) * (1 - u) + land(a + 1, b) * u) * (1 - v) + (land(a, b + 1) * (1 - u) + land(a + 1, b + 1) * u) * v;
  };
  const dry: number[] = [];
  for (let y = 1; y < m.h - 1; y += 2.6) for (let x = 0; x < m.w; x++) if (cell(x, y | 0) >= 0) dry.push(x, y);

  for (let i = 0; i < n; i++) {
    const f = ((i + 0.5) / n) * (dry.length / 2), k = f | 0, x = dry[k * 2] + f - k, y = dry[k * 2 + 1];
    const p = toXY(m.north + ((m.south - m.north) * y) / m.h, m.west + ((m.east - m.west) * x) / m.w), high = height(x, y);
    const coast = [[-1.5, 0], [1.5, 0], [0, -1.5], [0, 1.5]].some(([a, b]) => cell((x + a) | 0, (y + b) | 0) < 0) ? 1 : 0;
    const slope = clamp(0.36 + (high - height(x - 1.6, y - 0.8)) / 300, 0, 1), town = Math.hypot(p[0] - PALMA[0], p[1] - PALMA[1]);
    points.set([(i + 0.5) / n, ...onIsland(p), (high / 1852) * SMALL * 2.6, 0.06 + 0.95 * slope * slope + 0.22 * coast + 0.75 * Math.exp((-town * town) / 3.2)], i * STRIDE + 8);
  }
}

/** A map as a relief, for hiding what lies behind a ridge. */
export function surface(m: Relief, place: (p: [number, number]) => [number, number], scale = 1) {
  const every = 2, W = Math.floor((m.w - 1) / every) + 1, H = Math.floor((m.h - 1) / every) + 1;
  const position = new Float32Array(W * H * 3), index = new Uint16Array((W - 1) * (H - 1) * 6);
  let k = 0;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const high = Math.max(0, metres(m.px[(j * every * m.w + i * every) * 4], m.hmax));
      const p = place(toXY(m.north + ((m.south - m.north) * j * every) / m.h, m.west + ((m.east - m.west) * i * every) / m.w));
      position.set([p[0], p[1], ((high - 9) / 1852) * scale], k++ * 3);
    }
  k = 0;
  for (let j = 0; j < H - 1; j++)
    for (let i = 0; i < W - 1; i++) {
      const a = j * W + i;
      index.set([a, a + W, a + 1, a + 1, a + W, a + W + 1], k++ * 6);
    }
  return { position, index };
}
