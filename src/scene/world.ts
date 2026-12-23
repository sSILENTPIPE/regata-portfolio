/**
 * What people have put into the cove, where it always stood: five marks, the committee boat, the marina with its pier and
 * terrace, the chart hut, the electronics lab, the signal mast, the lighthouse on the eastern headland, and a beacon that is
 * on no chart. Drawn in fine lines, dark inside. Only lamps shine.
 */
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  EdgesGeometry,
  Euler,
  ExtrudeGeometry,
  Float32BufferAttribute,
  LineSegments,
  Matrix4,
  Mesh,
  Object3D,
  PlaneGeometry,
  Points,
  Quaternion,
  Shape,
  SphereGeometry,
  Vector3,
} from "three";
import { COVE, heightAt } from "./height";
import { COMMITTEE, HIDDEN, MARKS, ZONE } from "./round";
import type { Point, Thing } from "./sailing";
import { FIRST, glow, hider, LINES_FRAG, type Uniforms } from "./shaders";

type Where = [x: number, y: number, z: number];
/** A thing afloat goes up and down with the water at its place: which of them it is, and where. */
interface Afloat { i: number; at: Point }

/** Walk outward from the middle of the cove, past a mark, until there is land. */
function shore([x, z]: Point): Vector3 {
  const dx = x - COVE.cx, dz = z - COVE.cz, l = Math.hypot(dx, dz) || 1;
  for (let r = 0; r < 140; r++) {
    const px = x + (dx / l) * r, pz = z + (dz / l) * r, y = heightAt(px, pz);
    if (y > 1.2) return new Vector3(px, y, pz);
  }
  return new Vector3(x, 0, z);
}

export const LIGHTHOUSE: Where = (() => {
  let x = 150;
  for (let k = 0; k < 60 && heightAt(x, 70) < 6; k++) x += 1.5;
  return [x, heightAt(x, 70) - 0.5, 70];
})();
export const LAMP = 14.8; // of the lighthouse, above its foot
export const TURN = 10; // seconds for one turn of its beam

/** Collects shapes: their faces, which only hide what is behind, and their edges, which are drawn. */
class Draft {
  private readonly faces: number[] = [];
  private readonly faceAt: number[] = [];
  private readonly lines: number[] = [];
  private readonly lineAt: number[] = [];
  private readonly tones: number[] = [];

  add(shape: BufferGeometry, place: Matrix4, { tone = 0.42, afloat, solid = true }: { tone?: number; afloat?: Afloat; solid?: boolean } = {}) {
    const at = afloat ? [...afloat.at, 1, afloat.i] : [0, 0, 0, 0], flat = shape.index ? shape.toNonIndexed() : shape, edges = new EdgesGeometry(shape, 24);
    const read = (g: BufferGeometry, into: number[], where: number[], each?: () => void) => {
      const p = new Vector3(), a = g.attributes.position;
      for (let i = 0; i < a.count; i++) {
        p.fromBufferAttribute(a as BufferAttribute, i).applyMatrix4(place);
        into.push(p.x, p.y, p.z);
        where.push(...at);
        each?.();
      }
    };
    if (solid) read(flat, this.faces, this.faceAt);
    read(edges, this.lines, this.lineAt, () => this.tones.push(tone));
    new Set([shape, flat, edges]).forEach((g) => g.dispose());
  }

  build(uniforms: Uniforms) {
    const make = (p: number[], at: number[]) => new BufferGeometry().setAttribute("position", new Float32BufferAttribute(p, 3)).setAttribute("aAt", new Float32BufferAttribute(at, 4));
    const inside = new Mesh(make(this.faces, this.faceAt), hider(uniforms, INSIDE)), lines = new LineSegments(make(this.lines, this.lineAt).setAttribute("aTone", new Float32BufferAttribute(this.tones, 1)), glow(uniforms, EDGE, LINES_FRAG));
    inside.material.polygonOffset = true; // the edges lie on the faces: these step back a little
    inside.material.polygonOffsetFactor = inside.material.polygonOffsetUnits = 1;
    inside.material.side = DoubleSide;
    inside.renderOrder = FIRST;
    inside.frustumCulled = lines.frustumCulled = false;
    return { inside, lines };
  }
}

const FLOAT = /* glsl */ `
attribute vec4 aAt;
uniform vec2 uKnock[7];
vec3 afloat(vec3 p){
  if(aAt.z<.5) return p;
  vec3 n, o=swell(aAt.xy,1.,n); vec2 lean=n.xz*1.1+uKnock[int(aAt.w+.5)];
  return vec3(aAt.x,0.,aAt.y)+o+vec3(p.x+lean.x*p.y,p.y*(1.-.4*dot(lean,lean))-dot(lean,p.xz),p.z+lean.y*p.y);
}
`;
const INSIDE = FLOAT + /* glsl */ `void main(){ vec3 p=afloat(position); p.y-=(1.-smoothstep(.6,1.,uHold))*40.; gl_Position=projectionMatrix*(viewMatrix*vec4(p,1.)); }`;
const EDGE = FLOAT + /* glsl */ `
attribute float aTone;
void main(){
  vec3 p=afloat(position); float far=distance(cameraPosition,p), light=beam(p.xz); gl_Position=projectionMatrix*(viewMatrix*vec4(p,1.));
  vB=aTone*(.8+1.2*light)*exp(-far*far*(1.-uHigh)/70000.)*smoothstep(.72,1.,uHold); vW=clamp(light,0.,1.);
}
`;

/** Lamps: a soft glow with a small core, as on the field. aLamp: which one, and its size in metres. */
const LAMPS_VERT = FLOAT + /* glsl */ `
attribute vec2 aLamp;
uniform float uLamps[16], uScale;
uniform vec3 uLantern;
varying float vCore;
void main(){
  vec3 p=aLamp.x==10.?uLantern:afloat(position); float far=distance(cameraPosition,p), size=clamp(aLamp.y*uScale/far,20.,120.);
  gl_Position=projectionMatrix*(viewMatrix*vec4(p,1.)); gl_Position.z-=.0006*gl_Position.w;
  vB=uLamps[int(aLamp.x+.5)]*smoothstep(.72,1.,uHold)*mix(1.,.7,uHigh); vW=1.; vCore=3./size; gl_PointSize=uDpr*size;
  if(vB<.01) gl_Position=vec4(2.,2.,2.,1.);
}
`;
const LAMPS_FRAG = /* glsl */ `
precision mediump float;
varying float vB, vW, vCore;
void main(){
  float r=length(gl_PointCoord-.5)*2.;
  float a=r<.09?mix(.85,.42,r/.09):r<.3?mix(.42,.10,(r-.09)/.21):mix(.10,0.,min(1.,(r-.3)/.7)); a=max(a,1.-smoothstep(vCore*.7,vCore*1.3,r));
  gl_FragColor=vec4(vec3(1.,.985,.95)*a*vB,1.);
}
`;

/** Flags are cloth in points, and stream with the wind. aFlag: how far along and down, half and tone. */
const FLAGS_VERT = FLOAT + /* glsl */ `
attribute vec4 aFlag;
uniform vec2 uWind;
void main(){
  vec3 p=afloat(position); vec2 to=normalize(uWind); float u=aFlag.x, wave=sin(uTime*7.-u*5.)*.16*u+sin(uTime*13.-u*11.+aFlag.y*3.)*.04*u;
  p.xz+=to*u+vec2(-to.y,to.x)*wave; p.y-=aFlag.y+.10*u*u;
  float far=distance(cameraPosition,p); show(p,aFlag.z*(.8+.9*beam(p.xz))*exp(-far*far*(1.-uHigh)/60000.)*smoothstep(.72,1.,uHold),0.,1.2+1.2*exp(-far/18.),1.8*exp(-far/18.),aFlag.w);
}
`;

/**
 * Signs on the water, dotted: the water round each mark, the start line, the way to the next mark, and the sector out of
 * which the wind comes, where no boat can sail. position: kind, and two numbers of its own.
 */
const SIGNS_VERT = /* glsl */ `
uniform vec4 uMarks[5];
uniform vec3 uGoal;
uniform vec2 uEnd, uRose;
uniform float uLine;
void main(){
  float kind=position.x, b; vec2 q, wind=vec2(sin(uRose.x),-cos(uRose.x));
  if(kind<.5){ vec4 m=uMarks[int(position.z+.5)]; q=m.xy+${ZONE.toFixed(1)}*vec2(cos(position.y),sin(position.y)); b=m.w; }
  else if(kind<1.5){ q=mix(uMarks[0].xy,uEnd,position.y); b=uLine; }
  else if(kind<2.5){ vec2 d=uAt-uGoal.xy; float l=length(d), s=2.4*position.y; q=uGoal.xy+d/l*s; b=uGoal.z*step(s,l-6.)*(.35+.65*exp(-s/70.)); }
  else { q=uAt+(wind*cos(position.y)+vec2(-wind.y,wind.x)*sin(position.y))*position.z*(1.+2.2*uHigh); b=uRose.y; }
  vec3 n, p=vec3(q.x,.10,q.y)+swell(q,smoothstep(0.,5.,deep(q)),n); float far=distance(cameraPosition,p);
  show(p,b*exp(-far*far*(1.-uHigh)/60000.)*smoothstep(.72,1.,uHold),0.,1.5+2.2*exp(-far/16.),0.,.5);
}
`;

/** Lamps by number: 0 to 4 the marks, then these. */
export const LAMPS = { lighthouse: 5, terrace: 6, hut: 7, antenna: 8, hidden: 9, boat: 10, committee: 11 } as const;

export function buildWorld(uniforms: Uniforms) {
  const draft = new Draft(), lamps: { at: Where; i: number; size: number; afloat?: Afloat }[] = [], flags: { at: Where; tones: [number, number]; size: [number, number]; afloat?: Afloat }[] = [], things: Thing[] = [];
  /** How far each thing afloat leans from a knock, and how fast. */
  const knocks = Array.from({ length: 7 }, () => ({ x: 0, z: 0, vx: 0, vz: 0 }));
  const knock = (i: number) => (speed: number, x: number, z: number) => Object.assign(knocks[i], { vx: x * (0.2 + speed * 0.22), vz: z * (0.2 + speed * 0.22) });
  const place = (x = 0, y = 0, z = 0, turn = new Euler()) => new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(turn), new Vector3(1, 1, 1));
  const group = (at: Vector3 | Where, towards?: Point) => {
    const o = new Object3D();
    o.position.set(...(Array.isArray(at) ? at : (at.toArray() as Where)));
    if (towards) o.lookAt(towards[0], o.position.y, towards[1]);
    o.updateMatrix();
    return o.matrix;
  };
  const inside = (m: Matrix4, x: number, y: number, z: number) => new Vector3(x, y, z).applyMatrix4(m).toArray() as Where;
  const hull = (beam: number, long: number, high: number) => {
    const s = new Shape().moveTo(-beam / 2, -long / 2).lineTo(beam / 2, -long / 2).lineTo(beam / 2, long * 0.14).quadraticCurveTo(beam / 2, long * 0.36, 0, long / 2).quadraticCurveTo(-beam / 2, long * 0.36, -beam / 2, long * 0.14);
    return new ExtrudeGeometry(s, { depth: high, bevelEnabled: false, curveSegments: 5 }).rotateX(-Math.PI / 2); // bow at −z
  };

  /* five marks */
  MARKS.forEach(({ at }, i) => {
    const afloat = { i, at };
    draft.add(new CylinderGeometry(0.9, 1.1, 2.2, 7), place(0, 0.6), { tone: 0.5, afloat });
    draft.add(new ConeGeometry(0.62, 1.2, 4), place(0, 2.3), { tone: 0.4, afloat });
    lamps.push({ at: [0, 3.15, 0], i, size: 3.4, afloat });
    things.push({ x: at[0], z: at[1], r: 1.05, hit: knock(i) });
  });
  /* the committee boat, at the other end of the line */
  {
    const afloat = { i: 5, at: COMMITTEE }, turned = place(0, 0, 0, new Euler(0, 0.2, 0)), on = (m: Matrix4) => turned.clone().multiply(m);
    draft.add(hull(3, 8.4, 1.2), on(place(0, -0.2)), { afloat });
    draft.add(new BoxGeometry(2.3, 1.4, 3), on(place(0, 1.7, 0.8)), { afloat });
    draft.add(new CylinderGeometry(0.05, 0.05, 5, 4), on(place(0, 3.2, -1.5)), { tone: 0.5, afloat, solid: false });
    flags.push({ at: inside(turned, 0, 5.6, -1.5), tones: [0.8, 0.8], size: [1.4, 0.9], afloat });
    lamps.push({ at: inside(turned, 0, 2.7, 0.8), i: LAMPS.committee, size: 2, afloat });
    for (const z of [-2.6, 0, 2.6]) { const [x, , w] = inside(turned, 0, 0, z); things.push({ x: COMMITTEE[0] + x, z: COMMITTEE[1] + w, r: 1.5, hit: (speed, a, b) => knock(5)(speed * 0.3, a, b) }); }
  }
  /* marina: a pier with moored dinghies, and a terrace with its light on */
  {
    const land = shore(MARKS[1].at), pier = group([land.x, 0, land.z], MARKS[1].at), on = (m: Matrix4) => pier.clone().multiply(m);
    for (let i = 0; i < 6; i++) {
      draft.add(new BoxGeometry(3, 0.25, 3.8), on(place(0, 0.9, i * 4)));
      for (const x of [-1.4, 1.4]) draft.add(new BoxGeometry(0.2, 3, 0.2), on(place(x, -0.3, i * 4)), { tone: 0.3 });
      for (const z of [i * 4 - 1, i * 4 + 1]) { const [x, , w] = inside(pier, 0, 0, z); things.push({ x, z: w, r: 1.5 }); }
      if (i % 2)
        for (const x of [-4, 4]) {
          draft.add(hull(1.4, 4.2, 0.45), on(place(x, 0, i * 4)));
          draft.add(new CylinderGeometry(0.03, 0.03, 6, 3), on(place(x, 3.2, i * 4 - 0.9)), { tone: 0.5, solid: false });
          for (const z of [-1.2, 1.2]) { const [a, , b] = inside(pier, x, 0, i * 4 + z); things.push({ x: a, z: b, r: 0.8 }); }
        }
    }
    const t = shore([land.x - 8, land.z - 2]), terrace = group([t.x, t.y + 0.2, t.z]), over = (m: Matrix4) => terrace.clone().multiply(m);
    draft.add(new BoxGeometry(10, 0.4, 6), over(place()));
    draft.add(new BoxGeometry(10.5, 0.2, 6.5), over(place(0, 3.2)), { tone: 0.55 });
    for (const x of [-4.5, 4.5]) for (const z of [-2.7, 2.7]) draft.add(new BoxGeometry(0.16, 3, 0.16), over(place(x, 1.6, z)), { tone: 0.35 });
    for (const x of [-3, 0, 3]) lamps.push({ at: inside(terrace, x, 2.5, 2.6), i: LAMPS.terrace, size: 3 });
  }
  /* the chart hut, one window lit */
  {
    const land = shore(MARKS[2].at), hut = group(land, MARKS[2].at), on = (m: Matrix4) => hut.clone().multiply(m);
    draft.add(new BoxGeometry(7, 4, 6), on(place(0, 2)));
    draft.add(new ConeGeometry(5.6, 2.6, 4).rotateY(Math.PI / 4), on(place(0, 5.3)), { tone: 0.55 });
    draft.add(new PlaneGeometry(2.4, 1.4), on(place(0, 2.2, 3.06)), { tone: 0.8, solid: false });
    lamps.push({ at: inside(hut, 0, 2.2, 3.2), i: LAMPS.hut, size: 4 });
  }
  /* the electronics lab: antenna and dish */
  {
    const land = shore(MARKS[3].at), lab = group(land, MARKS[3].at), on = (m: Matrix4) => lab.clone().multiply(m);
    draft.add(new BoxGeometry(8, 5, 7), on(place(0, 2.5)));
    draft.add(new BoxGeometry(8.05, 0.5, 7.05), on(place(0, 4.4)), { tone: 0.3 });
    draft.add(new CylinderGeometry(0.08, 0.14, 9, 3), on(place(2.5, 9.5)), { tone: 0.5, solid: false });
    for (const y of [6.6, 8.4, 10.2, 12]) draft.add(new BoxGeometry(1.5 - (y - 6) * 0.14, 0.02, 0.02), on(place(2.5, y)), { tone: 0.5, solid: false });
    draft.add(new SphereGeometry(1.5, 12, 3, 0, Math.PI * 2, 0, Math.PI / 3), on(place(-2, 6, 0, new Euler(1.1, 0, 0))), { tone: 0.5 });
    lamps.push({ at: inside(lab, 2.5, 14.1, 0), i: LAMPS.antenna, size: 3 });
  }
  /* the signal mast: K, and three more */
  {
    const land = shore(MARKS[4].at), mast = group(land);
    draft.add(new CylinderGeometry(0.1, 0.16, 14, 4), mast.clone().multiply(place(0, 7)), { tone: 0.6 });
    draft.add(new BoxGeometry(7, 0.1, 0.1), mast.clone().multiply(place(0, 11.5)), { tone: 0.6 });
    ([[-3.2, 11.2, 1, 0.35], [-3.2, 9.8, 0.35, 1], [3.2, 11.2, 0.35, 0.9], [3.2, 9.8, 0.6, 0.6]] as const).forEach(([x, y, a, b]) => {
      flags.push({ at: inside(mast, x, y, 0), tones: [a, b], size: [1.6, 1.2] });
      draft.add(new BoxGeometry(0.01, 3, 0.01), mast.clone().multiply(place(x, 10)), { tone: 0.3, solid: false });
    });
  }
  /* the lighthouse */
  {
    const [x, y, z] = LIGHTHOUSE;
    draft.add(new CylinderGeometry(1.4, 2.2, 14, 9), place(x, y + 7, z), { tone: 0.6 });
    draft.add(new CylinderGeometry(1.95, 1.95, 0.3, 9), place(x, y + 13.9, z), { tone: 0.6 });
    draft.add(new CylinderGeometry(1.1, 1.1, 1.7, 9, 1, true), place(x, y + LAMP, z), { tone: 0.5, solid: false });
    draft.add(new ConeGeometry(1.5, 1.6, 9), place(x, y + 16.5, z), { tone: 0.5 });
    lamps.push({ at: [x, y + LAMP, z], i: LAMPS.lighthouse, size: 16 });
  }
  /* the beacon that is on no chart */
  {
    const afloat = { i: 6, at: HIDDEN.at };
    draft.add(new CylinderGeometry(0.5, 0.7, 1.6, 8), place(0, 0.4), { tone: 0.3, afloat });
    lamps.push({ at: [0, 1.9, 0], i: LAMPS.hidden, size: 2.4, afloat });
    things.push({ x: HIDDEN.at[0], z: HIDDEN.at[1], r: 0.7, hit: knock(6) });
  }

  lamps.push({ at: [0, 0, 0], i: LAMPS.boat, size: 1.6 }); // hers: it goes where she goes

  /* everything as a few buffers */
  const where = (a?: Afloat) => (a ? [...a.at, 1, a.i] : [0, 0, 0, 0]), flat = (values: number[], size: number) => new Float32BufferAttribute(values, size);
  const shine = new Points(
    new BufferGeometry().setAttribute("position", flat(lamps.flatMap((l) => l.at), 3)).setAttribute("aAt", flat(lamps.flatMap((l) => where(l.afloat)), 4)).setAttribute("aLamp", flat(lamps.flatMap((l) => [l.i, l.size]), 2)),
    glow(uniforms, LAMPS_VERT, LAMPS_FRAG),
  );
  const cloth = flags.flatMap(({ at, tones, size: [w, h], afloat }) =>
    Array.from({ length: 14 * 9 }, (_, k) => { const u = (k % 14) / 13, v = ((k / 14) | 0) / 8; return { at, afloat, flag: [u * w, v * h, tones[u < 0.5 ? 0 : 1] * 0.8, (k * 0.618) % 1] }; }));
  const flying = new Points(
    new BufferGeometry().setAttribute("position", flat(cloth.flatMap((c) => c.at), 3)).setAttribute("aAt", flat(cloth.flatMap((c) => where(c.afloat)), 4)).setAttribute("aFlag", flat(cloth.flatMap((c) => c.flag), 4)),
    glow(uniforms, FLAGS_VERT),
  );
  const dots: number[] = [], sector = (44 * Math.PI) / 180;
  MARKS.forEach((_, i) => { for (let k = 0; k < 72; k++) dots.push(0, (k / 72) * Math.PI * 2, i); });
  for (let k = 1; k < 28; k++) dots.push(1, k / 28, 0);
  for (let k = 6; k < 130; k++) dots.push(2, k, 0);
  for (let k = -20; k <= 20; k++) dots.push(3, (k / 20) * sector, 9);
  for (let r = 4.5; r < 9; r += 0.5) dots.push(3, sector, r, 3, -sector, r);
  for (let r = 9.6; r < 12; r += 0.4) dots.push(3, 0, r);
  const signs = new Points(new BufferGeometry().setAttribute("position", flat(dots, 3)), glow(uniforms, SIGNS_VERT));

  const { inside: solids, lines } = draft.build(uniforms);
  shine.frustumCulled = flying.frustumCulled = signs.frustumCulled = false;
  return { solids, lines, lamps: shine, flags: flying, signs, things, knocks };
}
