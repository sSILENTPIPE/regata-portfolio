import * as THREE from "three";
import { sailTextures, type SailLayout } from "./ilcaTextures";

/**
 * ILCA mainsail: a single loose-footed, pocket-luff sail with a big roach and three
 * leech battens. The mesh is a flat grid in the boom group's YZ plane (luff on the mast,
 * leech aft); the vertex shader gives it its real shape every frame:
 *
 *   camber   NACA mean line, deepest at 38 % of the chord, depth set by trim
 *   twist    the upper leech opens to leeward as the sheet is eased
 *   flutter  luffing when head-to-wind, a whisper of leech flutter otherwise
 *
 * The same function runs on the CPU (sailOffset) so the tell-tales sit exactly on the cloth.
 */

/**
 * ILCA 7 mainsail, class measurements: luff 5.13 m, foot 2.74 m, leech 5.57 m, area 7.06 m².
 * Those three edges close a triangle with ≈84° at the tack, so the clew sits ≈0.27 m above
 * the tack (the foot rises aft along the boom). The roach is whatever is left to reach 7.06 m².
 */
const LUFF = 5.13, FOOT = 2.74, LEECH = 5.57, AREA = 7.06;
const tackAngle = Math.acos((LUFF * LUFF + FOOT * FOOT - LEECH * LEECH) / (2 * LUFF * FOOT));
export const SAIL = {
  luffZ: 0.034, // the sleeve wraps the 64 mm mast: cloth starts at its aft face
  y0: 0.98, // tack height in the boom group (boom at 0.92)
  height: LUFF,
  foot: FOOT * Math.sin(tackAngle), // horizontal reach of the clew
  rise: FOOT * Math.cos(tackAngle), // clew above tack
  head: 0.02,
  roach: 0,
};
const roachShape = (v: number) => Math.pow(Math.sin(Math.PI * v), 1.15) * (1 - 0.25 * v);
{
  // solve the roach amplitude so the cloth area is the class 7.06 m²
  let base = 0, shape = 0;
  const N = 400;
  for (let i = 0; i < N; i++) {
    const v = (i + 0.5) / N;
    base += (SAIL.foot * (1 - v) + SAIL.head * v) / N;
    shape += roachShape(v) / N;
  }
  SAIL.roach = Math.max(0, (AREA / LUFF - base) / shape);
}
export const chordAt = (v: number) => SAIL.foot * (1 - v) + SAIL.head * v + SAIL.roach * roachShape(v);
/** Height of the cloth at (u, v) in the boom group: rows rise toward the clew near the foot. */
export const sailY = (u: number, v: number) => SAIL.y0 + v * SAIL.height + SAIL.rise * u * (1 - v);
/** Cloth area (m²), for checks. */
export function sailArea() {
  let a = 0;
  const N = 400;
  for (let i = 0; i < N; i++) a += (chordAt((i + 0.5) / N) * SAIL.height) / N;
  return a;
}

export const SAIL_LAYOUT: SailLayout = {
  chord: chordAt,
  height: SAIL.height,
  battens: [
    { v: 0.27, len: 0.42 },
    { v: 0.53, len: 0.5 },
    { v: 0.78, len: 0.3 },
  ],
  number: "ESP-219028",
};

export interface SailParams {
  side: number; // +1 wind from starboard (belly to port), −1 the other way
  draft: number; // depth / chord, ≈ 0.07 (flat, hard on the wind) .. 0.13 (full, running)
  twist: number; // leech opening, radians-ish
  luff: number; // 0..1 luffing
  motion: number; // 0..1 master motion factor (Sound & motion)
  time: number; // motion time (stops advancing when motion is off)
}

const camber = (u: number) => {
  const p = 0.38;
  return u < p ? (2 * p * u - u * u) / (p * p) : (1 - 2 * p + 2 * p * u - u * u) / ((1 - p) * (1 - p));
};

/** Lateral (x) offset of the cloth at (u, v): CPU twin of the GLSL sailDisp(). */
export function sailOffset(u: number, v: number, p: SailParams) {
  const c = chordAt(v);
  const hd = (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, v * 1.1))) * (1 - 0.45 * v * v);
  const base = c * p.draft * camber(u) * hd * (1 - p.luff * 0.85);
  const tw = p.twist * Math.pow(v, 1.5) * u * c;
  const T = p.time;
  const flap = p.luff * p.motion * (Math.sin(T * 17 + u * 9 + v * 5) * 0.16 * u + Math.sin(T * 23 - u * 13 + v * 3) * 0.05 * u);
  const leech = p.motion * 0.012 * Math.sin(T * 9 + v * 14) * u * u * u;
  return -p.side * (base + tw) + flap + leech;
}

const GLSL_DISP = /* glsl */ `
uniform float uT; uniform float uSide; uniform float uDraft; uniform float uTwist; uniform float uLuff; uniform float uMotion; uniform float uSailH;
attribute float aChord; attribute vec2 aUv;
varying vec2 vSailUv;
float sailCamber(float u){ float p = 0.38; return u < p ? (2.0*p*u - u*u)/(p*p) : ((1.0-2.0*p) + 2.0*p*u - u*u)/((1.0-p)*(1.0-p)); }
float sailDisp(float u, float v, float c){
  float hd = (0.55 + 0.45*sin(3.14159265*min(1.0, v*1.1)))*(1.0 - 0.45*v*v);
  float base = c*uDraft*sailCamber(u)*hd*(1.0 - uLuff*0.85);
  float tw = uTwist*pow(v, 1.5)*u*c;
  float flap = uLuff*uMotion*(sin(uT*17.0 + u*9.0 + v*5.0)*0.16*u + sin(uT*23.0 - u*13.0 + v*3.0)*0.05*u);
  float leech = uMotion*0.012*sin(uT*9.0 + v*14.0)*u*u*u;
  return -uSide*(base + tw) + flap + leech;
}`;

function sailGeometry() {
  const U = 18, V = 28;
  const pos: number[] = [], uv: number[] = [], chord: number[] = [], idx: number[] = [];
  for (let j = 0; j <= V; j++) {
    const v = j / V;
    const c = chordAt(v);
    for (let i = 0; i <= U; i++) {
      const u = i / U;
      const footCurve = 0.05 * Math.sin(Math.PI * u) * Math.pow(1 - v, 6);
      pos.push(0, sailY(u, v) + footCurve, SAIL.luffZ + u * c);
      uv.push(u, v);
      chord.push(c);
    }
  }
  const row = U + 1;
  for (let j = 0; j < V; j++)
    for (let i = 0; i < U; i++) {
      const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("aUv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("aChord", new THREE.Float32BufferAttribute(chord, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  g.boundingSphere!.radius += 0.6; // displacement grows the sail sideways
  return g;
}

export interface SailUniforms {
  uT: { value: number };
  uSide: { value: number };
  uDraft: { value: number };
  uTwist: { value: number };
  uLuff: { value: number };
  uMotion: { value: number };
  uSailH: { value: number };
  uDecal: { value: THREE.Texture };
  uFrontStbd: { value: number };
  uNumberColor: { value: THREE.Color };
  uInsigniaColor: { value: THREE.Color };
  uSunDirView: { value: THREE.Vector3 };
  uSunColor: { value: THREE.Color };
  uTrans: { value: number };
}

export function buildSail() {
  const geometry = sailGeometry();
  const tx = sailTextures(SAIL_LAYOUT);
  // which way does the grid's winding face? (+x = starboard)
  const frontStbd = geometry.attributes.normal.getX(0) > 0 ? 1 : 0;

  const uniforms: SailUniforms = {
    uT: { value: 0 },
    uSide: { value: 1 },
    uDraft: { value: 0.1 },
    uTwist: { value: 0.1 },
    uLuff: { value: 0 },
    uMotion: { value: 1 },
    uSailH: { value: SAIL.height },
    uDecal: { value: tx.decals },
    uFrontStbd: { value: frontStbd },
    uNumberColor: { value: new THREE.Color("#1F3A4D") },
    uInsigniaColor: { value: new THREE.Color("#9E3B2B") },
    uSunDirView: { value: new THREE.Vector3(0, 0, 1) },
    uSunColor: { value: new THREE.Color("#ffe2b8") },
    uTrans: { value: 0.55 },
  };

  const material = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    map: tx.map,
    bumpMap: tx.bumpMap,
    bumpScale: 0.35,
    roughnessMap: tx.roughnessMap,
    roughness: 1,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${GLSL_DISP}`)
      .replace(
        "#include <beginnormal_vertex>",
        /* glsl */ `
        vSailUv = aUv;
        float su = aUv.x, sv = aUv.y;
        float sd = sailDisp(su, sv, aChord);
        float ua = max(su - 0.02, 0.0), ub = min(su + 0.02, 1.0);
        float va = max(sv - 0.02, 0.0), vb = min(sv + 0.02, 1.0);
        float ddz = (sailDisp(ub, sv, aChord) - sailDisp(ua, sv, aChord)) / max(1e-4, (ub - ua) * aChord);
        float ddy = (sailDisp(su, vb, aChord) - sailDisp(su, va, aChord)) / max(1e-4, (vb - va) * uSailH);
        vec3 objectNormal = normalize(vec3(-1.0, ddy, ddz)) * -sign(normal.x + 1e-6);
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3( tangent.xyz );
        #endif`
      )
      .replace("#include <begin_vertex>", "vec3 transformed = vec3(position); transformed.x += sd;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        uniform sampler2D uDecal; uniform float uFrontStbd; uniform vec3 uNumberColor; uniform vec3 uInsigniaColor;
        uniform vec3 uSunDirView; uniform vec3 uSunColor; uniform float uTrans;
        varying vec2 vSailUv;`
      )
      .replace(
        "#include <map_fragment>",
        /* glsl */ `#include <map_fragment>
        vec3 dec = texture2D(uDecal, vSailUv).rgb;
        bool stbdView = gl_FrontFacing == (uFrontStbd > 0.5);
        float num = stbdView ? dec.g : dec.r;
        diffuseColor.rgb = mix(diffuseColor.rgb, uNumberColor, num * 0.94);
        diffuseColor.rgb = mix(diffuseColor.rgb, uInsigniaColor, dec.b * 0.9);`
      )
      .replace(
        "#include <opaque_fragment>",
        /* glsl */ `
        // backlit cloth: sunlight through the Dacron when the sun is behind the sail
        vec3 Ls = normalize(uSunDirView);
        vec3 Vs = normalize(vViewPosition);
        float behind = clamp(-dot(normal, Ls), 0.0, 1.0);
        float through = 0.4 + 0.6 * pow(clamp(dot(-Vs, Ls), 0.0, 1.0), 3.0);
        float density = pow(dot(diffuseColor.rgb, vec3(0.3333)), 3.0); // seams, patches and numbers transmit less
        outgoingLight += uSunColor * diffuseColor.rgb * behind * through * density * uTrans;
        #include <opaque_fragment>`
      );
  };
  material.customProgramCacheKey = () => "ilca-sail";

  // shadow pass: same displacement, so the sail's shadow has its belly too
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  depth.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${GLSL_DISP}`)
      .replace("#include <begin_vertex>", "vec3 transformed = vec3(position); transformed.x += sailDisp(aUv.x, aUv.y, aChord); vSailUv = aUv;");
  };
  depth.customProgramCacheKey = () => "ilca-sail-depth";

  const mesh = new THREE.Mesh(geometry, material);
  mesh.customDepthMaterial = depth;
  mesh.castShadow = true;
  mesh.name = "ilca-sail";
  return { mesh, uniforms, depth };
}

/* ------------------------------------------------------------------ tell-tales */

const RIBBON_LEN = 0.17;
const SEG = 7;

/**
 * Yarn tell-tales near the luff at three heights, red on the port face and green on the
 * starboard face. They stream aft along the cloth with the apparent wind, curl on the
 * leeward side when over-sheeted, lift to windward when eased too far, and flick about
 * when the boat is head-to-wind. Positions are rewritten on the CPU (6 × 16 vertices).
 */
export class Telltales {
  readonly group = new THREE.Group();
  private ribbons: { mesh: THREE.Mesh; face: 1 | -1; v: number; phase: number }[] = [];

  constructor() {
    const mats = {
      [-1]: new THREE.MeshBasicMaterial({ color: "#c8322b", side: THREE.DoubleSide }),
      [1]: new THREE.MeshBasicMaterial({ color: "#2e8b57", side: THREE.DoubleSide }),
    } as Record<1 | -1, THREE.MeshBasicMaterial>;
    for (const v of [0.32, 0.52, 0.72])
      for (const face of [-1, 1] as const) {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(new Float32Array((SEG + 1) * 2 * 3), 3));
        const idx: number[] = [];
        for (let k = 0; k < SEG; k++) {
          const a = k * 2;
          idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
        g.setIndex(idx);
        g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 3.5, 1), 5);
        const mesh = new THREE.Mesh(g, mats[face]);
        mesh.frustumCulled = false;
        this.group.add(mesh);
        this.ribbons.push({ mesh, face, v, phase: v * 11 + face * 2.3 });
      }
    this.group.name = "telltales";
  }

  /**
   * @param over  0..1 over-sheeted (leeward tell-tale stalls)
   * @param under 0..1 under-sheeted (windward tell-tale lifts)
   */
  update(p: SailParams, over: number, under: number) {
    const u = 0.14;
    const T = p.time;
    for (const r of this.ribbons) {
      const c = chordAt(r.v);
      const y = sailY(u, r.v);
      const z0 = SAIL.luffZ + u * c;
      const x0 = sailOffset(u, r.v, p) + r.face * 0.008;
      const slope = (sailOffset(u + 0.02, r.v, p) - sailOffset(u - 0.02, r.v, p)) / (0.04 * c);
      // leeward face is the side the belly goes to: −side
      const leeward = r.face === -Math.sign(p.side || 1);
      const stall = leeward ? over : under;
      const amp = (0.006 + p.luff * 0.05 + stall * 0.035) * p.motion;
      const lift = (leeward ? -1 : 1) * stall * 0.05; // curling / lifting away from the cloth
      const pos = r.mesh.geometry.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k <= SEG; k++) {
        const s = (k / SEG) * RIBBON_LEN;
        const f = k / SEG;
        const wig = Math.sin(T * 16 + k * 0.9 + r.phase) * amp * f + Math.sin(T * 27 + k * 1.7) * amp * 0.35 * f;
        const droop = -0.02 * f * (1 - p.motion * 0.6) - p.luff * Math.sin(T * 5 + r.phase) * 0.03 * f;
        const xx = x0 + slope * s + r.face * (Math.abs(lift) * f * 1.2) + wig;
        const zz = z0 + s * (1 - stall * 0.5);
        const yy = y + droop + lift * f * 0.6;
        pos.setXYZ(k * 2, xx, yy + 0.006, zz);
        pos.setXYZ(k * 2 + 1, xx, yy - 0.006, zz);
      }
      pos.needsUpdate = true;
    }
  }
}
