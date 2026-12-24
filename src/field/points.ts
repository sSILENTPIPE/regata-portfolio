/**
 * The points. Most lie in rows along parallels of latitude, like scan lines: one at least for every cell of the raster, more
 * of them on steep ground, fewer on the sea. The rest draw what the eye knows a coast by: its shoreline and its crests. The
 * same ones make every form.
 *
 * They are kept in an order in which any first part of them is still the whole bay, evenly. Fewer points: a shorter list.
 */
import { rests } from "@/lib/rest";
import { onIsland, SMALL, toXY, PALMA } from "./chart";
import { metres, type Maps, type Relief } from "./map";

/** Numbers per point: position 3, light 2, base, seed, sea, rank, place and brightness on the island 4, share. */
export const STRIDE = 14;

const LINES = 0.2; // of the points, at most, lie on the shoreline and the crests
const LONE = 0.14; // of them never settle: see `lone` in glsl.ts, which goes by the seed
const SHORT = [6.1, 7.6, 5.7]; // where the picture fades out, in miles: west, east, north and south
const EYE = [0.35, 0.55]; // from here

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const soft = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

/** Always the same points: a small random generator with a fixed start. */
function dice(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

/** How the points are laid out. Lengths in cells of the map: 58.6 m. */
export interface Grain {
  /** About so many points. */
  many: number;
  /** From one row to the next on the sea, and from one dot of the raster to the next. On land there are two rows to that. */
  cell: number;
  /** On the shoreline and the crests, no closer than this. */
  apart: number;
  /** For an upright screen, which looks along the bay: fewer points where it never looks. */
  narrow: boolean;
}

/** The order of some things by a number between 0 and 1. Roughly, in one pass. */
export function by(key: Float32Array, list: Uint32Array, L = 1024) {
  const count = new Uint32Array(L + 1), out = new Uint32Array(list.length), level = (i: number) => Math.max(0, Math.min(L - 1, (key[i] * L) | 0));
  for (const i of list) count[level(i) + 1]++;
  for (let l = 0; l < L; l++) count[l + 1] += count[l];
  for (const i of list) out[count[level(i)]++] = i;
  return out;
}
export function each(n: number) {
  const list = new Uint32Array(n);
  for (let i = 0; i < n; i++) list[i] = i;
  return list;
}

/** A map made soft along its rows and then along its columns. What comes in at the edges is of no matter: nothing is drawn there. */
function soften(from: Float32Array, w: number, kernel: number[]) {
  const sum = kernel.reduce((a, b) => a + b), r = kernel.length >> 1;
  for (const step of [1, w]) {
    const to = from.slice();
    for (let i = r * step; i < from.length - r * step; i++) {
      let v = 0;
      for (let k = -r; k <= r; k++) v += kernel[k + r] * from[i + k * step];
      to[i] = v / sum;
    }
    from = to;
  }
  return from;
}

/**
 * The lines in the relief. For every cell of the map: how much of a crest it is (where the ground bends down across a line), how
 * much of a shore, how far the line runs from its middle, and the direction across it.
 */
async function lines({ px, w, h, hmax }: Relief, rest: () => Promise<void>) {
  const n = w * h, high = new Float32Array(n), dry = new Float32Array(n), crest = new Float32Array(n), shore = new Float32Array(n), way = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    high[i] = Math.max(0, metres(px[i * 4], hmax));
    dry[i] = px[i * 4] < 3 ? 0 : 1;
  }
  await rest();
  const a = soften(high, w, [1, 4, 6, 4, 1]);
  await rest();
  const m = soften(dry, w, [1, 2, 1]);
  for (let y = 1; y < h - 1; y++) {
    await rest();
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, mx = (m[i + 1] - m[i - 1]) / 2, my = (m[i + w] - m[i - w]) / 2, edge = Math.hypot(mx, my);
      if (edge > 0.1) {
        const off = (m[i] - 0.5) / edge;
        shore[i] = Math.exp(-((off / 0.6) ** 2));
        if (shore[i] > 0.05) way.set([(-off * mx) / edge, (-off * my) / edge, mx / edge, my / edge], i * 4);
      }
      if (!dry[i]) continue;
      const xx = a[i + 1] - 2 * a[i] + a[i - 1], yy = a[i + w] - 2 * a[i] + a[i - w], xy = (a[i + w + 1] - a[i + w - 1] - a[i - w + 1] + a[i - w - 1]) / 4;
      const mean = (xx + yy) / 2, r = Math.hypot((xx - yy) / 2, xy), bend = mean - r, turn = Math.atan2(2 * xy, xx - yy) / 2, ax = -Math.sin(turn), ay = Math.cos(turn);
      const strong = clamp((-bend - 0.35 * Math.abs(mean + r) - 1) / 7, 0, 1);
      if (!strong) continue;
      const off = -(((a[i + 1] - a[i - 1]) / 2) * ax + ((a[i + w] - a[i - w]) / 2) * ay) / bend, c = strong * Math.exp(-((off / 0.8) ** 2));
      if (c < 0.05 || c < shore[i]) continue;
      crest[i] = c;
      way.set([off * ax, off * ay, ax, ay], i * 4);
    }
  }
  return { crest, shore, way };
}

/** The points, and the raster they make: its western edge, the width of a cell, its northern edge and the height of a cell, in miles. */
export async function scatter({ bay, island }: Maps, { many, cell: CELL, apart, narrow }: Grain) {
  const { px, w, h, hmax } = bay, roll = dice(4711), rest = rests(), { crest, shore, way } = await lines(bay, rest);
  const lon = (x: number) => bay.west + ((bay.east - bay.west) * x) / w, lat = (y: number) => bay.north + ((bay.south - bay.north) * y) / h;
  /** Channel k between four cells. */
  const at = (x: number, y: number, k: number) => {
    const i = clamp(x, 0, w - 1.001), j = clamp(y, 0, h - 1.001), a = i | 0, b = j | 0, u = i - a, v = j - b, q = (b * w + a) * 4 + k;
    return (px[q] * (1 - u) + px[q + 4] * u) * (1 - v) + (px[q + w * 4] * (1 - u) + px[q + w * 4 + 4] * u) * v;
  };
  const height = (x: number, y: number) => (Math.max(0, at(x, y, 0) - 1) / 254) ** 2 * hmax;
  const fades = (x: number, y: number) => {
    const p = toXY(lat(y), lon(x)), dx = p[0] - EYE[0], dy = p[1] - EYE[1];
    return 1 - soft(0.5, 1, Math.hypot(dx / SHORT[dx < 0 ? 0 : 1], dy / SHORT[2]));
  };
  const aside = (x: number, y: number) => { const p = toXY(lat(y), lon(x)); return narrow ? 1 - 0.75 * soft(3.6, 5, Math.abs((p[0] + 0.1) * 0.72 - (p[1] - 0.8) * 0.69)) : 1; };

  // how much there is to see in each cell of the raster, and on each line
  const cols = Math.floor((w - 1) / CELL), rows = Math.floor((h - 2) / CELL), worth = new Float32Array(cols * rows), old = new Float32Array(cols * rows), wide = CELL / 2.4;
  let cells = 0, sum = 0, drawn = 0;
  for (let j = 0, c = 0; j < rows; j++) {
    await rest();
    for (let i = 0; i < cols; i++, c++) {
      const x = (i + 0.5) * CELL, y = 1 + j * CELL, fade = fades(x, y);
      if (fade < 0.01) continue;
      let v = 0, wet = 0;
      for (const d of [-0.8 * wide, 0, 0.8 * wide]) {
        const k = ((y | 0) * w + ((x + d) | 0)), sea = px[k * 4] < 3;
        if (sea) wet++;
        v += sea ? 0.3 : 0.75 + 0.6 * clamp(Math.abs(height(x + d + 0.7, y) - height(x + d - 0.7, y)) / 60 + Math.abs(height(x + d, y + 0.7) - height(x + d, y - 0.7)) / 60, 0, 1);
      }
      cells++;
      old[c] = wet > 1 ? 2.86 : 5.71; // an even field, twice as dense on land: what the cloud is weighed by
      sum += worth[c] = (v / 3) * (0.4 + 0.6 * fade) * aside(x, y);
    }
  }
  for (let i = 0; i < w * h; i++) drawn += Math.max(crest[i], shore[i]);
  const dense = Math.min(1 / apart, (LINES * many) / drawn), more = Math.max(0, many - cells - dense * drawn) / sum;

  // every point: where it lies, what it is (1 and 2 are the dots of the raster on the sea and on land, 3 a crest, 4 a shore), in which cell, and when its turn comes in the list
  const xs: number[] = [], ys: number[] = [], kind: number[] = [], home: number[] = [], turn: number[] = [], held = new Uint16Array(cols * rows);
  const put = (x: number, y: number, what: number, c: number, when: number) => { xs.push(x); ys.push(y); kind.push(what); home.push(c); turn.push(when); held[c]++; };
  for (let j = 0, c = 0; j < rows; j++) {
    await rest();
    for (let i = 0; i < cols; i++, c++) {
      if (!worth[c]) continue;
      // one of each row is a dot of the raster. Those on land come first in the list: whatever its length, the raster is whole
      const lanes = old[c] > 3 ? 2 : 1, n = lanes + Math.floor(more * worth[c] + roll());
      for (let lane = 0; lane < lanes; lane++) {
        const of = Math.ceil((n - lane) / lanes), dot = Math.floor(roll() * of);
        for (let k = 0; k < of; k++) put((i + (k + 0.5 + (roll() - 0.5) * 0.7) / of) * CELL, 1 + (j + lane / 2) * CELL, k === dot ? lanes : 0, c, k === dot && lanes > 1 ? 0.1 * roll() : 0.1 + 0.9 * roll());
      }
    }
  }
  for (let y = 1, m = 0; y < h - 1; y++) {
    await rest();
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, v = Math.max(crest[i], shore[i]);
      for (let k = Math.floor(v * dense + roll()); k > 0; k--) {
        const along = roll() - 0.5, px = x + 0.5 + way[i * 4] - way[i * 4 + 3] * along, py = y + 0.5 + way[i * 4 + 1] + way[i * 4 + 2] * along;
        const c = clamp(Math.round((py - 1) / CELL), 0, rows - 1) * cols + clamp(Math.floor(px / CELL), 0, cols - 1);
        if (worth[c]) put(px, py, shore[i] > crest[i] ? 4 : 3, c, 0.1 + 0.9 * ((m++ * 0.618034) % 1));
      }
    }
  }

  // from north to south, row by row: that is the order of the other forms
  const n = xs.length, points = new Float32Array(n * STRIDE), key = new Float32Array(n), were = old.reduce((a, b) => a + b);
  for (let i = 0; i < n; i++) key[i] = (home[i] + 0.5) / (cols * rows);
  const sorted = by(key, each(n), cols * rows);
  await rest();
  let free = 0;
  for (let s = 0; s < n; s++) { key[s] = turn[sorted[s]]; if (kind[s] < 2) free++; }
  const list = by(key, each(n)), loose = (LONE * n) / free;
  await rest();
  const place = settle(n, island, wide);
  /** Whatever draws a line or the raster on land settles always. Of the others, a few more do not. */
  const seed = (what: number) => {
    const lone = what < 2 && roll() < loose;
    let s = roll();
    while ((s * 57.31) % 1 >= 1 - LONE !== lone) s = roll();
    return s;
  };
  for (let to = 0; to < n; to++) {
    if (to % 1024 === 0) await rest();
    const s = list[to], i = sorted[s], x = xs[i] - 0.5, y = ys[i] - 0.5, line = kind[i] > 2, p = toXY(lat(ys[i]), lon(xs[i])), fade = Math.max(0.01, fades(xs[i], ys[i]));
    const sea = !line && px[((ys[i] | 0) * w + (xs[i] | 0)) * 4] < 3, high = sea ? 0 : height(x, y), slope = sea ? 0 : clamp(0.5 + (high - height(x - 1.4, y - 0.6)) / 55, 0, 1);
    const base = sea ? 0.3 : kind[i] === 4 ? 0.95 : 0.55 + 1.25 * slope + (line ? 0.35 : 0);
    points.set([p[0], p[1], high / 1852, (at(x, y, 1) / 255) ** 2 * fade, (at(x, y, 2) / 255) ** 2 * fade, base * fade, seed(kind[i]), sea ? 1 : 0, (s + 0.5) / n], to * STRIDE);
    points.set(place(s), to * STRIDE + 9);
    points[to * STRIDE + 13] = ((old[home[i]] * n) / were / held[home[i]]) * (kind[i] === 1 || kind[i] === 2 ? 1 : -1);
  }
  const [west, north] = toXY(lat(1), lon(0)), [next, below] = toXY(lat(1 + CELL), lon(CELL));
  return { points, raster: [west, next - west, north, north - below] };
}

/** A place on the island for the point of a rank: rows from north to south. */
function settle(n: number, m: Relief, wide: number) {
  const cell = (x: number, y: number) => metres(m.px[(clamp(y, 0, m.h - 1) * m.w + clamp(x, 0, m.w - 1)) * 4], m.hmax);
  const land = (x: number, y: number) => Math.max(0, cell(x, y));
  const height = (x: number, y: number) => {
    const a = Math.floor(x - 0.5), b = Math.floor(y - 0.5), u = x - 0.5 - a, v = y - 0.5 - b;
    return (land(a, b) * (1 - u) + land(a + 1, b) * u) * (1 - v) + (land(a, b + 1) * (1 - u) + land(a + 1, b + 1) * u) * v;
  };
  const dry: number[] = [];
  for (let y = 1; y < m.h - 1; y += 2.6 * wide) for (let x = 0; x < m.w; x++) if (cell(x, y | 0) >= 0) dry.push(x, y);

  return (i: number) => {
    const f = ((i + 0.5) / n) * (dry.length / 2), k = f | 0, x = dry[k * 2] + f - k, y = dry[k * 2 + 1];
    const p = toXY(m.north + ((m.south - m.north) * y) / m.h, m.west + ((m.east - m.west) * x) / m.w), high = height(x, y);
    const coast = [[-1.5, 0], [1.5, 0], [0, -1.5], [0, 1.5]].some(([a, b]) => cell((x + a) | 0, (y + b) | 0) < 0) ? 1 : 0;
    const slope = clamp(0.36 + (high - height(x - 1.6, y - 0.8)) / 300, 0, 1), town = Math.hypot(p[0] - PALMA[0], p[1] - PALMA[1]);
    return [...onIsland(p), (high / 1852) * SMALL * 2.6, 0.06 + 0.95 * slope * slope + 0.22 * coast + 0.75 * Math.exp((-town * town) / 3.2)];
  };
}

/**
 * A map as a relief, for hiding what lies behind a ridge. `every`: cells of the map between two of its corners. A corner lies
 * halfway down to the lowest cell next to it, so that no crest sinks into its own ground, however coarse this is.
 */
export function surface(m: Relief, place: (p: [number, number]) => [number, number], scale = 1, every = 2) {
  const cell = (x: number, y: number) => Math.max(0, metres(m.px[(clamp(y, 0, m.h - 1) * m.w + clamp(x, 0, m.w - 1)) * 4], m.hmax));
  const W = Math.floor((m.w - 1) / every) + 1, H = Math.floor((m.h - 1) / every) + 1;
  const position = new Float32Array(W * H * 3), index = new Uint16Array((W - 1) * (H - 1) * 6);
  let k = 0;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const x = i * every, y = j * every;
      let low = Infinity;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) low = Math.min(low, cell(x + a, y + b));
      const p = place(toXY(m.north + ((m.south - m.north) * y) / m.h, m.west + ((m.east - m.west) * x) / m.w));
      position.set([p[0], p[1], ((cell(x, y) + low) / 2 / 1852) * scale], k++ * 3);
    }
  k = 0;
  for (let j = 0; j < H - 1; j++)
    for (let i = 0; i < W - 1; i++) {
      const a = j * W + i;
      index.set([a, a + W, a + 1, a + 1, a + W, a + W + 1], k++ * 6);
    }
  return { position, index };
}
