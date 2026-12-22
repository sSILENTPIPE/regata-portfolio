/**
 * The hills round the cove: rows of points, like the field's, but laid in rings round the middle of the bay, so that from
 * the water they are always seen from the side, one ridge before another. And the pines of the original.
 */
import { BufferAttribute, BufferGeometry, DataTexture, LinearFilter, Mesh, Points, RedFormat } from "three";
import { clamp, COVE, fbm, hash, heightAt, SIZE, smooth } from "./height";
import { DEPTHS, FIRST, glow, hider, type Uniforms } from "./shaders";

const STEP = 2; // metres between two known heights
const N = SIZE / STEP + 1;

/** The land, measured once: thousands of points, their light and what hides them are read from it. */
export class Relief {
  private readonly h = new Float32Array(N * N);

  /** A few rows at a time, so that the page goes on moving meanwhile. */
  async measure(pause: () => Promise<unknown>) {
    let since = performance.now();
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) this.h[j * N + i] = heightAt(i * STEP - SIZE / 2, j * STEP - SIZE / 2);
      if (performance.now() - since > 9) {
        await pause();
        since = performance.now();
      }
    }
  }

  at(x: number, z: number) {
    const u = clamp((x + SIZE / 2) / STEP, 0, N - 1.001), v = clamp((z + SIZE / 2) / STEP, 0, N - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * N + i, { h } = this;
    return (h[k] * (1 - f) + h[k + 1] * f) * (1 - g) + (h[k + N] * (1 - f) + h[k + N + 1] * f) * g;
  }

  /** Does a light at (x, y, z) reach a place? */
  sees(x: number, y: number, z: number, px: number, py: number, pz: number) {
    const n = Math.min(40, Math.ceil(Math.hypot(px - x, pz - z) / 6));
    for (let i = 1; i < n; i++) {
      const f = i / n;
      if (this.at(x + (px - x) * f, z + (pz - z) * f) > y + (py - y) * f + 0.6) return false;
    }
    return true;
  }

  /** Depths, for the sea: where it is calm, and where it breaks. */
  texture() {
    const data = new Uint8Array(DEPTHS * DEPTHS);
    for (let j = 0; j < DEPTHS; j++)
      for (let i = 0; i < DEPTHS; i++) data[j * DEPTHS + i] = Math.round(clamp((this.at((i / (DEPTHS - 1) - 0.5) * SIZE, (j / (DEPTHS - 1) - 0.5) * SIZE) + 12) / 16, 0, 1) * 255);
    return bytes(data, DEPTHS);
  }

  /** The land itself, unseen, a little below its points. */
  surface() {
    const n = (N + 1) >> 1, position = new Float32Array(n * n * 3), index = new Uint32Array((n - 1) * (n - 1) * 6);
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++) position.set([i * STEP * 2 - SIZE / 2, this.h[j * 2 * N + i * 2] - 0.3, j * STEP * 2 - SIZE / 2], k++ * 3);
    for (let j = 0, k = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) index.set([0, n, 1, 1, n, n + 1].map((v) => j * n + i + v), k++ * 6);
    return new BufferGeometry().setAttribute("position", new BufferAttribute(position, 3)).setIndex(new BufferAttribute(index, 1));
  }
}

export function bytes(data: Uint8Array<ArrayBuffer>, side: number) {
  const texture = new DataTexture(data, side, side, RedFormat);
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** aMisc: its own light, how much of the lighthouse reaches it (−1: it hangs in the sky), a seed. */
const VERT = /* glsl */ `
attribute vec3 aMisc;
void main(){
  float far=distance(cameraPosition,position), light=beam(position.xz)*max(0.,aMisc.y);
  float b=aMisc.x*(aMisc.y<0.?(1.-uHigh)*(.8+.2*sin(uTime*(.6+aMisc.z)+aMisc.z*40.)):1.)*(.42+1.10*light)*exp(-far*far*(1.-uHigh)/120000.)*mix(1.,.8,uHigh), blur=clamp((16.-far)/12.,0.,1.);
  show(position,b/(1.+1.5*blur),clamp(light*.9,0.,1.),1.15+.75*clamp(b,0.,1.)+.5*exp(-far/40.)+1.6*blur,aMisc.z);
}
`;
const HIDE = /* glsl */ `void main(){ gl_Position=projectionMatrix*(viewMatrix*vec4(position-vec3(0.,(1.-smoothstep(.6,1.,uHold))*40.,0.),1.)); }`;

export function buildLand(relief: Relief, lamp: [number, number, number], uniforms: Uniforms, pines: number) {
  const all: number[] = [];
  let n = 0;
  const put = (x: number, y: number, z: number, light: number) => all.push(x, y, z, light, relief.sees(...lamp, x, y, z) ? 1 : 0.06, hash(n++, 2.7));

  for (let r = 92; r < 372; r += clamp(r / 72, 1.5, 4.4)) {
    const along = clamp(r / 72, 1.5, 4.4) / 2.5, turns = Math.round((Math.PI * 2 * r) / along);
    for (let i = 0; i < turns; i++) {
      const a = ((i + hash(i, r) * 0.8) / turns) * Math.PI * 2, x = COVE.cx + Math.sin(a) * r, z = COVE.cz - Math.cos(a) * r;
      if (Math.abs(x) > SIZE / 2 - 3 || Math.abs(z) > SIZE / 2 - 3) continue;
      const y = relief.at(x, z);
      if (y < 0.15) continue;
      // hill-shading, as on a chart; the sand a little lighter; and it runs out towards the edge
      const slope = clamp(0.5 + (y - relief.at(x + 3, z + 2.4)) / 5.2, 0, 1), edge = 1 - smooth(210, 285, Math.max(Math.abs(x), Math.abs(z)));
      put(x, y, z, (0.2 + 2.6 * slope ** 2.2 + 0.6 * (1 - smooth(0.4, 1.8, y))) * edge);
    }
  }
  for (let tries = 1, k = 0; k < pines && tries < pines * 40; tries++) {
    const x = (hash(tries, 1.3) - 0.5) * 520, z = (hash(tries, 7.9) - 0.5) * 520, y = relief.at(x, z);
    if (y < 2.2 || y > 34 || fbm(x * 0.03 + 4, z * 0.03) < 0.42) continue; // clustered groves
    const size = 0.6 + hash(tries, 3.3) * 0.9, high = 6 * size * (0.8 + hash(tries, 2.2) * 0.6), edge = 1 - smooth(210, 285, Math.max(Math.abs(x), Math.abs(z)));
    k++;
    for (let i = 0; i < 15; i++) {
      const f = (i + 0.5) / 15, a = hash(tries, i + 11) * Math.PI * 2, r = 1.5 * size * (1 - f) * Math.sqrt(hash(i, tries));
      put(x + Math.cos(a) * r, y - 0.4 + high * f, z + Math.sin(a) * r, (0.7 + 0.9 * Math.max(0, Math.cos(a - 2.4))) * edge);
    }
  }
  // some of the cloud never settles, as on the field: above the hills it gives the eye something to turn by
  for (let k = 0; k < 520; k++) {
    const a = hash(k, 5.1) * Math.PI * 2, up = 0.09 + 0.6 * hash(k, 8.3) ** 1.6, r = 330 + 60 * hash(k, 1.9);
    all.push(Math.sin(a) * r * Math.cos(up), r * Math.sin(up), -Math.cos(a) * r * Math.cos(up), 0.7 + 4 * hash(k, 3.7) ** 4, -1, hash(n++, 2.7));
  }
  const data = new Float32Array(all), position = new Float32Array(n * 3), misc = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    position.set(data.subarray(i * 6, i * 6 + 3), i * 3);
    misc.set(data.subarray(i * 6 + 3, i * 6 + 6), i * 3);
  }
  const points = new Points(new BufferGeometry().setAttribute("position", new BufferAttribute(position, 3)).setAttribute("aMisc", new BufferAttribute(misc, 3)), glow(uniforms, VERT));
  const under = new Mesh(relief.surface(), hider(uniforms, HIDE));
  points.frustumCulled = under.frustumCulled = false;
  under.renderOrder = FIRST;
  return { points, under, count: n };
}
