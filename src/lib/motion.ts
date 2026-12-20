/**
 * One editorial easing curve for the whole site: a quick start that settles slowly, like a
 * sail filling. No springs that bounce. Durations stay between 0.45 s and 0.85 s.
 * CSS uses the same curve as `--ease-sail` (globals.css).
 */
export const EASE = [0.22, 1, 0.36, 1] as const;
export const DUR = { quick: 0.45, base: 0.6, slow: 0.85 } as const;
/** Default framer-motion transition. */
export const glide = { duration: DUR.quick, ease: EASE } as const;
