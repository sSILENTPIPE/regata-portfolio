/**
 * A place inside the letters of the name for every point, where the page shows them now: the bay comes out of them, and as the
 * page moves on they turn to points themselves. Read off the drawing that is on the screen, whatever its size.
 */

/** The order of some things by a number between 0 and 1. Roughly, in one pass. */
function by(key: Float32Array, list: Uint32Array) {
  const L = 1024, count = new Uint32Array(L + 1), out = new Uint32Array(list.length), level = (i: number) => Math.max(0, Math.min(L - 1, (key[i] * L) | 0));
  for (const i of list) count[level(i) + 1]++;
  for (let l = 0; l < L; l++) count[l + 1] += count[l];
  for (const i of list) out[count[level(i)]++] = i;
  return out;
}

/** Column by column, each from the top down. */
function columns(x: Float32Array, y: Float32Array) {
  const all = by(x, Uint32Array.from(x, (_, i) => i)), COLUMNS = 64;
  for (let c = 0; c < COLUMNS; c++) {
    const column = all.subarray((c * all.length) / COLUMNS, ((c + 1) * all.length) / COLUMNS);
    column.set(by(y, column));
  }
  return all;
}

/**
 * `x`, `y`: where every point will be on the screen, 0 to 1 from the upper left corner; what lies together there comes from
 * the same letter. Writes into `out`, as the graphics card counts: −1 to 1, upwards.
 */
export function fill(name: HTMLElement, W: number, H: number, x: Float32Array, y: Float32Array, out: Float32Array) {
  const scale = Math.min(1, 900 / W), w = Math.ceil(W * scale), h = Math.ceil(H * scale);
  const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h }), ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  for (const svg of name.querySelectorAll("svg")) {
    const at = svg.getBoundingClientRect(), box = svg.viewBox.baseVal;
    ctx.setTransform((at.width / box.width) * scale, 0, 0, (at.height / box.height) * scale, at.left * scale, at.top * scale);
    ctx.fill(new Path2D(svg.firstElementChild!.getAttribute("d")!));
  }
  const px = new Uint32Array(ctx.getImageData(0, 0, w, h).data.buffer), ink: number[] = [];
  for (let i = 0; i < px.length; i++) if (px[i] >>> 24 > 127) ink.push(i);
  if (!ink.length) return false;

  const n = x.length, u = new Float32Array(n), v = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    const i = ink[Math.floor(((k + Math.random()) / n) * ink.length)];
    u[k] = ((i % w) + Math.random()) / w;
    v[k] = (Math.floor(i / w) + Math.random()) / h;
  }
  const from = columns(u, v), to = columns(x, y);
  for (let k = 0; k < n; k++) {
    out[to[k] * 2] = u[from[k]] * 2 - 1;
    out[to[k] * 2 + 1] = 1 - v[from[k]] * 2;
  }
  return true;
}
