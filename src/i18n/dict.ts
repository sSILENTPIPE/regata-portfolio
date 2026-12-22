import type { Part } from "@/data/profile";
import type { View } from "@/scene/Engine";

/** Everything the site says in one language. The approved facts are in docs/signal/copy.json too; the words added since, and the cove's, are only here. */
export interface Dict {
  /** For search results and shared links. */
  desc: string;
  /** The field, for those who cannot see it. */
  alt: string;
  /** Decimal mark. */
  dec: "," | ".";
  /** Under the name. */
  base: string;
  /** Beside the arrow at the foot of the first screen. */
  cue: string;
  /** What the bay answers, to a mouse and to a finger. */
  ask: Record<"mouse" | "touch", string>;
  /** On the trace, when the land hides a light. */
  hidden: string;
  /** What the scale at the edge is called. */
  sheet: string;
  legal: string;
  /** The page for an address that does not exist. */
  lost: string;
  /** {rafa} stands for the link. */
  parts: Record<Part, { key: string; fact?: string; more?: string }>;
  /** The cove, where the boat can be sailed. Most of it is what the original said. */
  cove: {
    /** The way in, and the way out. */
    enter: string;
    leave: string;
    /** The picture, for those who cannot see it. */
    alt: string;
    name: string;
    aim: string;
    start: string;
    rest: string;
    resume: string;
    again: string;
    finish: string;
    best: string;
    /** "Mark 5"; "Line". */
    mark: string;
    line: string;
    /** To the line, with the other four behind. */
    home: string;
    /** The five marks, from the first. */
    marks: readonly [string, string, string, string, string];
    /** The one that is on no chart. */
    hidden: string;
    irons: string;
    heel: string;
    /** What the keys do, and what a finger does. */
    keys: Record<"helm" | "haul" | "ease" | "pilot", string>;
    /** The same four, one word each, on the buttons for two thumbs. */
    hold: Record<"port" | "starboard" | "haul" | "ease", string>;
    mouse: string;
    touch: string;
    view: string;
    views: Record<View, string>;
    sound: string;
    wind: string;
    boat: string;
  };
}
