/**
 * The cove as the graphics card draws it: points, in the tones of the field and out of the same cloud. What stands still
 * carries its own light. The sea works its own out from the waves, the gusts, the moon and the lighthouse.
 */
import { AddEquation, BufferAttribute, BufferGeometry, CustomBlending, OneFactor, OneMinusDstColorFactor, Points, ShaderMaterial, type IUniform } from "three";
import { CURRENT, DOT, DOT_FRAG } from "@/field/glsl";
import { SIZE } from "./height";
import { SWELL } from "./swell";
import { GUST, PERIOD } from "./wind";

/** Heights are kept in a texture of this many cells, a byte each: from −12 to 4 metres. */
export const DEPTHS = 192;

export type Uniforms = Record<string, IUniform>;

const f = (v: number) => v.toFixed(4);

export const COMMON = /* glsl */ `
uniform float uTime, uDpr, uGrain, uMany, uHold, uHigh;
uniform sampler2D uNoise, uDepth;
uniform vec2 uAt, uBow, uDrift;
uniform vec3 uMoon;
uniform vec4 uBeam, uQuiet[5];
varying float vB, vW;
${DOT}
${CURRENT}
${SWELL}
float deep(vec2 p){ return 12.-16.*texture2D(uDepth,(p/${f(SIZE)}+.5)*${f((DEPTHS - 1) / DEPTHS)}+${f(0.5 / DEPTHS)}).r; }
float gust(vec2 p){ return smoothstep(${f(GUST[0])},${f(GUST[1])},texture2D(uNoise,(p-uDrift)/${f(PERIOD)}).r); }

// 1 inside the boat's outline, and inside her cockpit: no water there
vec2 hers(vec2 q){ vec2 d=q-uAt; return vec2(dot(d,uBow),abs(dot(d,vec2(-uBow.y,uBow.x)))); }
float aboard(vec2 q){ vec2 a=hers(q); return abs(a.x)<2.12&&a.y<.67*pow((2.12-a.x)/2.3,.55)?1.:0.; }
float cockpit(vec2 q){ vec2 a=hers(q); return abs(a.x+.7)<.95&&a.y<.34?1.:0.; }

// the beam of the lighthouse (x, z, where it points, how strong): sharp in front, and what it has passed glows on for a moment
float beam(vec2 p){
  vec2 d=p-uBeam.xy; float a=mod(uBeam.z-atan(d.y,d.x),6.2832);
  return uBeam.w*(exp(-a*4.5)+smoothstep(6.18,6.2832,a))/(1.+dot(d,d)/52000.);
}

// a point at its place, or on its way there out of the cloud: how wide in focus, and how much wider out of it, in pixels of
// the page. It stands for uMany points: so much more light, on so much more room
void show(vec3 p, float b, float warm, float size, float open, float seed){
  vec3 any=vec3(fract(seed*13.71),fract(seed*71.37),fract(seed*37.17))-.5;
  float order=.42*clamp(distance(p.xz,uAt)/260.+(seed-.5)*.22,0.,1.), hold=smoothstep(order,order+.58,uHold), loose=1.-hold;
  if(loose>.001){
    p+=loose*(current(p.xz*.03,uTime+57.).xzy*vec3(16.,7.,16.)+any*vec3(34.,20.,34.)+vec3(0.,6.,0.));
    b*=1.-.55*loose; open+=2.2*loose*fract(seed*19.3);
  }
  gl_Position=projectionMatrix*(viewMatrix*vec4(p,1.));
  // a tenth of the light behind the words
  vec2 s=gl_Position.xy/gl_Position.w*.5+.5;
  for(int i=0;i<5;i++){ vec2 e=max(abs(s-uQuiet[i].xy)-uQuiet[i].zw,0.)*vec2(1.,.62); b*=mix(.10,1.,smoothstep(0.,.10,length(e))); }
  float all=size+open; spot(.53*b*uMany*all*all*uDpr*uDpr,warm,uDpr*1.71*uGrain*size*sqrt(uMany),uDpr*1.5*open);
}
`;

/** Light on void: nothing covers anything, and each takes what is left to white, so that many on one another do not burn out. */
export function glow(uniforms: Uniforms, vertexShader: string, fragmentShader = DOT_FRAG) {
  return new ShaderMaterial({
    vertexShader: COMMON + vertexShader,
    fragmentShader,
    uniforms: { ...uniforms, uMany: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneMinusDstColorFactor,
    blendDst: OneFactor,
  });
}

/**
 * Points from a list of numbers, so many for each attribute. They are kept in an order in which any first part of them is
 * all of the place, evenly: with fewer to draw, the list is only shorter.
 */
export function points(list: number[], attributes: Record<string, number>, material: ShaderMaterial) {
  const stride = Object.values(attributes).reduce((a, b) => a + b), n = list.length / stride, common = (a: number, b: number): number => (b ? common(b, a % b) : a), geometry = new BufferGeometry();
  let step = Math.round(n * 0.618034), from = 0;
  while (common(step, n) > 1) step++;
  for (const [name, size] of Object.entries(attributes)) {
    const data = new Float32Array(n * size);
    for (let k = 0; k < n; k++) for (let c = 0; c < size; c++) data[k * size + c] = list[((k * step) % n) * stride + from + c];
    geometry.setAttribute(name, new BufferAttribute(data, size));
    from += size;
  }
  const all = new Points(geometry, material);
  all.frustumCulled = false; // the shader moves them
  return all;
}

/** So many of them, with the light of `plain`. */
export function thin({ geometry, material }: Points<BufferGeometry, ShaderMaterial>, many: number, plain: number) {
  const n = Math.min(geometry.attributes.position.count, many);
  geometry.setDrawRange(0, n);
  material.uniforms.uMany.value = plain / n;
}

/** Seen only by what it hides. Its mesh goes before everything else: `renderOrder` FIRST. */
export const FIRST = -1;
export const hider = (uniforms: Uniforms, vertexShader: string) =>
  new ShaderMaterial({ vertexShader: COMMON + vertexShader, fragmentShader: "void main(){ gl_FragColor=vec4(0.); }", uniforms, colorWrite: false });

export const LINES_FRAG = /* glsl */ `
precision mediump float;
varying float vB, vW;
void main(){ gl_FragColor=vec4(mix(vec3(.85,.866,.875),vec3(1.,.985,.95),vW)*vB,1.); }
`;
