/**
 * What the boat leaves on the water: a wake that glows for a moment, as the sea does here at night, and spreads; and her
 * track, one dot every two metres, which the chart shows.
 */
import { BufferGeometry, DynamicDrawUsage, InterleavedBuffer, InterleavedBufferAttribute, Points, type ShaderMaterial } from "three";
import { PLAIN } from "./quality";
import type { Sailing } from "./sailing";
import { glow, type Uniforms } from "./shaders";

const WAKE = /* glsl */ `
attribute vec4 aFrom;
void main(){
  float age=uTime-aFrom.x; vec2 q=position.xy+aFrom.yz*(1.-exp(-age*.3))/.3; vec3 n, p=vec3(q.x,.05,q.y)+swell(q,smoothstep(0.,5.,deep(q)),n);
  float seed=position.z, far=distance(cameraPosition,p), b=aFrom.w*exp(-age*(.24+.5*seed))*smoothstep(0.,.1,age)*(.62+.38*sin(age*(3.+6.*seed)+seed*40.));
  show(p,step(age,14.)*b*exp(-far*far/40000.)*(1.-.6*uHigh),.2,1.5+1.2*seed*seed,2.6*exp(-far/8.),seed);
}
`;
const TRACK = /* glsl */ `
attribute vec4 aFrom;
void main(){ show(vec3(position.x,.4,position.y),uHigh*(.62+.5*exp(-(uTime-aFrom.x)*.25))*step(0.,aFrom.x),0.,1.7,0.,.5); }
`;

/** Points that are put down one after another; the oldest makes room for the newest. */
class Trail {
  readonly points: Points<BufferGeometry, ShaderMaterial>;
  private readonly data: InterleavedBuffer;
  private at = 0;

  constructor(private readonly many: number, vertex: string, uniforms: Uniforms) {
    this.data = new InterleavedBuffer(new Float32Array(many * 7).fill(-1e4), 7).setUsage(DynamicDrawUsage);
    this.points = new Points(new BufferGeometry().setAttribute("position", new InterleavedBufferAttribute(this.data, 3, 0)).setAttribute("aFrom", new InterleavedBufferAttribute(this.data, 4, 3)), glow(uniforms, vertex));
    this.points.frustumCulled = false;
  }

  put(x: number, z: number, seed: number, time: number, vx = 0, vz = 0, light = 1) {
    this.data.set([x, z, seed, time, vx, vz, light], this.at * 7);
    this.data.addUpdateRange(this.at * 7, 7);
    this.data.needsUpdate = true;
    this.at = (this.at + 1) % this.many;
  }

  clear() {
    this.data.array.fill(-1e4);
    this.data.clearUpdateRanges();
    this.data.needsUpdate = true;
    this.at = 0;
  }
}

export class Wake {
  private readonly foam: Trail;
  private readonly track: Trail;
  readonly points: Points[];
  private readonly dense: number;
  private due = 0;
  private since = 0;

  constructor(uniforms: Uniforms, many: number) {
    this.dense = many / PLAIN.wake;
    this.foam = new Trail(many, WAKE, uniforms);
    this.foam.points.material.uniforms.uMany.value = 1 / this.dense;
    this.track = new Trail(900, TRACK, uniforms);
    this.points = [this.foam.points, this.track.points];
  }

  /** `time` is what the shader goes by; the boat has just come from `from`. */
  step(time: number, dt: number, boat: Sailing, from: [number, number]) {
    const { x, z, heading, speed } = boat, fx = Math.sin(heading), fz = -Math.cos(heading), went = speed * dt;
    this.due += went * 44 * this.dense;
    for (; this.due > 1; this.due--) {
      const f = Math.random(), px = from[0] + (x - from[0]) * f, pz = from[1] + (z - from[1]) * f, side = Math.random() < 0.5 ? -1 : 1, arm = Math.random() < 0.55;
      // two arms that open from the bow, and the water the transom has stirred
      const on = arm ? 1.2 - Math.random() * 2.6 : -2.1 - Math.random() * 0.5, off = side * (arm ? 0.66 * ((2.12 - Math.max(on, -0.2)) / 2.3) ** 0.55 : Math.random() * 0.5), out = side * (arm ? speed * (0.14 + 0.2 * Math.random() ** 2) : 0.3 * Math.random());
      const light = Math.min(1.1, speed / 3.6) * (arm ? 1.3 : 1.7) * (0.3 + Math.random()) * (1 + 0.8 * boat.over);
      this.foam.put(px + fx * on - fz * off, pz + fz * on + fx * off, Math.random(), time - dt * (1 - f), -fz * out, fx * out, light);
    }
    this.since += went;
    if (this.since > 2) {
      this.since = 0;
      this.track.put(x, z, 0.5, time);
    }
  }

  clear() {
    this.foam.clear();
    this.track.clear();
  }
}
