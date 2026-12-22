import * as THREE from "three";

/**
 * ILCA (Laser) class hull and foils, in metres, model space:
 *   y up, bow toward −z, transom toward +z, starboard = +x.
 * ILCA 7: LOA 4.23 m, LWL 3.81 m, beam 1.39 m over the deck lip. Sections are superellipses, V-ish forward and boxy aft with a
 * tight bilge, a flat run and rocker at the bow, which together read as a Laser in profile.
 */

export const LOA = 4.23;
export const zAt = (t: number) => -LOA / 2 + t * LOA;
export const tAt = (z: number) => (z + LOA / 2) / LOA;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Half-beam at the sheer for station t (0 bow .. 1 transom). */
export function beam(t: number) {
  if (t <= 0) return 0;
  const a = t < 0.58 ? Math.pow(Math.sin((Math.PI / 2) * (t / 0.58)), 0.62) : 1 - 0.3 * Math.pow((t - 0.58) / 0.42, 1.5);
  return 0.664 * a; // + 0.033 lip = 0.697 half-beam → 1.39 m overall
}
/** Sheer height (top of the topsides), with spring toward the bow. */
export const sheer = (t: number) => 0.17 + 0.11 * Math.pow(1 - t, 2.6);
/** Keel (bottom centreline): flat run aft, rocker forward. */
export const keel = (t: number) => (t < 0.38 ? -0.25 + 0.36 * Math.pow(1 - t / 0.38, 2.2) : -0.25 + 0.05 * ((t - 0.38) / 0.62));
/** Deck crown above the sheer at centreline. */
export const crown = (t: number) => 0.045 + 0.04 * (1 - t) * (1 - t);
/** Section exponent: low = V forward, high = boxy with a tight bilge aft. */
const sectionN = (t: number) => 2.3 + 3.2 * smooth(0, 0.5, t);

/** Cockpit: stations and half-width (narrower forward). */
export const COCKPIT = {
  u0: tAt(-0.12),
  u1: tAt(1.5),
  half: (t: number) => 0.27 + 0.09 * clamp01((t - tAt(-0.12)) / (tAt(1.5) - tAt(-0.12))),
  floor: (t: number) => 0.05 - 0.035 * clamp01((t - tAt(-0.12)) / (tAt(1.5) - tAt(-0.12))),
};
/**
 * Design waterline (model y) when the boat floats level. Chosen so the waterline meets the
 * bow rocker at t ≈ 0.099 and runs out through the transom: LWL ≈ 3.81 m.
 */
export const WATERLINE_Y = -0.065;

export function deckY(t: number, x: number) {
  const b = Math.max(1e-4, beam(t));
  return sheer(t) + crown(t) * (1 - Math.min(1, (x / b) ** 2));
}

/** Section point for station t at parameter s ∈ [−1, 1] (−1 port sheer, 0 keel, 1 starboard sheer). */
function sectionPoint(t: number, s: number) {
  const b = beam(t), ys = sheer(t), yk = keel(t), n = sectionN(t);
  const th = Math.abs(s) * (Math.PI / 2);
  const ex = 2 / n;
  const vh = 1 - Math.pow(Math.cos(th), ex); // 0 keel → 1 sheer
  const y = yk + (ys - yk) * vh;
  const x = Math.sign(s) * b * Math.pow(Math.sin(th), ex) * (0.94 + 0.06 * vh);
  return { x, y, vh };
}

/** Waterline height expressed in hull v for a station (for the scum line texture). */
export function waterlineV(t: number) {
  const ys = sheer(t), yk = keel(t);
  return clamp01((WATERLINE_Y - yk) / (ys - yk));
}

/* ------------------------------------------------------------------ hull shell */

export function buildHull() {
  const S = 48, J = 16;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const row = 2 * J + 1;
  for (let i = 0; i <= S; i++) {
    const t = Math.pow(i / S, 1.15); // finer stations at the bow
    for (let j = -J; j <= J; j++) {
      const p = sectionPoint(t, j / J);
      pos.push(p.x, p.y, zAt(t));
      uv.push(t, p.vh);
    }
  }
  for (let i = 0; i < S; i++)
    for (let j = 0; j < row - 1; j++) {
      const a = i * row + j, b = a + 1, c = a + row, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  // transom: fan from the centre of the last ring
  const base = pos.length / 3;
  const tT = 1;
  pos.push(0, (sheer(tT) + keel(tT)) / 2 + 0.02, zAt(tT));
  uv.push(1, 0.55);
  const last = S * row;
  for (let j = 0; j < row - 1; j++) idx.push(base, last + j, last + j + 1);
  idx.push(base, last + row - 1, last);

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------------ deck with cockpit opening */

export function buildDeck() {
  const { u0, u1, half } = COCKPIT;
  const stations = new Set<number>();
  for (let i = 1; i <= 56; i++) stations.add(+(i / 56).toFixed(5));
  stations.add(0.004);
  stations.add(u0);
  stations.add(u1);
  const T = [...stations].sort((a, b) => a - b);
  const A = 24; // across samples (even)
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const row = A + 1;
  for (const t of T) {
    const b = beam(t) * 0.995;
    const cw = Math.min(half(t), b * 0.85);
    for (let k = 0; k <= A; k++) {
      const s = (k / A) * 2 - 1;
      const as = Math.abs(s);
      const x = Math.sign(s) * (as <= 0.5 ? (as / 0.5) * cw : cw + ((as - 0.5) / 0.5) * (b - cw));
      pos.push(x, deckY(t, x), zAt(t));
      uv.push(t, b > 1e-4 ? (x / b + 1) / 2 : 0.5);
    }
  }
  for (let i = 0; i < T.length - 1; i++) {
    const inCockpit = T[i] >= u0 - 1e-6 && T[i + 1] <= u1 + 1e-6;
    for (let k = 0; k < A; k++) {
      const s = ((k + 0.5) / A) * 2 - 1;
      if (inCockpit && Math.abs(s) < 0.5) continue;
      const a = i * row + k, b = a + 1, c = a + row, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Cockpit well: side and end walls (gelcoat) and a floor (non-skid), sloping aft to drain. */
export function buildCockpit() {
  const { u0, u1, half, floor } = COCKPIT;
  const N = 14;
  const wall: number[] = [], wuv: number[] = [], widx: number[] = [];
  const quad = (p: number[][], u: number[][]) => {
    const b = wall.length / 3;
    p.forEach((q) => wall.push(...q));
    u.forEach((q) => wuv.push(...q));
    widx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  for (let i = 0; i < N; i++) {
    const ta = u0 + ((u1 - u0) * i) / N, tb = u0 + ((u1 - u0) * (i + 1)) / N;
    for (const side of [-1, 1]) {
      const xa = side * half(ta), xb = side * half(tb);
      const pts = [
        [xa, deckY(ta, xa), zAt(ta)],
        [xb, deckY(tb, xb), zAt(tb)],
        [xb, floor(tb), zAt(tb)],
        [xa, floor(ta), zAt(ta)],
      ];
      if (side > 0) pts.reverse(); // walls face into the well
      quad(pts, [[ta, 0.5], [tb, 0.5], [tb, 0.5], [ta, 0.5]]);
    }
  }
  for (const [t, dir] of [[u0, 1], [u1, -1]] as const) {
    const h = half(t);
    const pts = [
      [-h, deckY(t, -h), zAt(t)],
      [h, deckY(t, h), zAt(t)],
      [h, floor(t), zAt(t)],
      [-h, floor(t), zAt(t)],
    ];
    if (dir > 0) pts.reverse();
    quad(pts, [[t, 0.5], [t, 0.5], [t, 0.5], [t, 0.5]]);
  }
  const walls = new THREE.BufferGeometry();
  walls.setAttribute("position", new THREE.Float32BufferAttribute(wall, 3));
  walls.setAttribute("uv", new THREE.Float32BufferAttribute(wuv, 2));
  walls.setIndex(widx);
  walls.computeVertexNormals();

  const fp: number[] = [], fuv: number[] = [], fidx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = u0 + ((u1 - u0) * i) / N;
    const h = half(t);
    for (const s of [-1, 1]) {
      fp.push(s * h, floor(t), zAt(t));
      fuv.push((s + 1) / 2, (t - u0) / (u1 - u0));
    }
  }
  for (let i = 0; i < N; i++) {
    const a = i * 2;
    fidx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const floorG = new THREE.BufferGeometry();
  floorG.setAttribute("position", new THREE.Float32BufferAttribute(fp, 3));
  floorG.setAttribute("uv", new THREE.Float32BufferAttribute(fuv, 2));
  floorG.setIndex(fidx);
  floorG.computeVertexNormals();
  return { walls, floor: floorG };
}

/** The ILCA's rounded deck-to-hull flange: a soft lip that runs right round the boat. */
export function buildLip() {
  const pts: THREE.Vector3[] = [];
  const M = 40;
  for (let i = 1; i <= M; i++) {
    const t = 0.015 + (i / M) * 0.985;
    pts.push(new THREE.Vector3(beam(t) + 0.012, sheer(t) - 0.008, zAt(t)));
  }
  for (let i = M; i >= 1; i--) {
    const t = 0.015 + (i / M) * 0.985;
    pts.push(new THREE.Vector3(-(beam(t) + 0.012), sheer(t) - 0.008, zAt(t)));
  }
  pts.push(new THREE.Vector3(0, sheer(0) - 0.01, zAt(0) - 0.012));
  const curve = new THREE.CatmullRomCurve3(pts, true, "centripetal");
  return new THREE.TubeGeometry(curve, 220, 0.021, 6, true);
}

/* ------------------------------------------------------------------ foils */

/**
 * Symmetric NACA 00xx hydrofoil, lofted from root (y = 0) to tip (y = −span).
 * Chord runs along +z (leading edge at z = 0), thickness along x. `sweep` moves the
 * tip's leading edge aft. The tip is closed with a rounded fan.
 */
export function buildFoil({ chordRoot, chordTip, span, thickness = 0.12, sweep = 0, rings = 10, n = 22 }: {
  chordRoot: number;
  chordTip: number;
  span: number;
  thickness?: number;
  sweep?: number;
  rings?: number;
  n?: number;
}) {
  const half = (x: number) => 5 * thickness * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
  const xs: number[] = [];
  for (let k = 0; k <= n; k++) xs.push((1 - Math.cos((k / n) * Math.PI)) / 2); // cosine spacing
  // ring: upper surface LE→TE, then lower TE→LE (excluding duplicates)
  const ring: [number, number][] = [];
  xs.forEach((x) => ring.push([x, half(x)]));
  for (let k = n - 1; k >= 1; k--) ring.push([xs[k], -half(xs[k])]);
  const R = ring.length;
  const pos: number[] = [], idx: number[] = [], uv: number[] = [];
  for (let r = 0; r <= rings; r++) {
    const f = r / rings;
    const c = chordRoot + (chordTip - chordRoot) * f;
    const z0 = sweep * f;
    const y = -span * f;
    ring.forEach(([x, th], k) => {
      pos.push(th * c, y, z0 + x * c);
      uv.push(k / R, f);
    });
  }
  for (let r = 0; r < rings; r++)
    for (let k = 0; k < R; k++) {
      const a = r * R + k, b = r * R + ((k + 1) % R), c = a + R, d = b + R;
      idx.push(a, b, c, b, d, c);
    }
  // tip cap
  const tipC = chordTip, tipZ = sweep;
  const centre = pos.length / 3;
  pos.push(0, -span - 0.01, tipZ + tipC * 0.4);
  uv.push(0.5, 1);
  const lastRing = rings * R;
  for (let k = 0; k < R; k++) idx.push(centre, lastRing + k, lastRing + ((k + 1) % R));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------------ small parts */

const UP = new THREE.Vector3(0, 1, 0);

/** A cylinder spanning two points (spars, tiller, stock, hiking stick). */
export function rod(a: THREE.Vector3, b: THREE.Vector3, r0: number, r1 = r0, seg = 10) {
  const len = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1);
  g.translate(0, len / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize());
  g.applyQuaternion(q);
  g.translate(a.x, a.y, a.z);
  return g;
}

/** A rounded-rectangle ring lying on the deck (daggerboard gasket, mast collar plate). */
export function gasket(w: number, d: number, r: number, wall: number) {
  const shape = new THREE.Shape();
  const rr = (s: THREE.Path | THREE.Shape, W: number, D: number, R: number) => {
    s.moveTo(-W / 2 + R, -D / 2);
    s.lineTo(W / 2 - R, -D / 2);
    s.quadraticCurveTo(W / 2, -D / 2, W / 2, -D / 2 + R);
    s.lineTo(W / 2, D / 2 - R);
    s.quadraticCurveTo(W / 2, D / 2, W / 2 - R, D / 2);
    s.lineTo(-W / 2 + R, D / 2);
    s.quadraticCurveTo(-W / 2, D / 2, -W / 2, D / 2 - R);
    s.lineTo(-W / 2, -D / 2 + R);
    s.quadraticCurveTo(-W / 2, -D / 2, -W / 2 + R, -D / 2);
  };
  rr(shape, w, d, r);
  const hole = new THREE.Path();
  rr(hole, w - wall * 2, d - wall * 2, Math.max(0.002, r - wall));
  shape.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2, curveSegments: 6 });
  g.rotateX(-Math.PI / 2);
  return g;
}
