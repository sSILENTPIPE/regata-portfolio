/**
 * The round: the original's five marks. It begins and ends like a race, across the line at mark 1, and the other four can be
 * taken in any order. The page suggests a countdown, 5 4 3 2 1. That way round it is a course to learn on: a run, a beam
 * reach, and only then a beat; a close reach, and a run home.
 */
import type { Part } from "@/data/profile";
import type { Point } from "./sailing";

/** Every mark opens a part of the page, as it always did. */
export const MARKS: readonly { at: Point; part: Part }[] = [
  { at: [0, 0], part: "sail" }, // start line
  { at: [-62, -48], part: "web" }, // marina
  { at: [18, -96], part: "study" }, // chart table
  { at: [78, -42], part: "head" }, // electronics bench
  { at: [52, 32], part: "reach" }, // signal flags
];
export const ZONE = 14; // metres round a mark that count as reaching it
/** The other end of the start line. */
export const COMMITTEE: Point = [-16, -4];
/** A sixth one, on no chart. */
export const HIDDEN: { at: Point; part: Part; zone: number } = { at: [-46, 118], part: "code", zone: 9 };
/** Behind the line, heading for the middle of it. */
export const START = { at: [-9.5, 19] as Point, heading: 0.09 };

/** Do the ways a→b and c→d cross? */
function cross(a: Point, b: Point, c: Point, d: Point) {
  const side = (p: Point, q: Point, r: Point) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return side(c, d, a) * side(c, d, b) < 0 && side(a, b, c) * side(a, b, d) < 0;
}

const MIDDLE: Point = [(MARKS[0].at[0] + COMMITTEE[0]) / 2, (MARKS[0].at[1] + COMMITTEE[1]) / 2];
const HALF = Math.hypot(COMMITTEE[0] - MIDDLE[0], COMMITTEE[1] - MIDDLE[1]);
const ALONG: Point = [(COMMITTEE[0] - MIDDLE[0]) / HALF, (COMMITTEE[1] - MIDDLE[1]) / HALF];

/** Where to steer to cross the line: through its middle and on, or first to a place in front of it. */
export function through([x, z]: Point): Point {
  const dx = x - MIDDLE[0], dz = z - MIDDLE[1], off = dx * -ALONG[1] + dz * ALONG[0], along = dx * ALONG[0] + dz * ALONG[1], side = Math.sign(off) || 1;
  const clear = Math.abs((along * 9) / (Math.abs(off) + 9)) < 4.5, far = side * (clear ? -9 : 13); // where the straight way meets the line
  return [MIDDLE[0] - ALONG[1] * far, MIDDLE[1] + ALONG[0] * far];
}

export class Round {
  /** Seconds since she crossed the line. */
  time = 0;
  started = false;
  over = false;
  /** The marks behind her. The first is taken with the start. */
  taken = MARKS.map(() => false);
  /** The mark whose water she is in, if any. */
  near: number | "hidden" | null = null;

  /** The mark to go to: the line, then from the last down to the second, then the line again. */
  get next() { return this.started ? Math.max(0, this.taken.lastIndexOf(false)) : 0; }

  /** One step of the boat. Says what it has brought. */
  step(dt: number, from: Point, to: Point): "start" | "mark" | "hidden" | "finish" | null {
    if (this.over) return null;
    if (this.started) this.time += dt;
    const within = (at: Point, r: number) => Math.hypot(to[0] - at[0], to[1] - at[1]) < r, line = cross(from, to, MARKS[0].at, COMMITTEE);
    const i = MARKS.findIndex((m) => within(m.at, ZONE)), near = i >= 0 ? i : within(HIDDEN.at, HIDDEN.zone) ? "hidden" : null;
    const came = near !== null && near !== this.near;
    this.near = near;
    if (!this.started) {
      if (line) this.started = this.taken[0] = true;
      return line ? "start" : null;
    }
    if (line && this.next === 0) {
      this.over = true;
      return "finish";
    }
    if (came && near === "hidden") return "hidden";
    if (typeof near !== "number" || this.taken[near]) return null;
    this.taken[near] = true;
    return "mark";
  }
}
