/**
 * A cloud of points in a slow current. It comes out of the name, and gathers into the bay of Pollença at night, lit by its two
 * lights, or into four other forms: raster (the map as numbers), waves (two sources), signal (both lights against time), island (Mallorca).
 *
 * Units are nautical miles, x east, y north, z up. Readings decides what it shows; this draws it, as much of it as the tier
 * of the device allows (src/lib/tier.ts).
 */
import {
  AddEquation,
  BufferAttribute,
  BufferGeometry,
  Color,
  CustomBlending,
  DoubleSide,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  LinearSRGBColorSpace,
  Matrix4,
  Mesh,
  OneFactor,
  OneMinusDstColorFactor,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
} from "three";
import type { Tier } from "@/lib/tier";
import { LIGHTS, onIsland, SMALL, toLatLon, type Light, type Point } from "./chart";
import { dot, LIT } from "./dot";
import { Glow } from "./glow";
import { DOT_FRAG, DUST_VERT, LAND_FRAG, LAND_VERT, POINTS_VERT } from "./glsl";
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

/** What a tier draws. */
interface Level {
  /** Points, for so many millions of pixels of the page, and of the screen. */
  many(page: number, screen: number): number;
  /** How they are laid out (points.ts), and how far each strays from its place, in miles. */
  cell: number;
  apart: number;
  stray: number;
  /** Of them: in the letters when they go, and in the glow. Where there is a glow, all light is added up in a buffer first (glow.ts). */
  dust: number;
  glow: number;
  /** The light of the points, all in all: 1 is as much as 72,000 plain ones gave. More where there is no glow to add its own. How wide a dot is, and how far it opens out of focus. */
  light: number;
  grain: number;
  open: number;
  /** How unequal the points are: 0, all alike; 1, all the light in a few. */
  spread: number;
  /** Cells of the map between two corners of the land. */
  every: number;
}
const LEVELS: Record<Tier, Level> = {
  high: { many: (_, screen) => Math.min(190e3, 112e3 + 14e3 * screen), cell: 2.4, apart: 0.55, stray: 0.02, dust: 0.5, glow: 0.25, light: 1.05, grain: 0.85, open: 1, spread: 0.6, every: 2 },
  medium: { many: () => 72e3, cell: 2.4, apart: 0.75, stray: 0.034, dust: 0.5, glow: 0, light: 1.15, grain: 0.78, open: 0.85, spread: 0.45, every: 3 },
  low: { many: (page) => Math.min(38e3, 27e3 + 1e4 * page), cell: 3.2, apart: 0.9, stray: 0.03, dust: 1, glow: 0, light: 1.2, grain: 0.6, open: 0.7, spread: 0.3, every: 4 },
  least: { many: (page) => Math.min(20e3, 13e3 + 6e3 * page), cell: 3.2, apart: 0.9, stray: 0.03, dust: 1, glow: 0, light: 1.2, grain: 0.6, open: 0.5, spread: 0.3, every: 4 },
};
const PLAIN = 72e3; // the number of points that light and width are reckoned by
const NARROW = 3; // pixels: the least a dot can be without flickering
const VOID = [4 / 255, 5 / 255, 6 / 255] as const; // --void
const BLACK = new Color(0), GROUND = new Color().setRGB(...VOID, LinearSRGBColorSpace);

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
  private ratio = 1;
  private readonly scene = new Scene();
  private readonly sparks = new Scene();
  private readonly camera = new PerspectiveCamera(LENS, 1, 1, 100);
  private readonly renderer: WebGLRenderer;
  private readonly count: number;
  private readonly wide: number; // the dots of the raster, against those of the finest
  private readonly points: Points<BufferGeometry, ShaderMaterial>;
  private readonly spark: Points<BufferGeometry, ShaderMaterial>;
  private readonly dust: Points<BufferGeometry, ShaderMaterial>;
  private readonly numbers: Float32Array;
  private readonly inName: BufferAttribute;
  /** What hides points: once for the picture, once for the glow. */
  private readonly land: Mesh<BufferGeometry, ShaderMaterial>[];
  private readonly isle: Mesh<BufferGeometry, ShaderMaterial>[];
  private glow: Glow | null = null;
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
    uCell: { value: new Vector4() },
    uStray: { value: 0 },
    uDot: { value: dot() },
  };

  /** Makes the points, a little at a time, and then the picture. `W`, `H`: the size of the page, for their number. */
  static async open(canvas: HTMLCanvasElement, maps: Maps, tier: Tier, W: number, H: number, ratio: number) {
    const { many, cell, apart } = LEVELS[tier], page = (W * H) / 1e6;
    const field = new Field(canvas, maps, tier, await scatter(maps, { cell, apart, many: many(page, page * ratio * ratio), narrow: H > 1.3 * W }));
    try {
      await field.compile();
    } catch (reason) {
      field.dispose();
      throw reason;
    }
    return field;
  }

  private constructor(canvas: HTMLCanvasElement, private readonly maps: Maps, tier: Tier, { points: numbers, raster }: Awaited<ReturnType<typeof scatter>>) {
    const renderer = (this.renderer = new WebGLRenderer({ canvas, antialias: false, stencil: false, powerPreference: tier === "high" ? "default" : "low-power" }));
    renderer.outputColorSpace = LinearSRGBColorSpace; // numbers go to the screen as they are, by way of a buffer or not
    renderer.sortObjects = false; // the land first, then the points, as they are added
    // a card that cannot draw this shows the still instead
    renderer.debug.onShaderError = (gl, program) => { throw new Error(gl.getProgramInfoLog(program) || "shader"); };
    this.camera.up.set(0, 0, 1);

    const { cell, every, stray } = LEVELS[tier], inter = new InterleavedBuffer((this.numbers = numbers), STRIDE);
    this.land = this.relief(maps.bay, (p) => p, every);
    this.isle = this.relief(maps.island, onIsland, every, SMALL);
    this.u.uCell.value.fromArray(raster);
    this.wide = cell / 2.4;
    this.u.uStray.value = stray;
    this.count = inter.count;
    this.inName = new BufferAttribute(new Float32Array(inter.count * 2).fill(9), 2);
    // the same numbers three times: as the points, as the glow, and in the letters when they go
    const layout: [name: string, size: number, offset: number][] = [["position", 3, 0], ["aLit", 2, 3], ["aMisc", 4, 5], ["aIsl", 4, 9], ["aShare", 1, 13]];
    const shape = () => layout.reduce((g, [name, size, offset]) => g.setAttribute(name, new InterleavedBufferAttribute(inter, size, offset)), new BufferGeometry()).setAttribute("aName", this.inName);
    this.points = this.dots(this.scene, shape(), POINTS_VERT);
    this.dust = this.dots(this.scene, shape(), DUST_VERT);
    this.spark = this.dots(this.sparks, shape(), POINTS_VERT);
    this.level(tier);
  }

  private dots(scene: Scene, geometry: BufferGeometry, vertexShader: string) {
    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader: DOT_FRAG,
      uniforms: { ...this.u, uLeast: { value: NARROW }, uEach: { value: 1 }, uGrain: { value: 1 }, uOpen: { value: 1 }, uSpread: { value: 0 }, uRaster: { value: 1 }, uSpark: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: CustomBlending,
      blendEquation: AddEquation,
      blendSrc: OneFactor,
      blendDst: OneFactor,
    });
    return this.add(scene, new Points(geometry, material));
  }

  private relief(map: Relief, place: (p: Point) => Point, every: number, scale?: number) {
    const { position, index } = surface(map, place, scale, every), geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(position, 3)).setIndex(new BufferAttribute(index, 1));
    const { uA } = this.u, uniforms = { uA, uLift: { value: scale ? 2.6 : LIFT }, uSink: { value: 1 }, uFront: { value: 99 } };
    const material = new ShaderMaterial({ vertexShader: LAND_VERT, fragmentShader: LAND_FRAG, uniforms, colorWrite: false, side: DoubleSide });
    return [this.scene, this.sparks].map((scene) => this.add(scene, new Mesh(geometry, material)));
  }

  private add<T extends Points | Mesh>(scene: Scene, thing: T): T {
    thing.frustumCulled = false; // the shader moves everything
    scene.add(thing);
    return thing;
  }

  /**
   * From here on as this tier has it. There can be fewer points than at the start, never more: any first part of the list is
   * the whole bay. The fewer there are, the wider each is drawn and the more light it gives.
   */
  level(tier: Tier) {
    const { count, renderer, u } = this, { dust, glow, grain, light, many, open, spread } = LEVELS[tier], page = (this.W * this.H) / 1e6;
    const n = Math.min(count, this.W > 1 ? Math.round(many(page, page * this.ratio ** 2)) : count), each = PLAIN / n;
    const set = (points: Points<BufferGeometry, ShaderMaterial>, much: number, values: Record<string, number>) => {
      points.geometry.setDrawRange(0, Math.round(much));
      for (const [name, value] of Object.entries(values)) points.material.uniforms[name].value = value;
    };
    set(this.points, n, { uEach: light * each, uGrain: 1.71 * grain * Math.sqrt(each), uOpen: open, uSpread: spread, uRaster: (3 * this.wide) / each });
    const letters = Math.min(count, dust * n), half = PLAIN / 2 / letters;
    set(this.dust, letters, { uEach: half, uGrain: 1.71 * grain * Math.sqrt(half) });

    this.glow?.dispose();
    this.glow = null;
    // straight to the screen, each dot takes only what is left to white: so many of them do not burn out there either
    const buffer = glow > 0 && ["EXT_color_buffer_float", "EXT_color_buffer_half_float"].some((name) => renderer.extensions.has(name));
    this.points.material.blendSrc = this.dust.material.blendSrc = buffer ? OneFactor : OneMinusDstColorFactor;
    if (!buffer) return;
    const sparks = glow * n;
    set(this.spark, sparks, { uSpark: ((0.24 * PLAIN) / sparks) / (LIT[0] * NARROW ** 2), uRaster: (5 * sparks) / PLAIN });
    this.glow = new Glow(renderer, VOID);
    if (this.W > 1) this.glow.size(this.W, this.H, this.ratio, u.uDpr.value / this.ratio);
  }

  /** Without holding up the page. */
  private async compile() {
    const { camera, glow, renderer, scene, sparks } = this;
    await Promise.all([scene, ...(glow ? [sparks, ...glow.parts] : [])].map((part) => renderer.compileAsync(part, camera)));
  }

  size(W: number, H: number, ratio: number) {
    this.W = W;
    this.H = H;
    this.ratio = ratio;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(W, H, false);
    const scale = Math.max(1, Math.min(W / 1440, H / 900)); // on a large screen everything is drawn larger
    this.u.uDpr.value = ratio * scale;
    this.glow?.size(W, H, ratio, scale);
  }

  /** Gives every point its place in the letters of the name, for the bay as `view` shows it. */
  letters(name: HTMLElement, view: View) {
    const { camera, numbers, inName } = this, n = inName.count, x = new Float32Array(n), y = new Float32Array(n), was = this.view;
    this.view = view;
    this.aim(0);
    this.view = was;
    // as `project` has it, but all of them in one go
    const m = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements;
    for (let i = 0, k = 0; i < n; i++, k += STRIDE) {
      const a = numbers[k], b = numbers[k + 1], c = numbers[k + 2] * LIFT, w = m[3] * a + m[7] * b + m[11] * c + m[15];
      x[i] = (1 + (m[0] * a + m[4] * b + m[8] * c + m[12]) / w) / 2;
      y[i] = (1 - (m[1] * a + m[5] * b + m[9] * c + m[13]) / w) / 2;
    }
    if (fill(name, this.W, this.H, x, y, inName.array as Float32Array)) inName.needsUpdate = true;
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
    land.forEach((mesh) => { mesh.visible = gone < 1; });
    land[0].material.uniforms.uSink.value = gone;
    land[0].material.uniforms.uFront.value = born;
    isle.forEach((mesh) => { mesh.visible = come > 0; });
    isle[0].material.uniforms.uSink.value = 1 - come;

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

    const { camera, glow, renderer } = this;
    renderer.setClearColor(glow ? BLACK : GROUND);
    glow?.gather(this.sparks, camera);
    glow?.open();
    renderer.render(this.scene, camera);
    glow?.close(camera);
  }

  dispose() {
    this.glow?.dispose();
    this.u.uDot.value.dispose();
    for (const { geometry, material } of [this.points, this.dust, this.spark, ...this.land, ...this.isle]) {
      geometry.dispose();
      material.dispose();
    }
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
