/**
 * How much of the picture this device can draw. Guessed once from the graphics card, the screen and the machine; checked
 * against the first second of real pictures; then it stays. After that there is only a brake: two slow seconds take it down
 * one step, and nothing takes it up again. The field and the cove go by the same answer (docs/signal/rendering.md).
 *
 * An address with ?tier=high, medium or low fixes it, to compare them.
 */
export const TIERS = ["least", "low", "medium", "high"] as const; // `least` is never guessed: it is where the brake ends
export type Tier = (typeof TIERS)[number];

/** How fine: the highest pixel ratio, and how many millions of pixels there may be at most. */
const FINE: Record<Tier, [ratio: number, millions: number]> = { least: [1.25, 1], low: [2, 1.4], medium: [2, 4], high: [2, 9] };
/** Slower than this for two seconds, in milliseconds a picture, and it brakes: 24, 28 and 36 a second. */
const SLOW: Record<Tier, number> = { least: Infinity, low: 1000 / 24, medium: 1000 / 28, high: 1000 / 36 };

let known: Tier | null | undefined;
let fixed = false;

/** What the graphics card can do. The context is given back at once: there are only a few. */
function card() {
  const ask = (failIfMajorPerformanceCaveat: boolean) => document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat });
  const quick = ask(true), gl = quick ?? ask(false);
  if (!gl) return null;
  const able = { real: quick !== null, floats: Boolean(gl.getExtension("EXT_color_buffer_float") ?? gl.getExtension("EXT_color_buffer_half_float")), side: gl.getParameter(gl.MAX_TEXTURE_SIZE) as number };
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return able;
}

function guess(): Tier | null {
  const able = card();
  if (!able) return null;
  const asked = new URLSearchParams(location.search).get("tier") as Tier;
  if ((fixed = TIERS.includes(asked))) return asked;
  const { deviceMemory: memory = 8, hardwareConcurrency: cores = 8 } = navigator as Navigator & { deviceMemory?: number };
  const touch = matchMedia("(pointer: coarse)").matches, phone = touch && (Math.min(screen.width, screen.height) < 600 || devicePixelRatio > 2.5);
  if (!able.real || phone || memory <= 2 || (!touch && cores <= 2)) return "low"; // no card at all, a phone, or very little of anything. Tablets of some makers do not tell their cores
  return touch || !able.floats || able.side < 8192 || memory <= 4 || cores <= 4 ? "medium" : "high";
}

/** The tier to go by. Null: this browser cannot draw. */
export const tier = () => (known === undefined ? (known = guess()) : known);
/** What the pictures have shown. Only ever down: the field and the cove each find out for themselves, and the lower one counts. */
export const settle = (tier: Tier) => { if (!known || TIERS.indexOf(tier) < TIERS.indexOf(known)) known = tier; };

/** The pixel ratio for a picture of this size: never more than the screen has, or than the tier can fill. */
export function ratio(tier: Tier, W: number, H: number) {
  const [most, millions] = FINE[tier];
  return Math.min(devicePixelRatio || 1, Math.max(1, Math.min(most, Math.sqrt((millions * 1e6) / (W * H)))));
}

/** Counts how long pictures take, and says when to do with less. */
export class Pace {
  private readonly first: number[] = [];
  private fast = false; // the screen asks for more than a hundred pictures a second
  private checking = !fixed;
  private wait = 6; // the very first are slower: everything goes to the graphics card
  private slow = 0;

  constructor(public tier: Tier) {}

  /**
   * Too soon for the next picture? `share` 1: no more than sixty to a hundred a second, on a faster screen every second or
   * third beat. 2: about thirty, but not before the check is over.
   */
  early(since: number, share: number) {
    if (since < 9.7) this.fast = true;
    return since < (share > 1 && !this.checking ? 26 : 9.7);
  }

  /** The last picture took so many milliseconds. True: from here on there is another tier. */
  next(ms: number, share = 1) {
    if (this.checking) return this.check(ms);
    this.slow = ms > SLOW[this.tier] * share ? this.slow + Math.min(ms, 1000) : Math.max(0, this.slow - ms); // at rest it may take longer: a screen can turn slower, too, to save the battery
    return this.slow > 2000 && !fixed && this.down(1, 0);
  }

  private check(ms: number) {
    const { first } = this;
    if (this.wait > 0) { this.wait -= Math.max(1, ms / 50); return false; }
    first.push(ms);
    if (first.length < 3 || first.reduce((a, b) => a + b) < 800) return false;
    this.checking = false;
    // without the slowest few: something else got in their way
    const most = first.sort((a, b) => a - b).slice(0, Math.ceil(first.length * 0.875)), usual = most.reduce((a, b) => a + b) / most.length;
    // forty or fifty a second, and evenly: that is the screen. A device too slow for its screen makes some in one beat and others in two. Thirty, however evenly: it is slow, or it saves its battery
    const screen = !this.fast && usual < 28 && first[first.length >> 3] > 0.85 * usual;
    return usual > 20 && !screen && this.down(usual > 44 ? 2 : 1, 1);
  }

  private down(steps: number, least: number) {
    const at = TIERS.indexOf(this.tier), to = Math.max(Math.min(at, least), at - steps);
    this.slow = 0;
    this.tier = TIERS[to];
    return to < at;
  }
}
