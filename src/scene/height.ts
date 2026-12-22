/**
 * The land of the cove, as a function. The same numbers draw the hills, stop the boat at the beach and calm the waves in
 * the shallows. Metres: x east, z south, y up.
 */
export function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}
function vnoise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
export function fbm(x: number, y: number, oct = 5) {
  let v = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) {
    v += amp * vnoise(x * f, y * f);
    f *= 2.03;
    amp *= 0.5;
  }
  return v;
}
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Side of the square the cove lies in. */
export const SIZE = 560;
/** Middle of the cove: the bay opens to the south (+z). */
export const COVE = { cx: 0, cz: -30, inner: 112, outer: 168 };

/**
 * Terrain height in metres. Water level is y = 0.
 * Horseshoe of hills around the bay; a headland on the east carries the lighthouse.
 */
export function heightAt(x: number, z: number): number {
  const dx = x - COVE.cx, dz = z - COVE.cz;
  // break up the perfect ellipse
  const warp = (fbm(x * 0.012 + 3.1, z * 0.012 - 1.7, 3) - 0.5) * 46;
  const d = Math.hypot(dx * 1.0, dz * 1.12) + warp;
  const ring = smooth(COVE.inner, COVE.outer, d);
  // open the mouth toward the south, with a coast that wanders
  const bend = (fbm(x * 0.021 + 3.3, z * 0.021 + 9.4, 4) - 0.42) * 95;
  const mouth = 1 - smooth(30, 120, z + bend) * (1 - smooth(150, 230, Math.abs(x) + bend));
  // eastern headland reaching into the mouth
  const head = Math.exp(-((x - 150) ** 2) / 900 - ((z - 70) ** 2) / 2600) * 1.1;
  const land = Math.max(ring * mouth, head);
  const hills = 6 + fbm(x * 0.02, z * 0.02) * 34 + Math.max(0, fbm(x * 0.006 + 9, z * 0.006) - 0.45) * 90;
  // seabed: shelves gently from the shore
  const seabed = -9 + ring * 8;
  return land > 0.02 ? seabed * (1 - land) + land * hills - (1 - land) * 2.5 : seabed - 2;
}
