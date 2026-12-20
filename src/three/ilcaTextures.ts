import * as THREE from "three";

/**
 * Procedural PBR texture sets for the ILCA dinghy, painted on <canvas> at runtime:
 * zero image downloads, nothing fragile to 404. Colour maps are sRGB; bump and roughness
 * maps are linear data. Every texture is owned by the caller and disposed with the scene
 * (Engine.dispose traverses materials and uniforms).
 *
 * UV conventions (set by src/three/ilcaGeometry.ts and ilcaSail.ts):
 *   hull  u = station 0 (bow) → 1 (transom),  v = 0 (keel) → 1 (sheer) per station
 *   deck  u = station,                          v = 0 (port sheer) → 1 (starboard sheer)
 *   spar  u = around the tube,                  v = along the tube
 *   sail  u = 0 luff → 1 leech,                 v = 0 foot → 1 head
 */

export interface PBRSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

/* ------------------------------------------------------------------ helpers */

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: false })!;
  return { c, g };
}

function tex(c: HTMLCanvasElement, color: boolean, repeat?: [number, number], aniso = 4) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace;
  t.anisotropy = aniso;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  t.needsUpdate = true;
  return t;
}

/** Fill a canvas with per-pixel noise in [lo, hi] (grey). */
function noiseFill(g: CanvasRenderingContext2D, w: number, h: number, lo: number, hi: number, seed: number, blur = 0) {
  const img = g.createImageData(w, h);
  const r = rng(seed);
  for (let i = 0; i < w * h; i++) {
    const v = lo + (hi - lo) * r();
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  if (blur) {
    g.filter = `blur(${blur}px)`;
    g.drawImage(g.canvas, 0, 0);
    g.filter = "none";
  }
}

const grey = (v: number) => `rgb(${v},${v},${v})`;

/* ------------------------------------------------------------------ hull */

/**
 * Off-white marine gelcoat with a navy boot-top pinstripe under the sheer, faint waterline
 * scum and AO toward the chine. `waterlineV(u)` gives the waterline height in hull v for a station.
 */
export function hullTextures(waterlineV: (u: number) => number): PBRSet {
  const W = 1024, H = 512;
  const { c, g } = canvas(W, H);
  g.fillStyle = "#F3F1EA";
  g.fillRect(0, 0, W, H);
  // AO: slightly darker toward the keel (canvas y = 1 - v)
  const ao = g.createLinearGradient(0, 0, 0, H);
  ao.addColorStop(0, "rgba(0,0,0,0)");
  ao.addColorStop(0.62, "rgba(60,52,40,0.0)");
  ao.addColorStop(1, "rgba(60,52,40,0.10)");
  g.fillStyle = ao;
  g.fillRect(0, 0, W, H);
  // waterline scum: a soft warm band that follows the waterline along the length
  for (let x = 0; x < W; x++) {
    const v = waterlineV(x / (W - 1));
    const y = (1 - v) * H;
    const band = g.createLinearGradient(0, y - 10, 0, y + 14);
    band.addColorStop(0, "rgba(150,132,96,0)");
    band.addColorStop(0.45, "rgba(150,132,96,0.22)");
    band.addColorStop(1, "rgba(120,110,86,0.06)");
    g.fillStyle = band;
    g.fillRect(x, y - 10, 1, 24);
  }
  // boot-top racing pinstripe, parallel to the sheer
  const stripe = (v0: number, v1: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(0, (1 - v1) * H, W, (v1 - v0) * H);
  };
  stripe(0.835, 0.858, "#1F3A4D");
  stripe(0.866, 0.872, "#1F3A4D");
  const map = tex(c, true);

  // orange-peel micro bump: fine blurred noise, tiled
  const b = canvas(256, 256);
  noiseFill(b.g, 256, 256, 90, 165, 11, 0.8);
  const bumpMap = tex(b.c, false, [18, 5]);

  // roughness: glossy gelcoat, rougher at the scum band
  const r = canvas(512, 256);
  r.g.fillStyle = grey(70); // ≈ 0.27
  r.g.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x++) {
    const y = (1 - waterlineV(x / 511)) * 256;
    r.g.fillStyle = "rgba(120,120,120,0.8)"; // ≈ 0.45 at the waterline
    r.g.fillRect(x, y - 3, 1, 7);
  }
  const roughnessMap = tex(r.c, false);
  return { map, bumpMap, roughnessMap };
}

/* ------------------------------------------------------------------ deck */

export interface DeckLayout {
  /** half-beam at station u */
  beam: (u: number) => number;
  /** cockpit station range and half-width */
  cockpit: { u0: number; u1: number; half: (u: number) => number };
  /** stepping zone on the foredeck, station range */
  fore: [number, number];
}

/** Gelcoat deck with molded diamond non-skid patches on the side decks and the foredeck. */
export function deckTextures(L: DeckLayout): PBRSet {
  const W = 1024, H = 512;
  const isNonSkid = (u: number, v: number) => {
    const b = L.beam(u);
    if (b < 0.05) return false;
    const x = Math.abs((v * 2 - 1) * b);
    const { u0, u1, half } = L.cockpit;
    if (u > u0 + 0.01 && u < u1 - 0.01) return x > half(u) + 0.04 && x < b - 0.07; // side decks
    if (u > L.fore[0] && u < L.fore[1]) return x < b * 0.55 && x > 0.06; // foredeck, either side of the mast collar
    return false;
  };
  const mask = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) mask[y * W + x] = isNonSkid(x / (W - 1), 1 - y / (H - 1)) ? 1 : 0;

  const { c, g } = canvas(W, H);
  const img = g.createImageData(W, H);
  for (let i = 0; i < W * H; i++) {
    const ns = mask[i];
    img.data[i * 4] = ns ? 229 : 243;
    img.data[i * 4 + 1] = ns ? 226 : 241;
    img.data[i * 4 + 2] = ns ? 216 : 234;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const map = tex(c, true);

  // bump: molded diamonds inside the non-skid mask, smooth elsewhere
  const b = canvas(W, H);
  const bi = b.g.createImageData(W, H);
  const P = 7; // diamond pitch in px
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      let v = 128;
      if (mask[i]) {
        const dx = Math.abs(((x % P) + P) % P - P / 2), dy = Math.abs(((y % P) + P) % P - P / 2);
        v = dx + dy < P * 0.42 ? 190 : 96;
      }
      bi.data[i * 4] = bi.data[i * 4 + 1] = bi.data[i * 4 + 2] = v;
      bi.data[i * 4 + 3] = 255;
    }
  b.g.putImageData(bi, 0, 0);
  const bumpMap = tex(b.c, false);

  // roughness: 0.3 gelcoat, ~0.7 non-skid
  const r = canvas(W, H);
  const ri = r.g.createImageData(W, H);
  for (let i = 0; i < W * H; i++) {
    const v = mask[i] ? 180 : 78;
    ri.data[i * 4] = ri.data[i * 4 + 1] = ri.data[i * 4 + 2] = v;
    ri.data[i * 4 + 3] = 255;
  }
  r.g.putImageData(ri, 0, 0);
  const roughnessMap = tex(r.c, false);
  return { map, bumpMap, roughnessMap };
}

/** Non-skid for the cockpit floor (tiled). */
export function nonSkidTextures(): PBRSet {
  const N = 256, P = 8;
  const { c, g } = canvas(N, N);
  g.fillStyle = "#E4E0D5";
  g.fillRect(0, 0, N, N);
  const map = tex(c, true, [3, 8]);
  const b = canvas(N, N);
  const bi = b.g.createImageData(N, N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const dx = Math.abs((x % P) - P / 2), dy = Math.abs((y % P) - P / 2);
      const v = dx + dy < P * 0.42 ? 190 : 96;
      const i = (y * N + x) * 4;
      bi.data[i] = bi.data[i + 1] = bi.data[i + 2] = v;
      bi.data[i + 3] = 255;
    }
  b.g.putImageData(bi, 0, 0);
  const bumpMap = tex(b.c, false, [3, 8]);
  const r = canvas(8, 8);
  r.g.fillStyle = grey(186);
  r.g.fillRect(0, 0, 8, 8);
  const roughnessMap = tex(r.c, false);
  return { map, bumpMap, roughnessMap };
}

/* ------------------------------------------------------------------ spars */

/** Anodised aluminium: brushed grain along the tube, faint salt blooms in the roughness. */
export function sparTextures(): PBRSet {
  const W = 128, H = 1024;
  const r0 = rng(29);
  const col = new Float32Array(W).map(() => r0());
  const { c, g } = canvas(W, H);
  for (let x = 0; x < W; x++) {
    const v = 178 + col[x] * 26;
    g.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
    g.fillRect(x, 0, 1, H);
  }
  const map = tex(c, true, [1, 3]);

  const b = canvas(W, H);
  for (let x = 0; x < W; x++) {
    b.g.fillStyle = grey(100 + col[x] * 60);
    b.g.fillRect(x, 0, 1, H);
  }
  const bumpMap = tex(b.c, false, [1, 3]);

  const r = canvas(W, H);
  for (let x = 0; x < W; x++) {
    r.g.fillStyle = grey(78 + col[x] * 14); // ≈ 0.30–0.36
    r.g.fillRect(x, 0, 1, H);
  }
  const r1 = rng(31);
  for (let i = 0; i < 140; i++) {
    r.g.fillStyle = `rgba(110,110,110,${0.15 + r1() * 0.3})`; // salt: ≈ 0.38–0.43
    r.g.beginPath();
    r.g.ellipse(r1() * W, r1() * H, 2 + r1() * 6, 4 + r1() * 18, 0, 0, Math.PI * 2);
    r.g.fill();
  }
  const roughnessMap = tex(r.c, false, [1, 3]);
  return { map, bumpMap, roughnessMap };
}

/* ------------------------------------------------------------------ sail */

export interface SailLayout {
  /** chord length (m) at height fraction v */
  chord: (v: number) => number;
  /** luff length (m) */
  height: number;
  /** batten pockets: height fraction and length (m) from the leech */
  battens: { v: number; len: number }[];
  /** sail number, e.g. "ESP-219028", shown on both sides */
  number: string;
}

/**
 * Dacron cloth: crosscut panels with double-stitched seams, reinforced corner patches,
 * the luff sleeve, tapering batten pockets. Returns the colour map, a ripstop weave bump,
 * and a separate decal texture (R = starboard sail number, G = port number pre-mirrored,
 * B = class sunburst) that the sail shader composites per face.
 */
export function sailTextures(L: SailLayout): PBRSet & { decals: THREE.CanvasTexture } {
  const S = 1024;
  const { c, g } = canvas(S, S);
  g.fillStyle = "#F7F6F1";
  g.fillRect(0, 0, S, S);
  const Y = (v: number) => (1 - v) * S;
  const X = (u: number) => u * S;

  // crosscut panels: seams run roughly perpendicular to the leech, so they tilt slightly
  const seamGap = 0.62 / L.height; // ≈ 0.62 m panels
  for (let v = seamGap; v < 0.97; v += seamGap) {
    const tilt = 0.035;
    g.fillStyle = "rgba(160,156,146,0.10)"; // overlap band (two layers)
    g.beginPath();
    g.moveTo(X(0), Y(v + tilt));
    g.lineTo(X(1), Y(v));
    g.lineTo(X(1), Y(v) + 7);
    g.lineTo(X(0), Y(v + tilt) + 7);
    g.closePath();
    g.fill();
    g.strokeStyle = "rgba(120,116,108,0.45)";
    g.lineWidth = 1;
    for (const o of [1, 6]) {
      g.beginPath();
      g.moveTo(X(0), Y(v + tilt) + o);
      g.lineTo(X(1), Y(v) + o);
      g.stroke();
    }
  }

  // luff sleeve (pocket luff over the mast)
  g.fillStyle = "rgba(150,146,136,0.16)";
  g.fillRect(0, 0, X(0.035), S);
  g.strokeStyle = "rgba(120,116,108,0.5)";
  g.beginPath();
  g.moveTo(X(0.035), 0);
  g.lineTo(X(0.035), S);
  g.stroke();

  // corner reinforcement patches: layered fans
  const patch = (cx: number, cy: number, r: number, a0: number, a1: number) => {
    for (let k = 3; k >= 1; k--) {
      g.fillStyle = `rgba(150,145,132,${0.07 * k})`;
      g.beginPath();
      g.moveTo(cx, cy);
      g.arc(cx, cy, (r * k) / 3, a0, a1);
      g.closePath();
      g.fill();
      g.strokeStyle = "rgba(110,106,98,0.35)";
      g.stroke();
    }
  };
  patch(X(0), Y(0), 150, -Math.PI / 2, 0); // tack
  patch(X(1), Y(0), 170, Math.PI, Math.PI * 1.5); // clew
  patch(X(0.5), Y(1), 120, 0, Math.PI); // head
  // cringles
  g.fillStyle = "#8f949a";
  for (const [u, v] of [[0.02, 0.02], [0.97, 0.02], [0.02, 0.06]] as const) {
    g.beginPath();
    g.arc(X(u), Y(v), 7, 0, Math.PI * 2);
    g.fill();
  }

  // batten pockets: tapering, stitched, slightly shadowed
  for (const bt of L.battens) {
    const w = bt.len / L.chord(bt.v);
    const y = Y(bt.v);
    g.fillStyle = "rgba(140,136,126,0.22)";
    g.beginPath();
    g.moveTo(X(1), y - 9);
    g.lineTo(X(1 - w), y - 5);
    g.lineTo(X(1 - w), y + 5);
    g.lineTo(X(1), y + 9);
    g.closePath();
    g.fill();
    g.strokeStyle = "rgba(110,106,98,0.5)";
    g.stroke();
  }
  const map = tex(c, true, undefined, 8);

  // ripstop weave: fine noise + a reinforcing grid, tiled densely
  const b = canvas(256, 256);
  noiseFill(b.g, 256, 256, 110, 145, 7);
  b.g.strokeStyle = grey(185);
  b.g.lineWidth = 1.5;
  for (let i = 0; i <= 256; i += 32) {
    b.g.beginPath();
    b.g.moveTo(i, 0);
    b.g.lineTo(i, 256);
    b.g.moveTo(0, i);
    b.g.lineTo(256, i);
    b.g.stroke();
  }
  const bumpMap = tex(b.c, false, [7, 22]);

  const r = canvas(8, 8);
  r.g.fillStyle = grey(196);
  r.g.fillRect(0, 0, 8, 8);
  const roughnessMap = tex(r.c, false);

  // decals: draw each mark in its own channel with additive "lighter" compositing, at 2048²
  // so the sail number stays crisp in the close-up camera presets
  const DS = 2048;
  const DX = (u: number) => u * DS, DY = (v: number) => (1 - v) * DS;
  const d = canvas(DS, DS);
  d.g.fillStyle = "#000";
  d.g.fillRect(0, 0, DS, DS);
  d.g.globalCompositeOperation = "lighter";
  /**
   * Sail number on one line, as the class rules show it: nationality letters, hyphen, number.
   * Letters ≈ 0.26 m tall, shrunk if needed so the line keeps a margin inside the chord.
   */
  const drawNumber = (v: number, color: string, mirror: boolean) => {
    const ch = L.chord(v);
    const pxPerMu = DS / ch, pxPerMv = DS / L.height;
    d.g.save();
    d.g.font = `700 100px Arial, Helvetica, sans-serif`;
    const wPer100 = d.g.measureText(L.number).width; // width of the text at 100 px, in px
    const hM = Math.min(0.26, (0.78 * ch * 100) / (wPer100 * 1.0)); // letter height, metres
    d.g.translate(DX(0.47), DY(v));
    d.g.scale((mirror ? -1 : 1) * pxPerMu * (hM / 100), pxPerMv * (hM / 100));
    d.g.textAlign = "center";
    d.g.textBaseline = "middle";
    d.g.fillStyle = color;
    d.g.fillText(L.number, 0, 0);
    d.g.restore();
  };
  // staggered between the lower and middle battens: starboard higher, port lower
  drawNumber(0.445, "#ff0000", false); // starboard side
  drawNumber(0.36, "#00ff00", true); // port side, pre-mirrored so it reads from that side
  // class sunburst near the head
  {
    const v = 0.83, ch = L.chord(v);
    const sx = DS / ch, sy = DS / L.height;
    d.g.save();
    d.g.translate(DX(0.38), DY(v));
    d.g.scale(sx, sy);
    d.g.fillStyle = "#0000ff";
    const R = 0.23, r0 = 0.085, rays = 16;
    d.g.beginPath();
    for (let i = 0; i < rays * 2; i++) {
      const a = (i / (rays * 2)) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 === 0 ? R : r0 * 1.4;
      d.g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    d.g.closePath();
    d.g.fill();
    d.g.globalCompositeOperation = "destination-out";
    d.g.beginPath();
    d.g.arc(0, 0, r0, 0, Math.PI * 2);
    d.g.fill();
    d.g.globalCompositeOperation = "lighter";
    d.g.beginPath();
    d.g.arc(0, 0, r0 * 0.6, 0, Math.PI * 2);
    d.g.fill();
    d.g.restore();
  }
  const decals = tex(d.c, false, undefined, 8);
  return { map, bumpMap, roughnessMap, decals };
}

/** Dispose a whole set. */
export function disposeSet(s: Partial<PBRSet> & { decals?: THREE.Texture }) {
  Object.values(s).forEach((t) => (t as THREE.Texture | undefined)?.dispose());
}
