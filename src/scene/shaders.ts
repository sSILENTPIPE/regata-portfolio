import * as THREE from "three";

/* Shared GLSL helpers */
const NOISE = /* glsl */ `
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),u.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),u.x), u.y); }
float fbm2(vec2 p){ float v=0., a=.5; for(int i=0;i<4;i++){ v+=a*vn(p); p*=2.07; a*=.5; } return v; }
`;

const FOG = /* glsl */ `
uniform vec3 uFogColor; uniform float uFogDensity;
vec3 applyFog(vec3 col, vec3 world){
  float d = length(cameraPosition - world);
  float f = 1.0 - exp(-uFogDensity*uFogDensity*d*d);
  return mix(col, uFogColor, clamp(f,0.,1.));
}`;

export interface WaterUniforms {
  [k: string]: THREE.IUniform;
  uTime: { value: number };
  uWaves: { value: number };
  uHeight: { value: THREE.Texture };
  uSize: { value: number };
  uBoat: { value: THREE.Vector3 }; // x, z, heading(rad)
  uBoatSpeed: { value: number };
  uSun: { value: THREE.Vector3 };
  uNight: { value: number };
  uFogColor: { value: THREE.Color };
  uFogDensity: { value: number };
  uDeep: { value: THREE.Color };
  uMid: { value: THREE.Color };
  uShallow: { value: THREE.Color };
  uSky: { value: THREE.Color };
}

export function createWaterMaterial(heightTex: THREE.Texture, size: number) {
  const uniforms: WaterUniforms = {
    uTime: { value: 0 },
    uWaves: { value: 3 },
    uHeight: { value: heightTex },
    uSize: { value: size },
    uBoat: { value: new THREE.Vector3() },
    uBoatSpeed: { value: 0 },
    uSun: { value: new THREE.Vector3(0.35, 0.28, -0.9).normalize() },
    uNight: { value: 0 },
    uFogColor: { value: new THREE.Color("#cfe0e6") },
    uFogDensity: { value: 0.0042 },
    uDeep: { value: new THREE.Color("#0b4f6c") },
    uMid: { value: new THREE.Color("#1f8aa6") },
    uShallow: { value: new THREE.Color("#5fd3c8") },
    uSky: { value: new THREE.Color("#bfe3f0") },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      uniform float uTime; uniform int uWaves; uniform sampler2D uHeight; uniform float uSize;
      varying vec3 vWorld; varying vec3 vN; varying float vDepth;
      vec3 gerstner(vec2 dir, float steep, float wl, vec2 p, inout vec3 t, inout vec3 b){
        float k = 6.28318/wl; float c = sqrt(9.8/k); vec2 d = normalize(dir);
        float f = k*(dot(d,p) - c*uTime*0.55); float a = steep/k;
        float s = sin(f), co = cos(f);
        t += vec3(-d.x*d.x*steep*s, d.x*steep*co, -d.x*d.y*steep*s);
        b += vec3(-d.x*d.y*steep*s, d.y*steep*co, -d.y*d.y*steep*s);
        return vec3(d.x*a*co, a*s, d.y*a*co);
      }
      void main(){
        vec4 wp = modelMatrix*vec4(position,1.0);
        vec2 uv = wp.xz/uSize + 0.5;
        float h = texture2D(uHeight, uv).r*16.0 - 12.0;
        vDepth = -h;
        float calm = smoothstep(0.0, 5.0, vDepth); // waves die out in the shallows
        vec3 t = vec3(1,0,0), b = vec3(0,0,1), off = vec3(0);
        off += gerstner(vec2(1.0,0.6), 0.10*calm, 24.0, wp.xz, t, b);
        if(uWaves>1) off += gerstner(vec2(-0.4,1.0), 0.07*calm, 13.0, wp.xz, t, b);
        if(uWaves>2) off += gerstner(vec2(0.7,-0.3), 0.06*calm, 7.0, wp.xz, t, b);
        if(uWaves>3) off += gerstner(vec2(-0.8,-0.5), 0.05*calm, 3.6, wp.xz, t, b);
        wp.xyz += off;
        vN = normalize(cross(b, t));
        vWorld = wp.xyz;
        gl_Position = projectionMatrix*viewMatrix*wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uBoat; uniform float uBoatSpeed; uniform vec3 uSun; uniform float uNight;
      uniform vec3 uDeep; uniform vec3 uMid; uniform vec3 uShallow; uniform vec3 uSky;
      varying vec3 vWorld; varying vec3 vN; varying float vDepth;
      ${NOISE}
      ${FOG}
      void main(){
        vec3 V = normalize(cameraPosition - vWorld);
        // micro-normal ripples
        vec2 q = vWorld.xz*0.6;
        float r1 = fbm2(q + vec2(uTime*0.30, uTime*0.12));
        float r2 = fbm2(q*1.9 - vec2(uTime*0.22, -uTime*0.17));
        vec3 N = normalize(vN + vec3(r1-0.5, 0.0, r2-0.5)*0.22);

        float depthT = smoothstep(0.3, 9.0, vDepth);
        vec3 col = mix(uShallow, uMid, smoothstep(0.3, 3.5, vDepth));
        col = mix(col, uDeep, depthT);

        float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);
        col = mix(col, uSky, fres*0.65);

        vec3 H = normalize(uSun + V);
        float spec = pow(max(dot(N, H), 0.0), 420.0) * mix(1.6, 0.9, uNight);
        col += spec * mix(vec3(1.0,0.95,0.85), vec3(0.75,0.85,1.0), uNight);

        // shoreline foam
        float n = vn(vWorld.xz*0.9 + uTime*0.4);
        float shore = smoothstep(0.9, 0.0, vDepth + (n-0.5)*0.7) * (0.6 + 0.4*sin(uTime*1.3 + vWorld.x*0.2));
        col = mix(col, vec3(0.97), clamp(shore,0.,1.)*0.85);

        // wake: V-shape behind the boat, in boat-local space
        vec2 rel = vWorld.xz - uBoat.xy;
        float c = cos(uBoat.z), s = sin(uBoat.z);
        // forward = (sin h, -cos h) in xz
        float along = -(rel.x*s - rel.y*c);   // >0 behind the boat
        float side = rel.x*c + rel.y*s;
        float spd = clamp(uBoatSpeed/7.0, 0.0, 1.0);
        // Kelvin-ish V from the transom quarters (transom ≈ 2.1 m aft of centre)
        float aft = max(along - 2.0, 0.0);
        float vline = abs(abs(side) - (0.5 + aft*0.3));
        float wake = smoothstep(0.4 + aft*0.02, 0.0, vline) * smoothstep(1.6, 2.8, along) * smoothstep(26.0, 4.0, along);
        float trail = smoothstep(0.6, 0.0, abs(side)) * smoothstep(1.4, 2.6, along) * smoothstep(14.0, 2.5, along);
        // bow wave: a crest wrapping the stem and two ribbons peeling off along the topsides
        // ILCA 7 at 1:1 — half-beam 0.69 m, waterline from 1.7 m forward of centre to the transom
        float hb = 0.69*clamp(1.0 - pow(max(-along - 0.25, 0.0)/1.85, 1.7), 0.0, 1.0);
        float bowD = length(vec2(side*1.5, along + 1.95));
        float bow = smoothstep(0.6, 0.08, bowD);
        float ribbon = smoothstep(0.24, 0.0, abs(abs(side) - hb - 0.08)) * smoothstep(2.15, 1.85, abs(along)) * mix(0.35, 1.0, smoothstep(1.5, -1.9, along));
        float foam = (wake*0.5 + trail*0.8 + (bow*1.1 + ribbon*0.9)*smoothstep(0.08, 0.5, spd)) * spd * smoothstep(0.35, 0.75, vn(vWorld.xz*2.3 - uTime*1.5));
        vec3 foamCol = mix(vec3(0.96), vec3(0.25,0.95,1.0)*1.6, uNight); // bioluminescence at night
        col = mix(col, foamCol, clamp(foam,0.,1.)*0.8);

        col = applyFog(col, vWorld);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return mat;
}

export function createSkyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSun: { value: new THREE.Vector3(0.35, 0.28, -0.9).normalize() },
      uTop: { value: new THREE.Color("#5aa7d6") },
      uHorizon: { value: new THREE.Color("#f3e9d6") },
      uNight: { value: 0 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main(){ vDir = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uSun; uniform vec3 uTop; uniform vec3 uHorizon; uniform float uNight; uniform float uTime;
      varying vec3 vDir;
      ${NOISE}
      void main(){
        vec3 d = normalize(vDir);
        float t = clamp(d.y*1.6, 0.0, 1.0);
        vec3 day = mix(uHorizon, uTop, pow(t, 0.7));
        float sd = max(dot(d, uSun), 0.0);
        day += vec3(1.0,0.85,0.6)*pow(sd, 12.0)*0.35 + vec3(1.0,0.95,0.85)*pow(sd, 900.0)*6.0;
        vec3 night = mix(vec3(0.05,0.08,0.16), vec3(0.01,0.02,0.06), t);
        float star = step(0.9975, h21(floor(d.xz/(d.y+0.4)*260.0))) * smoothstep(0.05, 0.3, d.y);
        night += star * (0.6 + 0.4*sin(uTime*3.0 + d.x*80.0));
        night += vec3(0.8,0.85,1.0)*pow(sd, 1200.0)*3.0; // moon
        gl_FragColor = vec4(mix(day, night, uNight), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/**
 * Wind streaks: one shader-animated LineSegments, positions wrap in a box around the camera
 * target so the effect is infinite at constant cost. Count is changed via drawRange.
 */
export function createWindStreaks(max: number) {
  const seeds = new Float32Array(max * 2 * 4);
  for (let i = 0; i < max; i++) {
    const sx = Math.random(), sz = Math.random(), sy = Math.random(), ph = Math.random();
    for (let e = 0; e < 2; e++) seeds.set([sx, sy, sz, ph + e * 10], (i * 2 + e) * 4);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(max * 2 * 3), 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); // positions are computed on the GPU
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uCenter: { value: new THREE.Vector3() },
      uWind: { value: new THREE.Vector2(0, 1) }, // direction the wind blows TOWARD
      uStrength: { value: 1 },
      uNight: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute vec4 aSeed; uniform float uTime; uniform vec3 uCenter; uniform vec2 uWind; uniform float uStrength;
      varying float vA;
      void main(){
        float box = 140.0;
        vec2 base = (aSeed.xz - 0.5)*box;
        float spd = 9.0*uStrength;
        vec2 p = base + uWind*uTime*spd;
        p = mod(p - uCenter.xz + box*0.5, box) - box*0.5 + uCenter.xz;
        float isEnd = step(5.0, aSeed.w);
        float len = 3.0 + fract(aSeed.w)*5.0;
        p -= uWind*len*isEnd;
        vec2 rel = (p - uCenter.xz)/(box*0.5);
        float edge = 1.0 - smoothstep(0.6, 1.0, max(abs(rel.x), abs(rel.y)));
        float pulse = 0.5 + 0.5*sin(uTime*1.7 + fract(aSeed.w)*40.0);
        vA = edge*pulse*(1.0 - isEnd*0.9)*0.55*clamp(uStrength,0.2,1.2);
        vec3 pos = vec3(p.x, 1.0 + aSeed.y*7.0 + sin(uTime + aSeed.x*30.0)*0.3, p.y);
        gl_Position = projectionMatrix*viewMatrix*vec4(pos,1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uNight; varying float vA;
      void main(){ gl_FragColor = vec4(mix(vec3(1.0), vec3(0.6,0.8,1.0), uNight), vA); }`,
  });
  const lines = new THREE.LineSegments(geo, mat);
  lines.frustumCulled = false;
  lines.name = "wind";
  return lines;
}

/**
 * Cloth flutter for sails and flags, injected into a lit standard material.
 * mode 0 = sail (belly + luffing), mode 1 = flag (travelling wave).
 */
export function createClothMaterial(color: string, mode: 0 | 1, extra: THREE.MeshStandardMaterialParameters = {}) {
  const uniforms = { uTime: { value: 0 }, uLuff: { value: 0 }, uBelly: { value: 1 }, uGust: { value: 1 } };
  const mat = new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.8, ...extra });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
         uniform float uTime; uniform float uLuff; uniform float uBelly; uniform float uGust;`
      )
      .replace(
        "#include <begin_vertex>",
        mode === 0
          ? `vec3 transformed = vec3(position);
             float u = uv.x, v = uv.y;
             float belly = sin(3.14159*u)*(1.0 - v*0.75)*0.55*uBelly*(1.0 - uLuff*0.8);
             float flap = sin(uTime*17.0 + u*9.0 + v*5.0)*0.22*u*uLuff;
             transformed.x -= belly + flap; // sail lies in the YZ plane`
          : `vec3 transformed = vec3(position);
             float u = uv.x;
             transformed.z += sin(uTime*7.0*uGust - u*7.0)*0.35*u + sin(uTime*13.0 - u*15.0 + uv.y*3.0)*0.06*u;`
      );
  };
  mat.userData.uniforms = uniforms;
  return mat;
}
