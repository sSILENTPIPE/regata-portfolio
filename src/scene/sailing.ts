/**
 * How the boat sails. The polar, the trim, the inertia, the helm that holds a course by itself and the automatic tacking are
 * the original's. The water adds what it asks of a real boat: too much heel costs speed and turns her into the wind, she
 * slides a little to leeward, she goes on turning for a moment, and she stops at what she hits.
 *
 * Heading 0 = north (−z), clockwise. Forward = (sin h, −cos h). Metres and seconds.
 */
import { clamp, heightAt, smooth } from "./height";

export type Point = [x: number, z: number];
/** Something to run into: a circle on the water. `hit` is told how fast, and which way it is pushed. */
export interface Thing { x: number; z: number; r: number; hit?: (speed: number, x: number, z: number) => void }

export interface Input {
  /** −1 let out, 1 hauled in. Untouched, the sheet is played at just over two thirds. */
  sheet: number;
  /** −1 port, 1 starboard. */
  rudder: number;
  /** A place to steer to, if any. */
  target: Point | null;
}

const RAD = Math.PI / 180;
export const NO_GO = 44 * RAD; // closer to the wind than this, the automatic helm tacks
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const damp = (v: number, to: number, pace: number, dt: number) => to + (v - to) * Math.exp(-pace * dt);

/** Speed as a share of the most she can do, by the angle to the wind. */
export function polar(angle: number) {
  const d = angle / RAD;
  if (d < 32) return 0.06; // in irons: just drifting
  if (d < 45) return 0.06 + ((d - 32) / 13) * 0.6; // pinching → close-hauled
  if (d < 100) return 0.66 + ((d - 45) / 55) * 0.34; // up to beam reach, fastest
  return 1 - ((d - 100) / 80) * 0.32; // broad reach → run
}

export class Sailing {
  x = 0;
  z = 0;
  heading = 0;
  /** Through the water, m/s; and how much of it she slides sideways, to starboard. */
  speed = 0;
  slip = 0;
  /** Angle to the wind: + when it comes over the starboard side. */
  twa = 0;
  heel = 0;
  /** Sheet, 0.44 eased to 1 hauled in; tiller, −1 to 1; how much too far she heels, 0 to 1. */
  trim = 0.72;
  helm = 0;
  over = 0;
  inIrons = false;
  /** Off the chart: she is being brought back. */
  away = false;
  /** Yaw from the swell, and how fast she turns, in radians per second. */
  yaw = 0;
  turn = 0;
  private hold: number | null = null;
  private tack = 0;
  private beat = 0;
  private t = 0;

  place(x: number, z: number, heading: number) {
    Object.assign(this, { x, z, heading, speed: 0, slip: 0, heel: 0, trim: 0.44, helm: 0, over: 0, turn: 0, away: false, tack: 0, beat: 0 });
    this.hold = null;
  }

  /** `calm`, 0 to 1: how much of her small restless movements is left out. */
  step(dt: number, input: Input, wind: { from: number; speed: number }, things: readonly Thing[], calm = 0) {
    this.t += dt;
    const { t } = this, live = 1 - calm;
    const out = Math.hypot(this.x, this.z);
    this.away = this.away ? out > 185 : out > 225;
    const target = this.away ? ([0, 30] as Point) : input.target;

    let { rudder, sheet } = input;
    if (target) {
      rudder = this.steer(target, wind.from, dt);
      sheet = Math.max(sheet, 0.9 - 0.9 * this.over); // it lets the sheet go in a gust, as one should
      this.hold = null;
    } else if (rudder) this.hold = null; // a hand on the helm
    else rudder = this.keep(wind.from, live);

    // the tiller can't snap, the sheet has to be hauled, and she carries on turning for a moment
    this.helm = damp(this.helm, rudder, 9, dt);
    this.trim = damp(this.trim, 0.72 + sheet * 0.28, 4, dt);
    this.yaw = (Math.sin(t * 0.83 + this.x * 0.05) * 0.035 + Math.sin(t * 1.91) * 0.014) * live;
    const side = this.twa >= 0 ? 1 : -1, authority = 0.35 + Math.min(1, this.speed / 3.5) * 0.85; // steering needs water over the blade
    this.turn = damp(this.turn, this.helm * 1.05 * authority + side * this.over * 0.3, 6, dt);
    this.heading = wrap(this.heading + (this.turn + this.yaw) * dt);

    this.twa = wrap(wind.from - this.heading);
    const angle = Math.abs(this.twa);
    this.inIrons = angle < 32 * RAD;
    const most = wind.speed * 1.05 * polar(angle) * this.trim * (1 - 0.38 * this.over);
    this.speed = damp(this.speed, most, most > this.speed ? 0.55 : 0.32, dt); // momentum: slow to stop
    this.speed *= 1 - Math.abs(this.helm) * 0.06 * dt; // turning bleeds speed

    // she heels with the square of the wind. Up to here the sailor's weight holds her; beyond, the sail spills and the bow turns up
    const press = (wind.speed / 6.2) ** 2 * Math.sin(angle) * this.trim * (0.25 + 0.75 * Math.min(1, this.speed / 5));
    this.heel = damp(this.heel, side * Math.min(0.72, press < 1 ? 0.32 * press : 0.32 + 0.33 * (press - 1)), 2.5, dt);
    this.over = smooth(0.4, 0.68, Math.abs(this.heel));

    const fx = Math.sin(this.heading), fz = -Math.cos(this.heading);
    const lee = -side * this.speed * 0.07 * this.trim * Math.max(0.25, Math.cos(angle)); // leeway, most of it close-hauled
    this.slip = damp(this.slip, lee - this.turn * this.speed * 0.14, 3, dt);
    let mx = (fx * this.speed - fz * this.slip) * dt, mz = (fz * this.speed + fx * this.slip) * dt;

    // the beach: the way in is lost, the way along it is not
    const bx = this.x + mx + fx * 1.6, bz = this.z + mz + fz * 1.6;
    if (heightAt(bx, bz) > -0.6) {
      let gx = heightAt(bx - 2, bz) - heightAt(bx + 2, bz), gz = heightAt(bx, bz - 2) - heightAt(bx, bz + 2);
      const l = Math.hypot(gx, gz) || 1, into = Math.min(0, (mx * gx + mz * gz) / l);
      gx /= l;
      gz /= l;
      mx += gx * (0.8 * dt - into);
      mz += gz * (0.8 * dt - into);
      // left alone, she takes the way along the beach that lies nearer, unless the wind comes from there
      const way = Math.sign(fx * -gz + fz * gx) || 1, along = [way, -way].map((s) => Math.atan2(-gz * s * 0.8 + gx * 0.6, -(gx * s * 0.8 + gz * 0.6)));
      this.hold = along.find((course) => Math.abs(wrap(course - wind.from)) > 52 * RAD) ?? along[0];
      this.nudge(gx, gz, 2.4, Math.sign(wrap(this.hold - this.heading)), dt);
    }
    this.x += mx;
    this.z += mz;

    // and everything afloat. She is two circles long
    for (const { x, z, r, hit } of things)
      for (const at of [1.25, -1.1]) {
        const dx = this.x + fx * at - x, dz = this.z + fz * at - z, d = Math.hypot(dx, dz) || 1, deep = r + 0.7 - d;
        if (deep <= 0) continue;
        this.x += (dx / d) * deep;
        this.z += (dz / d) * deep;
        hit?.(this.speed, -dx / d, -dz / d);
        this.nudge(dx / d, dz / d, 5, Math.sign(fx * dz - fz * dx) || 1, dt); // past it, on the side that is nearer
        this.hold = this.heading;
      }
  }

  /** She has touched something, and open water lies towards (gx, gz): she slows down, and her bow falls off to one side. */
  private nudge(gx: number, gz: number, grip: number, way: number, dt: number) {
    const into = Math.max(0, Math.cos(this.heading) * gz - Math.sin(this.heading) * gx);
    this.speed *= Math.exp(-dt * (0.4 + grip * into));
    this.heading = wrap(this.heading + way * (0.25 + into) * dt);
  }

  /** The automatic helm of a steered-to place: straight there, or in tacks when it lies upwind. */
  private steer([x, z]: Point, from: number, dt: number) {
    const dx = x - this.x, dz = z - this.z;
    let course = Math.atan2(dx, -dz);
    const off = wrap(course - from);
    if (Math.abs(off) < NO_GO) {
      this.beat -= dt;
      if (!this.tack) this.tack = Math.sign(wrap(this.heading - from)) || 1, this.beat = 4 + Math.hypot(dx, dz) * 0.05; // go on as she is
      else if (this.beat <= 0) this.tack *= -1, this.beat = 6 + Math.hypot(dx, dz) * 0.04;
      course = from + this.tack * 50 * RAD;
    } else this.tack = 0;
    return clamp(wrap(course - this.heading) * 2.2, -1, 1);
  }

  /** Nobody at the helm: she holds her last course, never closer to the wind than 48°, wandering a little as people do. */
  private keep(from: number, live: number) {
    const { t } = this;
    this.hold ??= this.heading;
    const off = wrap(this.hold - from), least = 48 * RAD;
    if (Math.abs(off) < least) this.hold = wrap(from + (off >= 0 ? least : -least));
    const wander = (Math.sin(t * 0.045) * 0.06 + Math.sin(t * 0.11 + 1.7) * 0.025) * live;
    return clamp(wrap(this.hold + wander - this.heading) * 1.8 - this.yaw * 0.45, -0.55, 0.55);
  }
}
