/**
 * A cloud of points in a slow current. It comes out of the name, and gathers into the bay of Pollença at night, lit by its two
 * lights, or into four other forms: raster (the map as numbers), waves (two sources), signal (both lights against time), island (Mallorca).
 *
 * Units are nautical miles, x east, y north, z up. Readings decides what it shows; this draws it.
 */
import {
  AddEquation,
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  DoubleSide,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  Mesh,
  OneFactor,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
} from "three";
import { LIGHTS, onIsland, SMALL, toLatLon, type Light, type Point } from "./chart";
import { DUST_VERT, LAND_FRAG, LAND_VERT, POINTS_FRAG, POINTS_VERT } from "./glsl";
import { fill } from "./letters";
import { metres, type Maps, type Relief } from "./map";
import { scatter, STRIDE, surface } from "./points";

/** Where the camera stands: heading and height in degrees, distance in miles, the point it looks at, and how far off centre that sits. */
export interface View {
  heading: number;
  pitch: number;
  dist: number;
  shift: Point;
  lens: Point;
}
export type Form = "raster" | "waves" | "signal" | "island";

export const LIFT = 2.2; // heights are drawn a little over twice as high
const LENS = 26; // degrees
const RAD = Math.PI / 180;

export class Field {
  view: View = { heading: 0, pitch: 34, dist: 16.4, shift: [0.35, 0.1], lens: [0, 0] };
  /** How far each form has come, 0 to 1. `hold` is the bay itself, `thin` the cloud gone out into the dark. */
  form: Record<Form, number> = { raster: 0, waves: 0, signal: 0, island: 0 };
  hold = 0;
  thin = 0;
  /** The receiver, and how far it has come in. */
  here = { at: [0, 0] as Point, in: 0 };
  /** Base brightness, and brightness of the light received. */
  light = { base: 0.38, gain: 3 };
  still = false;
  /** Rectangles the field stays dark behind: middle and half size, 0 to 1 from the lower left corner. And how dark, 0 to 1. */
  readonly quiet = new Float32Array(24).fill(-9);
  readonly veil = new Float32Array(6);
  /** Behind the name: its upper edge, 0 to 1 from the lower one of the screen, and how much light is left below it. */
  shade: [edge: number, left: number] = [0, 1];
  /** The points start in the letters of the name. */
  from = false;
  /** How far the letters have gone, 0 to 1. */
  go = 0;

  private W = 1;
  private H = 1;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(LENS, 1, 1, 100);
  private readonly renderer: WebGLRenderer;
  private readonly glow: Points;
  private readonly dust: Points;
  private readonly numbers: Float32Array;
  private readonly inName: BufferAttribute;
  private readonly land: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly isle: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly p = new Vector3();
  private readonly u = {
    uT: { value: 0 },
    uBorn: { value: 0 },
    uDpr: { value: 1 },
    uAmb: { value: 0.38 },
    uGain: { value: 3 },
    uStill: { value: 0 },
    uFocus: { value: 16.4 },
    uHold: { value: 0 },
    uThin: { value: 0 },
    uForm: { value: new Vector4() },
    uHere: { value: new Vector3() },
    uQuiet: { value: this.quiet },
    uVeil: { value: this.veil },
    uShade: { value: new Vector2(0, 1) },
    uFrom: { value: 0 },
    uGo: { value: 0 },
    uLift: { value: LIFT },
    uMid: { value: new Vector2(0.35, 0.55) },
    uA: { value: new Vector2(...LIGHTS.a.at) },
    uF: { value: new Vector2(...LIGHTS.f.at) },
  };

  constructor(canvas: HTMLCanvasElement, private readonly maps: Maps) {
    this.renderer = new WebGLRenderer({ canvas, antialias: false, stencil: false, powerPreference: "low-power" });
    this.renderer.setClearColor(0x040506);
    this.renderer.sortObjects = false; // the land first, then the points, as they are added
    // a card that cannot draw this shows the still instead
    this.renderer.debug.onShaderError = (gl, program) => { throw new Error(gl.getProgramInfoLog(program) || "shader"); };
    this.camera.up.set(0, 0, 1);

    this.land = this.relief(maps.bay, (p) => p);
    this.isle = this.relief(maps.island, onIsland, SMALL);
    const numbers = (this.numbers = scatter(maps)), all = new BufferGeometry(), few = new BufferGeometry(), half = new BufferGeometry(), inter = new InterleavedBuffer(numbers, STRIDE);
    const layout: [name: string, size: number, offset: number][] = [["position", 3, 0], ["aLit", 2, 3], ["aMisc", 4, 5], ["aIsl", 4, 9]];
    for (const [name, size, offset] of layout) for (const g of [all, few, half]) g.setAttribute(name, new InterleavedBufferAttribute(inter, size, offset));
    this.inName = new BufferAttribute(new Float32Array(inter.count * 2).fill(9), 2);
    for (const g of [all, few, half]) g.setAttribute("aName", this.inName);
    // one point in eight is drawn again, for the glow; and one in two stands in the letters when they go
    const every = (n: number) => new BufferAttribute(Uint32Array.from({ length: Math.ceil(inter.count / n) }, (_, i) => i * n), 1);
    this.points(all, 0);
    this.glow = this.points(few.setIndex(every(8)), 30);
    this.dust = this.points(half.setIndex(every(2)), 0, DUST_VERT);
  }

  private points(geometry: BufferGeometry, halo: number, vertexShader = POINTS_VERT) {
    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader: POINTS_FRAG,
      uniforms: { ...this.u, uHalo: { value: halo }, uSoft: { value: halo ? 1 : 0 } },
      transparent: true,
      depthWrite: false,
      blending: CustomBlending,
      blendEquation: AddEquation,
      blendSrc: OneFactor,
      blendDst: OneFactor,
    });
    return this.add(new Points(geometry, material));
  }

  private relief(map: Relief, place: (p: Point) => Point, scale?: number) {
    const { position, index } = surface(map, place, scale), geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(position, 3)).setIndex(new BufferAttribute(index, 1));
    const { uA } = this.u, uniforms = { uA, uLift: { value: scale ? 2.6 : LIFT }, uSink: { value: 1 }, uFront: { value: 99 } };
    return this.add(new Mesh(geometry, new ShaderMaterial({ vertexShader: LAND_VERT, fragmentShader: LAND_FRAG, uniforms, colorWrite: false, side: DoubleSide })));
  }

  private add<T extends Points | Mesh>(thing: T): T {
    thing.frustumCulled = false; // the shader moves everything
    this.scene.add(thing);
    return thing;
  }

  /** Compiles without holding up the page. */
  compile() {
    return this.renderer.compileAsync(this.scene, this.camera);
  }

  size(W: number, H: number, ratio: number) {
    this.W = W;
    this.H = H;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(W, H, false);
    this.u.uDpr.value = ratio * Math.max(1, Math.min(W / 1440, H / 900));
  }

  /** Gives every point its place in the letters of the name, for the bay as `view` shows it. */
  letters(name: HTMLElement, view: View) {
    const { numbers, inName, W, H } = this, n = inName.count, x = new Float32Array(n), y = new Float32Array(n), was = this.view;
    this.view = view;
    this.aim(0);
    for (let i = 0; i < n; i++) {
      const p = this.project(numbers[i * STRIDE], numbers[i * STRIDE + 1], numbers[i * STRIDE + 2] * LIFT);
      x[i] = p[0] / W;
      y[i] = p[1] / H;
    }
    this.view = was;
    if (fill(name, W, H, x, y, inName.array as Float32Array)) inName.needsUpdate = true;
  }

  /** Points the camera. It drifts, too slowly to notice. */
  aim(t: number) {
    const { heading, pitch, dist, shift, lens } = this.view, { camera, W, H } = this, go = this.still ? 0 : 1;
    const a = (heading + go * 2.6 * Math.sin(t / 34)) * RAD, b = (pitch + go * 1.1 * Math.sin(t / 47)) * RAD;
    camera.position.set(shift[0] - Math.sin(a) * Math.cos(b) * dist, shift[1] - Math.cos(a) * Math.cos(b) * dist, Math.sin(b) * dist);
    camera.lookAt(shift[0], shift[1], 0);
    camera.setViewOffset(W, H, (-lens[0] * W) / 2, (lens[1] * H) / 2, W, H);
    camera.updateMatrixWorld();
  }

  /** Miles to pixels. */
  project(x: number, y: number, z = 0): Point {
    const p = this.p.set(x, y, z).project(this.camera);
    return [((p.x + 1) / 2) * this.W, ((1 - p.y) / 2) * this.H];
  }

  /** Pixels to miles, on the water. Null above the horizon. */
  water(x: number, y: number): Point | null {
    const eye = this.camera.position, p = this.p.set((x / this.W) * 2 - 1, 1 - (y / this.H) * 2, 0.5).unproject(this.camera).sub(eye).normalize();
    if (p.z > -1e-4) return null;
    const k = -eye.z / p.z;
    return [eye.x + p.x * k, eye.y + p.y * k];
  }

  /** How much of a light reaches a place, 0 to 1. 0: the land is in the way. */
  reach([x, y]: Point, light: Light) {
    const { px, w, h, west, east, north, south } = this.maps.bay, [lat, lon] = toLatLon(x, y);
    const i = Math.round(((lon - west) / (east - west)) * w), j = Math.round(((north - lat) / (north - south)) * h);
    if (i < 1 || j < 1 || i > w - 2 || j > h - 2) return 0;
    const q = (j * w + i) * 4 + (light === "a" ? 1 : 2);
    return (Math.max(px[q], px[q + 4], px[q - 4], px[q + 4 * w], px[q - 4 * w]) / 255) ** 2;
  }

  /** Metres above the sea. Null off the map. */
  height([x, y]: Point) {
    const { px, w, h, west, east, north, south, hmax } = this.maps.bay, [lat, lon] = toLatLon(x, y);
    const i = ((lon - west) / (east - west)) * w, j = ((north - lat) / (north - south)) * h;
    return i < 0 || j < 0 || i > w - 1 || j > h - 1 ? null : Math.max(0, metres(px[((j | 0) * w + (i | 0)) * 4], hmax));
  }

  /** `born`: seconds since l'Avançada was lit. Its first light wakes the cloud. */
  draw(t: number, born: number) {
    const { u, form: f, hold, here, land, isle } = this;
    this.aim(t);
    // ridges hide what is behind them, once the form they belong to has settled
    const gone = Math.min(1, (f.raster + f.waves + f.signal + f.island) * 4 + (1 - hold) * 6), come = Math.max(0, (f.island - 0.72) / 0.28);
    land.visible = gone < 1;
    land.material.uniforms.uSink.value = gone;
    land.material.uniforms.uFront.value = born;
    isle.visible = come > 0;
    isle.material.uniforms.uSink.value = 1 - come;

    u.uT.value = t;
    u.uBorn.value = born;
    u.uStill.value = this.still ? 1 : 0;
    u.uAmb.value = this.light.base;
    u.uGain.value = this.light.gain;
    u.uFocus.value = this.view.dist;
    u.uHold.value = hold;
    u.uThin.value = this.thin;
    u.uForm.value.set(f.raster, f.waves, f.signal, f.island);
    u.uHere.value.set(here.at[0], here.at[1], here.in);
    u.uShade.value.set(...this.shade);
    u.uFrom.value = this.from ? 1 : 0;
    u.uGo.value = this.go;
    this.dust.visible = this.go > 0 && this.go < 1;
    this.renderer.render(this.scene, this.camera);
  }

  get glows() { return this.glow.visible; }
  set glows(on: boolean) { this.glow.visible = on; }

  dispose() {
    this.scene.traverse((o) => {
      if (!(o instanceof Points || o instanceof Mesh)) return;
      o.geometry.dispose();
      (o.material as ShaderMaterial).dispose();
    });
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
