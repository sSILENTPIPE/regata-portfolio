/** The original's four Gerstner waves. The largest runs with the wind. The boat rides on the same ones the sea is drawn from. */
export const WAVES = [
  [1, 0.6, 0.1, 24],
  [-0.4, 1, 0.07, 13],
  [0.7, -0.3, 0.06, 7],
  [-0.8, -0.5, 0.05, 3.6],
].map(([x, z, steep, length]) => {
  const l = Math.hypot(x, z), k = (2 * Math.PI) / length;
  return { x: x / l, z: z / l, k, high: steep / k, pace: Math.sqrt(9.8 * k) * 0.55 }; // slower than life: calmer
});

/** Height of the water at a place, in metres. `calm`: 1 in deep water, 0 where the waves have run out. */
export function swell(x: number, z: number, t: number, calm: number) {
  let px = x, pz = z;
  for (let i = 0; i < 2; i++) {
    // the water above a place has come from a little way off
    let dx = 0, dz = 0;
    for (const w of WAVES) {
      const c = w.high * calm * Math.cos(w.k * (w.x * px + w.z * pz) - w.pace * t);
      dx += w.x * c;
      dz += w.z * c;
    }
    px = x - dx;
    pz = z - dz;
  }
  return WAVES.reduce((h, w) => h + w.high * calm * Math.sin(w.k * (w.x * px + w.z * pz) - w.pace * t), 0);
}

const f = (v: number) => v.toFixed(5);
/** The same on the graphics card: how far a point is moved, and which way the water faces there. */
export const SWELL = /* glsl */ `
vec3 swell(vec2 p, float calm, out vec3 n){
  vec3 o=vec3(0.), t=vec3(1.,0.,0.), b=vec3(0.,0.,1.);
${WAVES.map(({ x, z, k, high, pace }) => `  { vec2 d=vec2(${f(x)},${f(z)}); float a=${f(k)}*dot(d,p)-${f(pace)}*uTime, s=sin(a), c=cos(a), h=${f(high)}*calm, k=${f(k)}*h;
    o+=vec3(d.x*c,s,d.y*c)*h; t+=vec3(-d.x*d.x*s,d.x*c,-d.x*d.y*s)*k; b+=vec3(-d.x*d.y*s,d.y*c,-d.y*d.y*s)*k; }`).join("\n")}
  n=normalize(cross(b,t)); return o;
}
`;
