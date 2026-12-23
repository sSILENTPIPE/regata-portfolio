/**
 * What the field says: the form it takes for each part of the page, the receiver under the pointer, bearings, the light
 * characters, the trace of both lights, and the clock. The words belong to the page; this writes only numbers.
 */
import { PARTS, profile, type Part } from "@/data/profile";
import { Pace, ratio, settle, type Tier } from "@/lib/tier";
import { bearing, CLUB, LIGHTS, onIsland, PALMA, toLatLon, type Light, type Point } from "./chart";
import { LIFT, type Field, type Form, type View } from "./Field";
import { flashing, occulting, PRINTED } from "./lights";
import type { Parts } from "./parts";

type Box = [left: number, top: number, right: number, bottom: number];
/** On the first screen, on the others, or on all of them. */
type When = "name" | "facts" | "all";
type Note = [text: string, alpha: number, spots: Point[]];

const VOID = "4,5,6";
const INK = "228,232,234"; // as in the stylesheet
const BOTH: Light[] = ["a", "f"];
const FORM = { code: "raster", study: "waves", head: "signal", web: "island" } as const satisfies Partial<Record<Part, Form>>; // behind the name, and for sailing, it is the bay itself
const TO_PALMA = "225° 28.5 M"; // from the club to the centre of Palma, on the ellipsoid
const CHANGE = 2.8; // seconds from one form to another, at the fastest
const SOFT = 46; // pixels: how far the dark behind the words reaches out round them
const BESIDE: Record<Light, number> = { a: -0.25, f: 4.5 }; // where each light sits beside its signal: just behind the last row

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const mod = (v: number, n: number) => ((v % n) + n) % n;
const soft = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const pad = (n: number | string, w: number) => String(n).padStart(w, "0");
const ink = (alpha: number) => `rgba(${INK},${alpha.toFixed(3)})`;
const every = <K extends string>(keys: readonly K[]) => Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;
/** The bay takes shape on every second group of Formentor's flashes, and lets go again: 0 to 1. */
const gather = (t: number) => { t = mod(t, 40); return soft(0, 5, t) * (1 - soft(14, 23, t)); };

const CLOCK = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });

export class Readings {
  private readonly canvas: HTMLCanvasElement;
  private readonly over: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly labels: Record<Light, HTMLElement>;
  private readonly slot: Record<"pos" | "place" | "trace" | "clock" | "hidden", HTMLElement>;
  private readonly name: HTMLElement;
  private readonly quiet: HTMLElement[];
  private readonly list: HTMLElement[];

  /** How far each reading has come in, and how far the field has come to each part. 0 to 1. */
  private readonly ask = every(["probe", "sail", "code", "study", "head", "web"] as const);
  private readonly form = every(PARTS);
  private near = every(PARTS);
  private views = {} as Record<Part, View>;
  /** Where the receiver has been put down, and where it is on its way there. */
  private probe: Point | null = null;
  private at: Point = CLUB;
  private readonly got = { a: 1, f: 0 };
  private readonly shown = { a: 1, f: 1 };
  private readonly wide = { a: 0, f: 0 };
  private seen = 0; // the trace, which the first screen does without
  private moved = false; // the receiver has been somewhere else: the visitor knows

  private W = 0;
  private H = 0;
  private D = 1; // pixels of the screen for one of the page
  private boxes: [Box, When][] = [];
  private masks: HTMLCanvasElement[] = [];
  private marks: Box[] = []; // where lines and lamps have been drawn this time
  private drawn = ""; // the size of the name the points know
  private strip: Box = [0, 0, 0, 0];
  private face = "";
  private tall = false;
  private rtl = false;
  private still = false;

  private start = 0;
  private last = 0;
  private fresh = true; // the next picture follows none: how long it took says nothing
  private touched = 0;
  private readonly pace: Pace;
  private quarter = -1;
  private was: number;
  private raf = 0;
  private tick = 0;
  private idle = 0;
  private resting = false;
  private stopped = false;
  private readonly calm = matchMedia("(prefers-reduced-motion: reduce)");
  private readonly sizes = new ResizeObserver(() => this.resize());
  private readonly words = new ResizeObserver(() => this.measure());
  private readonly off = new AbortController();

  constructor(private readonly root: HTMLElement, private readonly page: HTMLElement, private readonly field: Field, private readonly parts: Parts, private dec: string, tier: Tier) {
    const $ = (s: string, e = page) => e.querySelector<HTMLElement>(s)!;
    this.canvas = $("[data-gl]", root) as HTMLCanvasElement;
    this.over = $("[data-ov]", root) as HTMLCanvasElement;
    this.ctx = this.over.getContext("2d")!;
    this.labels = { a: $("[data-lab=a]", root), f: $("[data-lab=f]", root) };
    this.slot = { pos: $("[data-pos]"), place: $("[data-place]"), trace: $("[data-trace]"), clock: $("[data-clock]"), hidden: $("[data-hidden]") };
    this.name = $(".name");
    this.quiet = [...page.querySelectorAll<HTMLElement>("[data-quiet]")];
    this.list = [...page.querySelectorAll<HTMLElement>("dl > [data-part]")];
    this.was = parts.s;
    this.pace = new Pace(tier);
    this.touched = performance.now() + 2500; // it opens at full speed
    if (parts.s < 0.5) this.form.name = 1; // the page opens on its first screen
    this.settle();
    this.resize();
    cancelAnimationFrame(this.raf);
    this.frame(performance.now()); // at once: a card that cannot draw this says so here
    this.sizes.observe(root);
    [this.name, ...this.quiet, ...this.list.map((e) => e.lastElementChild!)].forEach((e) => this.words.observe(e));
    this.listen();
    document.fonts.ready.then(() => this.measure());
  }

  /** Same field, another language. */
  speak(dec: string) {
    this.dec = dec;
    this.quarter = -1;
    this.measure();
  }

  private num(v: number) { return v.toFixed(1).replace(".", this.dec); }

  private degrees(v: number, width: number, plus: string, minus: string) {
    let d = Math.floor(Math.abs(v)), m = ((Math.abs(v) - d) * 60).toFixed(1);
    if (m === "60.0") { d++; m = "0.0"; }
    return `${pad(d, width)}°${pad(m, 4).replace(".", this.dec)}′${v < 0 ? minus : plus}`;
  }

  /* ---- size, framing, and the space the words need */

  private resize() {
    this.W = this.root.offsetWidth;
    this.H = this.root.offsetHeight;
    if (!this.W || !this.H) return;
    this.D = ratio(this.pace.tier, this.W, this.H);
    this.field.size(this.W, this.H, this.D);
    this.over.width = Math.round(this.W * this.D);
    this.over.height = Math.round(this.H * this.D);
    this.measure();
  }

  private measure() {
    const { W, H, field, page, name } = this;
    if (!W || !H || this.stopped) return;
    const box = (e: Element): Box => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
    const css = getComputedStyle(page);
    this.rtl = css.direction === "rtl"; // Arabic: words on the right
    this.tall = css.getPropertyValue("--tall").trim() === "1"; // the stylesheet decides
    this.strip = box(this.slot.trace);
    const blocks: [Box, When][] = [[this.stand(), "facts"], ...this.quiet.map((e): [Box, When] => [box(e), e.dataset.quiet as When])];
    // readings keep clear of the name as well; the field does not dim behind it
    const [first, last] = [name.children[1], name.lastElementChild!].map(box), letters: Box = [first[0], first[1], last[2], last[3]];
    this.boxes = [...blocks, [letters, "name"] as [Box, When]].map(([b, when]) => [[b[0] - 8, b[1] - 4, b[2] + 8, b[3] + 4], when]);
    this.masks = this.boxes.slice(0, 6).map(([b], i) => this.mask(b[2] - b[0], b[3] - b[1], this.masks[i]));
    const face = getComputedStyle(this.labels.a);
    this.face = `${face.fontSize} ${face.fontFamily}`; // readings are set like the light characters
    this.wide.a = this.wide.f = 0;
    this.views = this.tall ? this.upright() : this.level();
    field.quiet.fill(-9);
    blocks.forEach(([b], i) => field.quiet.set([(b[0] + b[2]) / 2 / W, 1 - (b[1] + b[3]) / 2 / H, (b[2] - b[0]) / 2 / W, (b[3] - b[1]) / 2 / H], i * 4));
    const drawn = [W, H, ...first, ...last].map(Math.round).join();
    if (drawn !== this.drawn) field.letters(name, this.views.name);
    this.drawn = drawn;
    this.wake();
  }

  /** What a block of words takes away from the lines and lamps round it: worked out once, then only laid over them. */
  private mask(w: number, h: number, old?: HTMLCanvasElement) {
    const k = this.D / 2, width = Math.ceil((w + 2 * SOFT) * k), height = Math.ceil((h + 2 * SOFT) * k);
    if (old?.width === width && old.height === height) return old;
    const canvas = Object.assign(document.createElement("canvas"), { width, height }), ctx = canvas.getContext("2d")!;
    ctx.shadowColor = ctx.fillStyle = "#000";
    ctx.shadowBlur = 30 * k;
    ctx.fillRect(SOFT * k, SOFT * k, w * k, h * k);
    return canvas;
  }

  /** The one place where the facts stand: as wide and as high as the longest of them, wherever the page is now. */
  private stand(): Box {
    const range = document.createRange(), [key, word] = this.list[0].children as unknown as HTMLElement[], a = key.getBoundingClientRect(), b = word.getBoundingClientRect();
    let w = 0, h = 0;
    for (const { lastElementChild: e } of this.list) {
      range.selectNodeContents(e!);
      w = Math.max(w, range.getBoundingClientRect().width);
      h = Math.max(h, (e as HTMLElement).offsetHeight);
    }
    const end = (parseFloat(getComputedStyle(word).top) || 0) + word.offsetHeight, top = end - h - (this.tall ? a.height : 0);
    return this.rtl ? [b.right - w, top, a.right, end] : [a.left, top, b.left + w, end];
  }

  /** One view per part: where the camera stands, and how far off centre the picture sits. */
  private level(): Record<Part, View> {
    const { W, H } = this, far = Math.max(1, (1.5 * H) / W), lens: Point = H < 560 ? [this.rtl ? -0.12 : 0.12, 0.1] : [0, 0]; // a low screen: clear of the words
    const view = (heading: number, pitch: number, dist: number, shift: Point): View => ({ heading, pitch, dist: dist * far, shift, lens });
    return {
      name: { ...view(3, 30, 13.6, [0.35, 0.45]), lens: [0, 0.34] }, // above the letters, and through them
      lang: view(0, 34, 16.4, [0.35, 0.1]),
      sail: view(4, 31, 14.6, [0.35, 0.45]),
      code: view(0, 60, 19.6, [0.35, -0.1]),
      study: view(-6, 42, 16.8, [0.5, 0.15]),
      head: view(-14, 32, 16.2, [0, 0.15]),
      web: view(0, 46, 18.8, [0.1, -0.15]),
      reach: view(-8, 30, 27, [0.35, 0.3]),
    };
  }

  private upright(): Record<Part, View> {
    const { W, H, field } = this;
    // looking up the bay from the south-west, centred in the space between the position at the top and the words
    const top = this.boxes.find(([, when]) => when === "all")![0][3], room = this.boxes[0][0][1] - top, name = this.boxes.at(-1)![0], want = Math.max(1, 0.54 * room), away = 29.5 * clamp((0.3 * H) / want, 0.86, 1.24);
    const middle: Point = [(LIGHTS.a.at[0] + LIGHTS.f.at[0]) / 2, (LIGHTS.a.at[1] + LIGHTS.f.at[1]) / 2];
    const view = (heading: number, pitch: number, dist: number, shift: Point, centre: Point, at = top + room / 2): View => {
      field.view = { heading, pitch, dist, shift, lens: [0, 0] };
      field.aim(0);
      return { ...field.view, lens: [0, ((field.project(...centre)[1] - at) / H) * 2] };
    };
    // the first screen: both lights over the letters, if there is room, and the bay running on through them
    const gap = Math.max(0.2 * H, 0.62 * name[1]);
    field.view = { heading: 44, pitch: 42, dist: 30, shift: [-0.1, 0.8], lens: [0, 0] };
    field.aim(0);
    const far = (30 * (field.project(...LIGHTS.a.at)[1] - field.project(...LIGHTS.f.at)[1])) / gap;
    return {
      name: view(44, 42, far, [-0.1, 0.8], middle, Math.max(0.2 * H, 0.66 * name[1])),
      lang: view(42, 43, away, [-0.05, 0.54], middle),
      sail: view(46, 41, away * 0.86, [-0.1, 0.95], middle),
      code: view(42, 70, away * 1.04, [0.55, 0], middle),
      study: view(42, 52, away, [0.55, 0], middle),
      head: view(-10, 38, away * 0.94, [0, 0], [0, 0]),
      web: view(0, 58, Math.max(away, (12.5 * H) / W / 0.4617), [this.rtl ? -0.25 : 0.35, 0], [0, 0]), // clear of the scale
      reach: view(34, 40, away * 1.5, [0, 0.5], middle),
    };
  }

  /** The camera between views. Returns how near each part is, and leaves the rest to the opening one. */
  private look() {
    const { form, views, field } = this, near = every(PARTS);
    let sum = 0;
    for (const p of PARTS) sum += near[p] = soft(0, 1, form[p]);
    const over = Math.max(1, sum), rest = Math.max(0, 1 - sum);
    const mix = (of: (v: View) => number) => PARTS.reduce((v, p) => (near[p] ? v + (of(views[p]) * near[p]) / over : v), of(views.lang) * rest);
    field.view = {
      heading: mix((v) => v.heading),
      pitch: mix((v) => v.pitch),
      dist: mix((v) => v.dist),
      shift: [mix((v) => v.shift[0]), mix((v) => v.shift[1])],
      lens: [mix((v) => v.lens[0]), mix((v) => v.lens[1])],
    };
    for (const p of PARTS) near[p] /= over;
    return near;
  }

  /** Is this rectangle clear of the edges, the words, and the two light characters? */
  private free(x: number, y: number, w: number, h: number, others: Box[] = []) {
    if (x < 12 || y < 8 || x + w > this.W - 12 || y + h > this.H - 8) return false;
    const not = this.near.name > 0.5 ? "facts" : "name";
    return ![...this.boxes.filter(([, when]) => when !== not).map(([b]) => b), ...others].some((b) => x < b[2] && x + w > b[0] && y < b[3] && y + h > b[1]);
  }

  /* ---- time */

  private settle() {
    this.field.still = this.still = this.calm.matches;
    this.fresh = true;
    clearInterval(this.tick);
    if (this.still) this.tick = window.setInterval(() => this.wake(), 1000);
  }

  private wake() {
    if (this.stopped || this.resting) return;
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame((now) => this.frame(now));
  }

  private frame(now: number) {
    if (this.stopped || this.resting || !this.W) return;
    const { ask, field, form, parts } = this;
    const live = !this.still;
    if (live) {
      this.raf = requestAnimationFrame((n) => this.frame(n));
      const { pace } = this, share = pace.tier !== "high" && now - this.touched > 4000 ? 2 : 1; // left alone, every other picture; a large machine need not save
      if (this.start && pace.early(now - this.last, share)) return;
      const { fresh } = this;
      this.fresh = !this.start;
      if (!fresh && pace.next(now - this.last, share)) this.less();
    }
    const dt = clamp((now - this.last) / 1000, 0, 0.1); // after a pause the field goes on where it was
    if (!this.start) field.from = live && parts.s < 0.5; // the bay comes out of the name; opened further down, it is just there
    this.last = now;
    this.start ||= now;
    const since = (now - this.start) / 1000, t = live ? 36 + since : 36, born = live ? (field.from ? since * 2.3 - 2.7 : since - 0.25) : 99;
    const ease = (seconds: number) => (live ? 1 - Math.exp(-dt / seconds) : 1);

    // the scroll sets a form and breaks it again; halfway between two parts there is only the cloud
    const i = Math.round(parts.s), part = PARTS[i], set = live ? 1 - soft(0.28, 0.5, Math.abs(parts.s - i)) : 1;
    const step = live ? dt / CHANGE : 1;
    for (const p of PARTS) form[p] += clamp((p === part ? set : 0) - form[p], -step, step);
    const flat = form.head + form.web < 0.02; // the receiver reads the bay, not a graph or an island
    const asked = this.probe && flat ? "probe" : part;
    for (const k in ask) {
      const key = k as keyof typeof ask;
      ask[key] += ((key !== asked ? 0 : key === "probe" ? 1 : soft(0.7, 1, form[key])) - ask[key]) * ease(0.42);
    }
    const aim = (flat && this.probe) || CLUB, g = ease(0.16);
    this.at = [this.at[0] + (aim[0] - this.at[0]) * g, this.at[1] + (aim[1] - this.at[1]) * g];

    const near = (this.near = this.look());
    field.form = { raster: form.code, waves: form.study, signal: form.head, island: form.web };
    const first = near.name;
    field.hold = Math.max(first, (live ? gather(t) : 0.72) * near.lang, form.sail);
    field.thin = near.reach;
    field.go = live ? clamp((parts.s - 0.03) / 0.6, 0, 1) : 0;
    this.boxes.slice(0, 6).forEach(([, when], k) => { field.veil[k] = when === "all" ? 1 : when === "name" ? first : 1 - first; });
    // points lie closer together on a small screen. Loose, they crowd where the cloud folds; in a form they can be brighter, and behind the name they are brightest
    const held = Math.max(field.hold, field.thin, form.code, form.study, form.head, form.web), much = clamp(Math.sqrt((this.W * this.H) / 1296000), 0.72, 1) * (1 + 0.35 * held + 0.75 * first);
    field.light = { base: 0.38 * much, gain: 3 * much };
    field.shade = [1 - this.boxes.at(-1)![0][1] / this.H, 1 - first * (1 - Math.min(1, ((this.W * this.H) / 1296000) ** 0.7))]; // the letters stay letters
    field.here = { at: this.at, in: ask.probe };
    field.draw(t, born);
    this.mark(t, born, ease(0.42));
    this.seen += (Number(parts.s >= 0.5) - this.seen) * ease(0.3);
    if (this.seen > 0.01) this.trace(live ? t : 40, ease(0.5));
    if (Math.floor(now / 250) !== this.quarter) { this.quarter = Math.floor(now / 250); this.write(); }
  }

  /** Too slow: a tier down. Fewer points, fewer pixels, and it stays like that. */
  private less() {
    settle(this.pace.tier);
    this.resize();
    this.field.level(this.pace.tier);
    this.fresh = true;
  }

  /* ---- marks on the field */

  private path(points: Point[], alpha: number, dash: number[] = []) {
    const { ctx } = this, xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
    this.marks.push([Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) + 1, Math.max(...ys) + 1]);
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
    ctx.setLineDash(dash);
    ctx.strokeStyle = ink(alpha);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  private cross([x, y]: Point, alpha: number) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) this.path([[x + dx * 2.5, y + dy * 2.5], [x + dx * 7, y + dy * 7]], alpha);
  }

  private lamp([x, y]: Point, v: number, alpha: number) {
    const { ctx } = this, r = 26, g = ctx.createRadialGradient(x, y, 0, x, y, r);
    this.marks.push([x - r, y - r, x + r, y + r]);
    for (const [stop, a] of [[0, 0.85], [0.09, 0.42], [0.3, 0.1], [1, 0]]) g.addColorStop(stop, `rgba(255,251,242,${(a * v * alpha).toFixed(3)})`);
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = `rgba(255,251,242,${(alpha * (0.34 + 0.66 * v)).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  /** A reading: printed at the first spot that is free, or not at all. */
  private note([text, alpha, spots]: Note, taken: Box[]) {
    const { ctx } = this;
    ctx.font = this.face;
    ctx.direction = "ltr";
    ctx.textBaseline = "middle";
    const w = ctx.measureText(text).width, at = spots.find(([x, y]) => this.free(x - w / 2 - 5, y - 9, w + 10, 18, taken));
    if (!at) return;
    ctx.fillStyle = `rgba(${VOID},${(alpha * 0.8).toFixed(3)})`;
    ctx.fillRect(at[0] - w / 2 - 5, at[1] - 9, w + 10, 18);
    ctx.fillStyle = ink(alpha);
    ctx.fillText(text, at[0] - w / 2, at[1]);
  }

  /** Where a light is: on its cape, flat on the map, beside its own signal, or small on the island. */
  private light(k: Light) {
    const { field, near } = this, { at, height } = LIGHTS[k], small = onIsland(at), sign = [this.tall ? -2.4 : -4.9, BESIDE[k]];
    const keep = 1 - near.head - near.web, [x, y] = [0, 1].map((i) => at[i] * keep + sign[i] * near.head + small[i] * near.web);
    return field.project(x, y, (height * LIFT * Math.max(0, keep - near.code - near.study)) / 1852);
  }

  private mark(t: number, born: number, ease: number) {
    const { ctx, field, ask, near, W, H, D, still } = this, notes: Note[] = [];
    ctx.setTransform(D, 0, 0, D, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1;
    this.marks = [];
    const up = { a: clamp((born - 0.2) / 1.6, 0, 1), f: clamp((born - 6) / 1.5, 0, 1) };
    const lights = { a: this.light("a"), f: this.light("f") };
    const between = (a: Point, b: Point) => (f: number): Point => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    const length = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);

    /** A bearing: solid to a light that can be seen from there, dotted to one that cannot. */
    const line = (from: Point, to: Point, alpha: number, seen: boolean) => {
      const a = field.project(...from), b = field.project(...to), L = length(a, b), on = between(a, b);
      if (L < 26) return;
      const r = bearing(from, to), x = (a[0] + b[0]) / 2, low = Math.max(a[1], b[1]) + 34, high = Math.min(a[1], b[1]) - 30;
      this.path([on(9 / L), on(1 - 12 / L)], alpha * (seen ? 0.5 : 0.34), seen ? [] : [1.5, 5]);
      const spots: Point[] = L > 190 ? [0.5, 0.6, 0.4, 0.7, 0.3].map(on) : [[x, low], [x + 40, low], [x, high], [x + 70, high]];
      notes.push([`${pad(Math.round(r.degrees) % 360, 3)}° ${this.num(r.miles)} M`, alpha, spots]);
    };

    if (ask.probe > 0.01) for (const k of BOTH) line(this.at, LIGHTS[k].at, ask.probe, field.reach(this.at, k) > 0.004);
    if (ask.sail > 0.01) { line(CLUB, LIGHTS.a.at, ask.sail, true); line(CLUB, LIGHTS.f.at, ask.sail, false); }
    const here = Math.max(ask.probe, ask.sail);
    if (here > 0.01) this.cross(field.project(...this.at), here);
    if (ask.sail > 0.01 && !this.moved) {
      // a ring that opens round the cross: it can be put somewhere else
      const go = still ? 0.3 : mod(t, 2.6) / 2.6, [x, y] = field.project(...this.at), r = 10 + 22 * go;
      this.marks.push([x - r - 1, y - r - 1, x + r + 1, y + r + 1]);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.strokeStyle = ink(ask.sail * 0.9 * (1 - go));
      ctx.stroke();
    }
    if (ask.code > 0.01 && !still) {
      // the row being read, by its latitude
      const y = 5.9 - mod(t * 0.55, 11.8), out = 7.2 * Math.sqrt(Math.max(0, 1 - ((y - 0.55) / 5.7) ** 2));
      let x = 0.35 + out, p = field.project(x, y);
      while (x > -5 && p[0] > W - 104) p = field.project((x -= 0.1), y);
      notes.push([this.degrees(toLatLon(0, y)[0], 2, "N", "S"), ask.code * soft(0.4, 1.1, out), [[p[0] + 44, p[1]]]]);
    }
    if (ask.study > 0.01) {
      // one wavelength, crest to crest, carried outwards by the wave
      const [x0, y0] = LIGHTS.a.at, go = still ? 0.5 : mod(0.25 + (t * 0.9) / (Math.PI * 2), 1), way = this.tall ? 2.05 : 4.95, on = (d: number) => field.project(x0 + Math.sin(way) * d, y0 + Math.cos(way) * d);
      const alpha = ask.study * Math.sin(go * Math.PI), a = on(1 + go), b = on(2 + go), L = length(a, b), n = [(a[1] - b[1]) / L, (b[0] - a[0]) / L];
      this.path([a, b], alpha * 0.55);
      for (const e of [a, b]) this.path([[e[0] - n[0] * 5, e[1] - n[1] * 5], [e[0] + n[0] * 5, e[1] + n[1] * 5]], alpha * 0.8);
      notes.push(["λ = 1 M", soft(0.05, 0.35, alpha), [18, -18].map((d) => [(a[0] + b[0]) / 2 + n[0] * d, (a[1] + b[1]) / 2 + n[1] * d])]);
    }
    if (ask.web > 0.01) {
      const a = field.project(...onIsland(CLUB)), b = field.project(...onIsland(PALMA)), L = length(a, b), on = between(a, b);
      this.path([on(11 / L), on(1 - 12 / L)], ask.web * 0.5);
      this.cross(a, ask.web * 0.8);
      this.lamp(b, 1, ask.web);
      notes.push([TO_PALMA.replace(".", this.dec), ask.web, [0.5, 0.42, 0.58, 0.34].map(on)]);
    }

    this.lamp(lights.a, still ? 1 : occulting(t), up.a);
    this.lamp(lights.f, still ? 0.5 : Math.min(1, flashing(t) * 1.6), up.f);

    // lines and lamps die out before they reach the words
    ctx.globalCompositeOperation = "destination-out";
    this.masks.forEach((mask, k) => {
      const [x0, y0, x1, y1] = this.boxes[k][0], left = x0 - SOFT, top = y0 - SOFT, u = mask.width / (x1 - x0 + 2 * SOFT), v = mask.height / (y1 - y0 + 2 * SOFT);
      // only where there is something to take away: laid over all of it, this would cost more than all the lines together
      const near = this.marks.map((m): Box => [Math.max(m[0], left), Math.max(m[1], top), Math.min(m[2], x1 + SOFT), Math.min(m[3], y1 + SOFT)]).filter((m) => m[0] < m[2] && m[1] < m[3]);
      if (!near.length || field.veil[k] <= 0) return;
      const [a, b, c, d] = near.reduce((p, q) => [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[2], q[2]), Math.max(p[3], q[3])]);
      ctx.globalAlpha = field.veil[k];
      ctx.drawImage(mask, (a - left) * u, (b - top) * v, (c - a) * u, (d - b) * v, a, b, c - a, d - b);
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    const taken: Box[] = [], known = Math.max(field.hold, near.code, near.study, near.head);
    const veil = (1 - soft(0, 0.3, near.web)) * Math.abs(1 - 2 * near.head) * soft(0.66, 0.8, known); // a cloud has no names in it
    for (const k of BOTH) {
      const label = this.labels[k], w = (this.wide[k] ||= label.offsetWidth), x = lights[k][0] + 13, y = lights[k][1] - 21, ok = this.free(x - 5, y, w, 20);
      this.shown[k] += (Number(ok) - this.shown[k]) * ease;
      label.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`;
      label.style.opacity = (up[k] * this.shown[k] * veil).toFixed(3);
      if (ok) taken.push([x - 5, y, x + w - 5, y + 20]);
    }
    for (const n of notes) this.note(n, taken);
  }

  /** Both lights as this position receives them: late by the distance, flat where the land is in the way. */
  private trace(t: number, ease: number) {
    const [x0, y0, x1, y1] = this.strip, w = x1 - x0, span = Math.max(22, w / 27);
    BOTH.forEach((k, i) => {
      const late = bearing(this.at, LIGHTS[k].at).miles, y = y0 + (y1 - y0) * (i ? 0.82 : 0.3), points: Point[] = []; // one mile a second
      this.got[k] += ((this.field.reach(this.at, k) > 0.004 ? 1 : 0) - this.got[k]) * ease;
      const up = (on: number) => y - on * this.got[k] * 7;
      let was = -1;
      for (let x = 0; x <= w; x += 0.5) {
        const on = PRINTED[k](t - (1 - x / w) * span - late);
        if (on === was) continue;
        if (x) points.push([x0 + x - 0.5, up(was)]);
        points.push([x0 + x, up(on)]);
        was = on;
      }
      points.push([x1, up(was)]);
      this.path(points, this.seen * (0.5 + 0.2 * this.got[k] + 0.3 * this.ask.head));
    });
    this.slot.hidden.style.opacity = (1 - this.got.f).toFixed(2);
  }

  private write() {
    const { slot, ask, field, at } = this, set = (e: HTMLElement, v: string) => { if (e.textContent !== v) e.textContent = v; };
    const [lat, lon] = toLatLon(...at), height = field.height(at), asked = ask.probe > 0.3, level = asked && height !== null;
    set(slot.clock, CLOCK.format(new Date()));
    set(slot.pos, asked || ask.sail > 0.3 ? `${this.degrees(lat, 2, "N", "S")} ${this.degrees(lon, 3, "E", "W")}` : profile.place.coords);
    set(slot.place, level ? `${Math.round(height)} m` : profile.place.name);
    slot.place.classList.toggle("num", level);
    this.page.toggleAttribute("data-asked", asked);
    this.canvas.style.cursor = this.form.head + this.form.web < 0.02 ? "" : "default"; // nothing to receive there
  }

  /* ---- being asked */

  /** The page has moved: the receiver is put down until the pointer moves again. */
  touch() {
    if (Math.abs(this.parts.s - this.was) > 0.02) { this.was = this.parts.s; this.probe = null; }
    this.touched = performance.now();
    this.wake();
  }

  /** Out of sight, while the boat is out: nothing is drawn, and the top of the page says where the page is. */
  rest(on: boolean) {
    if (on === this.resting) return;
    this.resting = on;
    this.probe = null;
    this.fresh = true;
    if (on) {
      this.ask.probe = this.ask.sail = 0;
      this.write();
    } else this.wake();
  }

  private listen() {
    const { canvas, calm, off: { signal } } = this;
    const lift = () => { this.probe = null; this.wake(); };
    const place = (event: MouseEvent, ms: number) => {
      const r = this.root.getBoundingClientRect(), p = this.field.water(event.clientX - r.left, event.clientY - r.top);
      this.probe = p && ((p[0] - 0.35) / 7.4) ** 2 + ((p[1] - 0.55) / 5.4) ** 2 < 1 ? p : null;
      this.moved ||= this.probe !== null;
      this.touched = performance.now();
      clearTimeout(this.idle);
      this.idle = window.setTimeout(lift, ms);
      this.wake();
    };
    // a mouse that moves, a tap, or a finger drawn sideways: up and down it scrolls, and the browser takes it away from here
    let down = 0;
    canvas.addEventListener("pointerdown", (e) => { down = e.clientX; }, { signal });
    canvas.addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") place(e, 9000); else if (Math.abs(e.clientX - down) > 10) place(e, 6000); }, { signal });
    canvas.addEventListener("click", (e) => place(e, 6000), { signal });
    canvas.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") lift(); }, { signal });
    calm.addEventListener("change", () => { this.settle(); this.wake(); }, { signal });
    document.addEventListener("visibilitychange", () => { this.fresh = true; }, { signal }); // a hidden page has not been slow
  }

  stop() {
    this.stopped = true;
    cancelAnimationFrame(this.raf);
    clearInterval(this.tick);
    clearTimeout(this.idle);
    this.sizes.disconnect();
    this.words.disconnect();
    this.off.abort();
    this.field.dispose();
  }
}
