import { LETTERS, TALL } from "@/data/letters";
import { profile } from "@/data/profile";

/**
 * The name as a drawing. It is part of the page itself, so the first thing on the screen, before any font or script. The
 * stylesheet sets its three words as wide as the screen: in one line, or in two where the screen is upright.
 */
export const Name = () => (
  <h1 className="name" dir="ltr">
    <span className="sr-only">{profile.name}</span>
    {LETTERS.map(({ word, wide, path }) => (
      <svg key={word} viewBox={`0 0 ${wide} ${TALL}`} preserveAspectRatio="none" aria-hidden><path id={word} d={path} /></svg>
    ))}
  </h1>
);

const SPACE = 349; // between two words, as the typeface sets it
const START = LETTERS.map((_, i) => LETTERS.slice(0, i).reduce((x, { wide }) => x + wide + SPACE, 0));

/** The same in small, as a signature. `again` where the drawing is on the page already. */
export const Sign = ({ again }: { again?: boolean }) => (
  <svg className="sign" viewBox={`0 -20 ${START[2] + LETTERS[2].wide} ${TALL + 40}`} role="img" aria-label={profile.name}>
    {LETTERS.map(({ word, path }, i) => (again ? <use key={word} href={`#${word}`} x={START[i]} /> : <path key={word} d={path} transform={`translate(${START[i]})`} />))}
  </svg>
);
