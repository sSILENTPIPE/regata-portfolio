import type { Part } from "@/data/profile";

/** Everything the page says in one language. The approved text is in docs/signal/copy.json. */
export interface Dict {
  /** For search results and shared links. */
  desc: string;
  /** The field, for those who cannot see it. */
  alt: string;
  /** Decimal mark. */
  dec: "," | ".";
  /** Under the name. */
  base: string;
  /** On the trace, when the land hides a light. */
  hidden: string;
  /** What the scale at the edge is called. */
  sheet: string;
  legal: string;
  /** The page for an address that does not exist. */
  lost: string;
  /** {rafa} stands for the link. */
  parts: Record<Part, { key: string; fact?: string; more?: string }>;
}
