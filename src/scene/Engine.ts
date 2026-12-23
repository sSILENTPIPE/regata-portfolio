/**
 * The cove. It builds the place, sails the boat through it and draws it: the original's engine, on the page's black. It
 * knows nothing of languages. The page is told when something it says in words has changed (`change`), and ten times a
 * second the numbers (`read`).
 */
import * as THREE from "three";
import { dot } from "@/field/dot";
import { turn } from "@/lib/rest";
import { Pace, ratio, settle, tier } from "@/lib/tier";
import { Ambience } from "./audio";
import { Dinghy } from "./boat";
import { Controls } from "./controls";
import { COVE, clamp, smooth } from "./height";
import { buildLand, bytes, Relief } from "./land";
import { PLAIN, QUALITY } from "./quality";
import { COMMITTEE, HIDDEN, MARKS, Round, START, through, ZONE } from "./round";
import { damp, Sailing, wrap, type Point } from "./sailing";
import { buildSea } from "./sea";
import { thin, type Uniforms } from "./shaders";
import { Wake } from "./wake";
import { CELLS, Wind } from "./wind";
import { buildWorld, LAMP, LAMPS, LIGHTHOUSE, TURN } from "./world";

export type Phase = "ready" | "sailing" | "paused" | "done";
export const VIEWS = ["stern", "deck", "profile", "chart"] as const;
export type View = (typeof VIEWS)[number];

/** What the page says in words. */
export interface State {
  phase: Phase;
  view: View;
  sound: boolean;
  /** The mark to go to. 0 is the line: at the start, and when all the others are behind. */
  next: number;
  started: boolean;
  taken: readonly boolean[];
  /** The mark the automatic helm is steering to. */
  pilot: number | null;
  /** The mark she has just reached. It opens a part of the page. */
  opened: number | "hidden" | null;
  hint: "irons" | "heel" | "away" | null;
  time: number;
  best: number | null;
}
/** What it says in numbers. Angles in radians, speeds in metres per second. */
export interface Reading { from: number; wind: number; heading: number; speed: number; time: number; bearing: number; distance: number }
export interface Hooks { change(state: State): void; read(reading: Reading): void; lost(): void }
/** What lies on the picture: a label for each mark and one for the lighthouse, the cross under a finger, and the four buttons for two thumbs. */
export interface Overlay { marks: HTMLElement[]; light: HTMLElement; cross: HTMLElement; hands: HTMLElement[] }

/** The moon stands behind the boat's usual course, for a cool light on the sail; its glitter lies ahead. The original's. */
const MOON = new THREE.Vector3(-0.55, 0.42, 0.72).normalize();
const GLITTER = new THREE.Vector3(0.35, 0.28, -0.9).normalize();
const GATHER = 2.8; // seconds until the cloud has become the cove
const OPEN = 7; // seconds for which a mark's words stay
const V = () => new THREE.Vector3();
let record: number | null = null; // the best time, for as long as the page is open: nothing is stored
/** A group of short flashes, as many as the mark's number, every eight seconds. */
const flashes = (t: number, n: number) => { t = ((t % 8) + 8) % 8; let v = 0; for (let i = 0; i < n; i++) { const s = t - i * 1.1; if (s > 0) v += (1 - Math.exp(-s * 30)) * Math.exp(-s * 4); } return v; };

export class Engine {
  state: State = { phase: "ready", view: "stern", sound: true, next: 0, started: false, taken: [], pilot: null, opened: null, hint: null, time: 0, best: record };
  private readonly pace = new Pace(tier() ?? "low");
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(50, 1, 0.5, 1500);
  private readonly boat = new Sailing();
  private readonly ship = new Dinghy();
  private readonly moon = new THREE.DirectionalLight("#dbe5ec", 0);
  private readonly sky = new THREE.HemisphereLight("#cfdbe2", "#0b0e10", 0);
  private readonly beam = new THREE.DirectionalLight("#fffaf0", 0);
  private readonly relief = new Relief();
  private readonly uniforms: Uniforms = {
    uDot: { value: dot() }, uLeast: { value: 3 }, uGrain: { value: 1 },
    uTime: { value: 0 }, uDpr: { value: 1 }, uHold: { value: 0 }, uHigh: { value: 0 }, uScale: { value: 1 }, uLine: { value: 0 },
    uNoise: { value: null }, uDepth: { value: null }, uLantern: { value: V() }, uMoon: { value: GLITTER }, uBeam: { value: new THREE.Vector4() }, uGoal: { value: V() },
    uAt: { value: new THREE.Vector2() }, uBow: { value: new THREE.Vector2(0, -1) }, uDrift: { value: new THREE.Vector2() }, uWind: { value: new THREE.Vector2() },
    uEnd: { value: new THREE.Vector2(...COMMITTEE) }, uRose: { value: new THREE.Vector2() }, uLamps: { value: new Float32Array(16) },
    uQuiet: { value: Array.from({ length: 5 }, () => new THREE.Vector4(-9, -9, 0, 0)) },
    uKnock: { value: Array.from({ length: 7 }, () => new THREE.Vector2()) },
    uMarks: { value: MARKS.map(({ at }) => new THREE.Vector4(...at, 0, 0)) },
  };
  private controls!: Controls;
  private world!: ReturnType<typeof buildWorld>;
  private sea!: ReturnType<typeof buildSea>;
  private land!: Awaited<ReturnType<typeof buildLand>>;
  private trail!: Wake;
  private wind = new Wind();
  private round = new Round();
  private sound: Ambience | null = null;

  private W = 0;
  private H = 0;
  private boxes: DOMRect[] = [];
  private raf = 0;
  private last = 0;
  private time = 0;
  private hold = 0;
  private high = 0;
  /** How far the picture stands beside the middle of the screen, and above it: by the water, and in the chart. Pixels. */
  private aside = 0;
  private lift = [0, 0];
  /** The eye is still on its way, or the cloud has not become the cove yet. */
  private moving = true;
  private leaving = false;
  private stopped = false;
  private spoke = -1;
  private strain = 0;
  private until = 0;
  /** Where she is being steered to with a click, and the last way of looking at her that was not the chart. */
  private target: Point | null = null;
  private low: View = "stern";
  private readonly eye = V();
  private readonly spot = V();
  private readonly tmp = [V(), V(), V()];
  private readonly level = new THREE.Object3D();
  private readonly ray = new THREE.Raycaster();
  private readonly calm = matchMedia("(prefers-reduced-motion: reduce)");
  private readonly sizes = new ResizeObserver(() => this.resize());
  private readonly off = new AbortController();

  private constructor(private readonly canvas: HTMLCanvasElement, private readonly over: Overlay, private readonly hooks: Hooks) {
    const weak = this.pace.tier === "low" || this.pace.tier === "least"; // a weak computer does without smooth edges, but for a fine screen
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !weak || devicePixelRatio > 1, powerPreference: "high-performance" });
    this.renderer.setClearColor("#040506");
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  }

  /** Builds it a piece at a time, so that the page goes on moving, and draws the first picture. */
  static async open(canvas: HTMLCanvasElement, over: Overlay, hooks: Hooks, signal: AbortSignal) {
    const engine = new Engine(canvas, over, hooks);
    try {
      for (const step of engine.build()) {
        await step();
        await turn();
        signal.throwIfAborted();
      }
    } catch (reason) {
      engine.stop();
      throw reason;
    }
    engine.start();
    return engine;
  }

  private *build(): Generator<() => unknown> {
    const { scene, uniforms: u, relief, ship } = this, { land, sea, wake } = QUALITY[this.pace.tier];
    yield () => relief.measure();
    yield () => {
      u.uDepth.value = relief.texture();
      u.uNoise.value = bytes(this.wind.noise, CELLS);
      u.uNoise.value.wrapS = u.uNoise.value.wrapT = THREE.RepeatWrapping;
    };
    yield async () => {
      this.land = await buildLand(relief, [LIGHTHOUSE[0], LIGHTHOUSE[1] + LAMP, LIGHTHOUSE[2]], u, land);
      scene.add(this.land.hills, this.land.under);
    };
    yield () => {
      this.sea = buildSea(u, sea);
      this.trail = new Wake(u, wake);
      this.fill();
      scene.add(this.sea.water, this.sea.under, ...this.trail.points);
    };
    yield () => {
      const { solids, lines, lamps, flags, signs } = (this.world = buildWorld(u));
      scene.add(solids, lines, lamps, flags, signs);
    };
    yield () => {
      this.moon.position.copy(MOON);
      scene.add(ship.root, this.moon, this.sky, this.beam, this.beam.target);
      this.reset();
      this.resize();
      this.sail(0);
      this.draw(0);
      return this.renderer.compileAsync(scene, this.camera);
    };
  }

  private start() {
    const { signal } = this.off, { canvas } = this;
    this.controls = new Controls(canvas, this.over.cross, this.over.hands, { point: (x, y, first) => this.point(x, y, first), over: (x, y) => this.pick(x, y) !== null, hand: () => this.steer(null), key: (name) => this.key(name) });
    this.sizes.observe(canvas);
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.hooks.lost(); }, { signal });
    addEventListener("blur", () => this.pause(), { signal });
    document.addEventListener("visibilitychange", () => { if (document.hidden) this.pause(); }, { signal });
    for (const type of ["pointerup", "touchend", "click", "keydown"]) addEventListener(type, () => this.hear(), { signal }); // a phone lets sound begin only here
    this.set({ taken: [...this.round.taken] });
    this.wake();
  }

  /* ---- the round */

  private set(change: Partial<State>) {
    const { state } = this;
    if (!(Object.keys(change) as (keyof State)[]).some((k) => state[k] !== change[k])) return;
    this.state = { ...state, ...change };
    this.hooks.change(this.state);
  }

  /** Back behind the line, with another wind. */
  private reset() {
    this.boat.place(START.at[0], START.at[1], START.heading);
    this.round = new Round();
    this.target = null;
    this.strain = this.until = 0;
    this.spoke = -1;
    this.trail.clear();
    this.set({ next: 0, started: false, taken: [...this.round.taken], pilot: null, opened: null, hint: null, time: 0 });
  }

  /** Sets sail, or goes on after a pause. */
  begin() {
    if (this.state.phase === "done") return this.again();
    this.set({ phase: "sailing" });
    this.hear();
    this.wake();
  }

  pause() {
    if (this.state.phase !== "sailing") return;
    this.controls.release();
    this.set({ phase: "paused" });
    this.hear();
  }

  /** From the start, in another wind. The cove comes out of the cloud once more. */
  again() {
    this.wind = new Wind();
    this.reset();
    this.eye.set(0, 0, 0);
    this.hold = this.high = 0;
    this.set({ phase: "ready", view: this.low });
    this.begin();
  }

  mute() {
    this.set({ sound: !this.state.sound });
    this.hear();
  }

  /** Sound only while she sails. Browsers want a key or a click first; one that has no sound sails without it. */
  private hear() {
    const on = this.state.sound && this.state.phase === "sailing" && !this.leaving;
    try {
      if (on) this.sound ??= new Ambience();
    } catch {
      return;
    }
    this.sound?.setMuted(!on);
  }

  /** Another way of looking at her: the next one, or the chart and back. */
  look(chart = false) {
    if (this.state.phase === "ready") return;
    const { view } = this.state, to = chart ? (view === "chart" ? this.low : "chart") : VIEWS[(VIEWS.indexOf(view) + 1) % VIEWS.length];
    if (to !== "chart") this.low = to;
    this.set({ view: to });
    this.wake();
  }

  /** The automatic helm, to a mark; or a hand on the helm. */
  steer(pilot: number | null) {
    if (this.state.phase === "done") return;
    this.target = null;
    this.set({ pilot });
    if (pilot !== null && this.state.phase !== "sailing") this.begin();
  }

  private key(name: string) {
    const { phase } = this.state, digit = "12345".indexOf(name);
    if (name === "helm") { if (phase === "ready") this.begin(); }
    else if (digit >= 0 && name) this.steer(digit);
    else if (name === "enter") { if (phase === "sailing") return false; this.begin(); }
    else if (name === "p" || name === "escape") { if (phase === "sailing") this.pause(); else if (phase === "paused") this.begin(); else return false; }
    else if (name === "r") this.again();
    else if (name === "c") this.look(true);
    else if (name === "v") this.look();
    else if (name === "m") this.mute();
    else return false;
    return true;
  }

  /** Something on the picture has been pressed. */
  private point(x: number, y: number, first: boolean) {
    if (this.state.phase !== "sailing") {
      if (first && this.state.phase !== "done") this.begin();
      return;
    }
    const mark = first ? this.pick(x, y) : null;
    if (mark !== null) {
      this.controls.dragging = false;
      if (mark < MARKS.length) return this.steer(mark);
      this.steer(null);
      this.target = [...HIDDEN.at];
      return;
    }
    const { origin, direction } = this.aim(x, y), far = -origin.y / direction.y;
    if (direction.y > -0.01 || far > 420) return; // that was the sky
    this.steer(null);
    this.target = [origin.x + direction.x * far, origin.z + direction.z * far];
  }

  private aim(x: number, y: number) {
    this.ray.setFromCamera(new THREE.Vector2((x / this.W) * 2 - 1, 1 - (y / this.H) * 2), this.camera);
    return this.ray.ray;
  }

  /** The mark under a place on the picture. The beacon that is on no chart comes last. */
  private pick(x: number, y: number) {
    let best: number | null = null, least = 1;
    [...MARKS, HIDDEN].forEach(({ at }, i) => {
      const p = this.tmp[2].set(at[0], 1.6, at[1]), near = clamp((3.2 * this.uniforms.uScale.value) / p.distanceTo(this.camera.position), 24, 90);
      p.project(this.camera);
      const d = Math.hypot(((p.x + 1) / 2) * this.W - x, ((1 - p.y) / 2) * this.H - y) / near;
      if (p.z < 1 && d < least) [best, least] = [i, d];
    });
    return best;
  }

  /* ---- time */

  /** Runs until she rests; then a single picture for whatever has changed. */
  private wake() {
    if (!this.raf && !this.stopped) this.raf = requestAnimationFrame(this.frame);
  }

  private readonly frame = (now: number) => {
    this.raf = 0;
    if (this.stopped) return;
    const { last, pace } = this;
    if (last && pace.tier !== "high" && pace.early(now - last, 1)) return this.wake(); // about sixty pictures a second, on a faster screen too
    const paused = this.state.phase === "paused", took = last ? (now - last) / 1000 : 0, dt = Math.min(0.05, took), moves = paused ? 0 : dt;
    if (took && took < 1 && pace.next(took * 1000)) this.less();
    this.time += moves;
    this.sail(moves);
    this.draw(dt);
    const rests = paused && !this.moving && !this.leaving;
    this.last = rests ? 0 : now;
    if (!rests) this.wake();
  };

  /** Too slow: a tier down, now and on the next visit. */
  private less() {
    settle(this.pace.tier);
    this.fill();
    this.resize();
  }

  /** As many points as the tier has. Never more than she set out with. */
  private fill() {
    const { land, sea, grain } = QUALITY[this.pace.tier];
    thin(this.sea.water, sea, PLAIN.sea);
    thin(this.land.hills, land, PLAIN.land);
    this.uniforms.uGrain.value = grain;
  }

  private sail(dt: number) {
    const { boat, round, state, wind } = this, at: Point = [boat.x, boat.z], sails = state.phase === "sailing";
    wind.step(dt);
    const air = wind.at(...at), helm = sails ? this.controls.helm : { rudder: 0, sheet: -1 }; // resting: the sheet is let go
    let { target } = this;
    if (state.pilot !== null) {
      const { at: mark } = MARKS[state.pilot], far = Math.hypot(COVE.cx - mark[0], COVE.cz - mark[1]) || 1, crosses = !round.started || (!state.pilot && !state.next);
      // past the mark, not into it; and across the line, not to its end. Nothing counts before the start, so the line comes first
      target = crosses || !state.pilot ? through(at) : [mark[0] + ((COVE.cx - mark[0]) / far) * 4, mark[1] + ((COVE.cz - mark[1]) / far) * 4];
      if (sails && !crosses && Math.hypot(mark[0] - at[0], mark[1] - at[1]) < ZONE * (state.pilot ? 0.55 : 0.7)) this.steer(null);
    } else if (target && !this.controls?.dragging && Math.hypot(target[0] - at[0], target[1] - at[1]) < 4) this.target = null;

    boat.step(dt, { ...helm, target: sails ? target : null }, sails ? air : { from: air.from, speed: 0 }, this.world.things, 1 - this.live);
    this.trail.step(this.time, dt, boat, at);
    this.ship.show(dt, this.time, boat, air.gust, smooth(0, 5, -this.relief.at(boat.x, boat.z)), this.live);

    if (sails) {
      const came = round.step(dt, at, [boat.x, boat.z]), { near } = round;
      this.strain = boat.over > 0.5 && !target ? this.strain + dt : Math.max(0, this.strain - dt * 2);
      if (came === "finish") this.finish();
      else if (came) {
        this.until = this.time + OPEN;
        this.sound?.chime(came === "hidden" ? 440 : came === "start" ? 660 : 520 + (near as number) * 70);
        if (came === "start" && state.pilot === 0) this.steer(null);
        this.set({ opened: came === "start" ? 0 : near, started: true, taken: [...round.taken], next: round.next });
      }
      if (this.state.phase === "sailing")
        this.set({ opened: this.time < this.until ? this.state.opened : null, hint: boat.away ? "away" : boat.inIrons && boat.speed < 1.2 ? "irons" : this.strain > 1 ? "heel" : null });
    }
    if (this.spoke < 0 || this.time - this.spoke >= 0.1) {
      this.spoke = this.time;
      const [x, z] = MARKS[this.state.next].at;
      this.hooks.read({ from: air.from, wind: air.speed, heading: boat.heading, speed: boat.speed, time: round.time, bearing: Math.atan2(x - boat.x, boat.z - z), distance: Math.hypot(x - boat.x, z - boat.z) });
      this.sound?.update(air.speed, boat.speed);
    }
  }

  private finish() {
    const { time } = this.round;
    record = Math.min(time, record ?? time);
    this.sound?.chime(660);
    this.controls.release();
    this.target = null;
    this.set({ phase: "done", view: "chart", pilot: null, opened: null, hint: null, time, best: record });
    this.hear();
  }

  /** How much of the restless small movements there is: none for those who have asked their system for less. */
  private get live() { return this.calm.matches ? 0 : 1; }

  /* ---- the picture */

  /** The words on the page: behind them it stays darker, and no label lies on them. */
  quiet(boxes: DOMRect[]) {
    this.boxes = boxes;
    (this.uniforms.uQuiet.value as THREE.Vector4[]).forEach((q, i) => {
      const b = boxes[i];
      if (b && this.W) q.set((b.left + b.right) / 2 / this.W, 1 - (b.top + b.bottom) / 2 / this.H, b.width / 2 / this.W, b.height / 2 / this.H);
      else q.set(-9, -9, 0, 0);
    });
    if (this.state.phase === "paused") this.wake();
  }

  private resize() {
    const { canvas, camera, renderer, uniforms } = this, W = canvas.clientWidth, H = canvas.clientHeight;
    if (!W || !H) return;
    [this.W, this.H] = [W, H];
    const { tier } = this.pace, dpr = Math.min(QUALITY[tier].ratio, ratio(tier, W, H));
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.fov = W < H ? 62 : 50; // an upright phone needs a wider lens
    // the words are at the foot of the screen, and on a phone the thumbs too: she sails above them, on a low screen beside them
    const low = H < 560 && W > H, thumbs = matchMedia("(pointer: coarse)").matches;
    this.aside = low ? (getComputedStyle(canvas).direction === "rtl" ? 0.13 : -0.13) * W : 0;
    this.lift = low ? [H * 0.07, H * 0.07] : thumbs ? [104, 40] : [44, 0];
    camera.updateProjectionMatrix();
    uniforms.uDpr.value = dpr;
    uniforms.uScale.value = H / 2 / Math.tan((camera.fov * Math.PI) / 360);
    this.quiet(this.boxes);
    this.wake();
  }

  private draw(dt: number) {
    const { beam, boat, camera, ship, time: t, uniforms: u, wind, world } = this, { next, phase, taken } = this.state, { near } = this.round, line = next === 0; // to the line, or back to it
    this.hold = this.calm.matches ? 1 : clamp(this.hold + (this.leaving ? -dt / 0.7 : dt / GATHER), 0, 1);
    this.view(dt);

    const born = smooth(0.55, 1, this.hold), high = u.uHigh.value as number;
    u.uTime.value = t;
    u.uHold.value = this.hold;
    u.uAt.value.set(boat.x, boat.z);
    u.uBow.value.set(Math.sin(boat.heading), -Math.cos(boat.heading));
    u.uDrift.value.set(wind.drift.x, wind.drift.z);
    u.uWind.value.set(-Math.sin(wind.from), Math.cos(wind.from));

    /* the lighthouse: its beam goes round, and lights what it meets */
    const points = ((t / TURN) * 2 * Math.PI) % (2 * Math.PI), [lx, ly, lz] = LIGHTHOUSE, off = (x: number, z: number) => Math.abs(wrap(Math.atan2(z - lz, x - lx) - points));
    u.uBeam.value.set(lx, lz, points, 1);
    beam.position.set(lx, ly + LAMP, lz);
    beam.target.position.set(boat.x, 2, boat.z);
    beam.intensity = born * 2.6 * Math.exp(-((off(boat.x, boat.z) / 0.14) ** 2));
    this.moon.intensity = born * 0.85;
    this.sky.intensity = born * 0.2;
    ship.lantern.intensity = born * 2.4 * (1 - 0.6 * high);
    ship.root.updateMatrixWorld();
    ship.lantern.getWorldPosition(u.uLantern.value);
    camera.updateMatrixWorld();
    ship.moon(this.tmp[0].copy(MOON).transformDirection(camera.matrixWorldInverse), born * 0.3);

    /* lamps, and the signs on the water */
    const lamps = u.uLamps.value as Float32Array, breath = 0.5 + 0.5 * Math.sin(t * 2.2);
    MARKS.forEach((_, i) => {
      const goal = i === next && phase !== "done";
      lamps[i] = goal ? 0.3 + flashes(t, i + 1) : taken[i] ? 0.14 : 0.1 + 0.55 * flashes(t + i * 1.7, i + 1);
      const ring = u.uMarks.value[i] as THREE.Vector4;
      ring.w = damp(ring.w, phase === "ready" || phase === "done" ? 0.12 : near === i ? 0.8 : goal ? 0.34 + 0.14 * breath : taken[i] ? 0.05 : 0.16, 5, dt);
    });
    lamps[LAMPS.lighthouse] = 0.34 + 1.5 * Math.exp(-((off(camera.position.x, camera.position.z) / 0.2) ** 2));
    lamps[LAMPS.terrace] = 0.42;
    lamps[LAMPS.hut] = 0.5;
    lamps[LAMPS.antenna] = Math.sin(t * 4) > 0.3 ? 0.7 : 0.05;
    lamps[LAMPS.hidden] = 0.75 * flashes(t * 1.4, 1);
    lamps[LAMPS.committee] = line ? 0.5 + 0.5 * breath : 0.4;
    lamps[LAMPS.boat] = 0.42 + 0.5 * high;
    u.uLine.value = damp(u.uLine.value, line ? 0.55 + 0.3 * breath : 0.14, 4, dt);
    const [gx, gz] = line ? through([boat.x, boat.z]) : MARKS[next].at;
    u.uGoal.value.set(gx, gz, damp(u.uGoal.value.z, phase === "sailing" ? 0.42 : 0, 4, dt));
    u.uRose.value.set(wind.from, damp(u.uRose.value.y, phase === "sailing" || phase === "paused" ? 0.10 + 0.55 * smooth(1.25, 0.75, Math.abs(boat.twa)) + 0.25 * high : 0, 4, dt));
    world.knocks.forEach((k, i) => {
      k.vx += (-14 * k.x - 1.7 * k.vx) * dt;
      k.vz += (-14 * k.z - 1.7 * k.vz) * dt;
      k.x += k.vx * dt;
      k.z += k.vz * dt;
      u.uKnock.value[i].set(k.x, k.z);
    });

    this.renderer.render(this.scene, camera);
    this.label(born);
  }

  /** The original's four ways of looking at her. The chart now shows the whole cove, north at the top. */
  private view(dt: number) {
    const { boat: b, camera, eye, level, spot } = this, { phase, view } = this.state, [desired, look, was] = this.tmp;
    const fx = Math.sin(b.heading), fz = -Math.cos(b.heading), windward = b.twa >= 0 ? 1 : -1, t = this.time;
    const from = (ahead: number, right: number, up: number, into: THREE.Vector3) => into.set(b.x + fx * ahead - fz * right, up, b.z + fz * ahead + fx * right);
    const how = phase === "ready" ? "ready" : view === "chart" ? this.low : view;
    if (how === "ready") {
      // she waits behind the line, seen from her quarter
      const a = 0.55 + 0.4 * Math.sin(t * 0.09) * this.live;
      from(-Math.cos(a) * 24, Math.sin(a) * 24, 6.5, desired);
      from(3, 0, 2.6, look);
    } else if (how === "deck") {
      from(-5.2, windward * 2.6, 2.9, desired);
      from(1.6, 0, 1.1, look);
    } else if (how === "profile") {
      from(1.1, -windward * 11.5, 2.5, desired);
      from(0, 0, 2.4, look);
    } else {
      from(-15 - Math.min(6, b.speed * 0.9), 0, 6.8, desired);
      from(6, 0, 2, look);
    }
    desired.x += Math.sin(t * 0.21) * 0.9 * this.live;
    desired.y += Math.sin(t * 0.17 + 1) * 0.4 * this.live;
    desired.z += Math.cos(t * 0.13) * 0.6 * this.live;
    const near = (v: number, to: number, pace: number) => (dt ? damp(v, to, pace, dt) : eye.lengthSq() ? v : to), first = !eye.lengthSq(), pace = phase === "ready" ? 1.2 : 2.6;
    was.copy(eye);
    eye.set(near(eye.x, desired.x, pace), near(eye.y, desired.y, pace), near(eye.z, desired.z, pace));
    eye.y = Math.max(eye.y, this.relief.at(eye.x, eye.z) + 1.8); // over the hill, not through it
    if (first) spot.copy(look);
    else spot.lerp(look, 1 - Math.exp(-4 * dt));

    /* and from there up to the chart */
    this.high = damp(this.high, view === "chart" && phase !== "ready" ? 1 : 0, this.calm.matches ? 60 : 2.6, dt);
    const e = this.high < 0.002 ? 0 : this.high > 0.998 ? 1 : smooth(0, 1, this.high);
    const { aside, lift: [sea, chart], W, H } = this;
    camera.setViewOffset(W, H, aside, sea + (chart - sea) * e, W, H);
    this.moving = !dt || this.hold < 1 || e !== Number(view === "chart") || eye.distanceToSquared(was) > 1e-6 || spot.distanceToSquared(look) > 1e-3;
    camera.position.copy(eye);
    camera.lookAt(spot);
    this.uniforms.uHigh.value = e;
    if (!e) return;
    const wide = Math.tan((camera.fov * Math.PI) / 360), up = Math.max(168 / wide, 140 / (wide * camera.aspect));
    level.position.set(12, up, 4.01);
    level.up.set(0, 0, -1);
    level.lookAt(12, 0, 4);
    level.rotateY(Math.PI); // lookAt turns an object's back to what a camera would see
    camera.position.lerp(level.position, e);
    camera.quaternion.slerp(level.quaternion, e);
  }

  /** The labels on the picture: the number of each mark, how far the next one is, and the light's character. */
  private label(born: number) {
    const { camera, H, over, state: { next, phase }, tmp: [p], W } = this, taken: [number, number][] = [];
    const put = (e: HTMLElement, x: number, y: number, up: number, alpha: number, text: string, hold = false) => {
      if (e.textContent !== text) e.textContent = text;
      p.set(x, up, y).applyMatrix4(camera.matrixWorldInverse);
      const behind = p.z > -1, w = text.length * 4.5 + 10;
      p.applyMatrix4(camera.projectionMatrix);
      let sx = ((behind ? -p.x : p.x) / 2 + 0.5) * W, sy = (0.5 - p.y / 2) * H - 12;
      const gone = behind || sx < w || sx > W - w || sy < 20 || sy > H - 20;
      if (gone && !hold) alpha = 0;
      if (gone && hold) {
        // out of the picture: at its edge, on the side to turn to
        const right = behind ? p.x < 0 : sx > W / 2; // behind the eye the picture is the wrong way round
        e.textContent = right ? `${text} →` : `← ${text}`;
        sx = right ? W - w - 34 : w + 34;
        sy = clamp(behind ? H * 0.46 : sy, H * 0.3, H * 0.6);
      }
      const hides = (b: DOMRect) => sx + w > b.left && sx - w < b.right && sy + 11 > b.top && sy - 11 < b.bottom;
      if (hold) for (const b of this.boxes) if (hides(b)) sy = b.top > H / 2 ? b.top - 15 : b.bottom + 15;
      if (this.boxes.some(hides) || taken.some(([a, b]) => Math.abs(a - sx) < 2 * w && Math.abs(b - sy) < 22)) alpha = 0;
      if (alpha > 0) taken.push([sx, sy]);
      e.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`;
      e.style.opacity = (alpha * born).toFixed(2);
    };
    const far = (i: number) => Math.round(Math.hypot(MARKS[i].at[0] - this.boat.x, MARKS[i].at[1] - this.boat.z));
    [next, ...MARKS.keys()].forEach((i, k) => {
      if (k && i === next) return;
      const goal = !k && phase !== "done", [x, z] = MARKS[i].at;
      put(over.marks[i], x, z, 4.4, goal ? 1 : 0.8, goal ? `${i + 1} · ${far(i)} m` : `${i + 1}`, goal && phase !== "ready");
    });
    put(over.light, LIGHTHOUSE[0], LIGHTHOUSE[2], LIGHTHOUSE[1] + 20, 0.8, `Fl ${TURN}s`);
  }

  /* ---- the end */

  /** Lets everything go, as it came. */
  leave() {
    this.leaving = true;
    this.controls.stop();
    this.hear();
    this.wake();
  }

  stop() {
    if (this.stopped) return;
    this.stopped = true;
    cancelAnimationFrame(this.raf);
    this.off.abort();
    this.sizes.disconnect();
    this.controls?.stop();
    this.sound?.dispose();
    this.ship.dispose();
    const textures = new Set<THREE.Texture>(), keep = (v: unknown) => { if (v instanceof THREE.Texture) textures.add(v); };
    this.scene.traverse((o) => {
      const { geometry, material } = o as THREE.Mesh;
      geometry?.dispose();
      for (const m of [material ?? []].flat()) {
        Object.values(m).forEach(keep);
        m.dispose();
      }
    });
    Object.values(this.uniforms).forEach((u) => keep(u.value));
    textures.forEach((t) => t.dispose());
    this.renderer.dispose();
    if (!this.renderer.getContext().isContextLost()) this.renderer.forceContextLoss();
    this.scene.clear();
  }
}
