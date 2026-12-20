/**
 * Single source of truth for facts about Ismael.
 * Only verified facts live here. Copy (prose) lives in src/i18n so it can be
 * translated; this file holds identifiers, links and numbers.
 *
 * RULE: do not add client names, metrics, testimonials or certifications
 * that have not been confirmed by Ismael. Unconfirmed fields are simply left
 * out: the UI never shows "pending" labels, it only renders what exists here.
 */

export type LocaleCode = "es" | "ca" | "en" | "ar" | "fr";

export interface Profile {
  name: string;
  shortName: string;
  base: { city: string; region: string; country: string };
  /** Year Ismael wrote his first code (age 13). Computed from birthYear is avoided on purpose. */
  codingSinceAge: number;
  contact: {
    phoneDisplay: string;
    phoneE164: string;
    email: string;
    whatsapp: string;
    /**
     * Optional form service endpoint (e.g. Formspree) that accepts a JSON POST.
     * Without it, the contact form composes the message in WhatsApp (or email).
     */
    formEndpoint?: string;
  };
  /** Optional portrait, relative to /public (e.g. "portrait.webp"). Without it the hero shows a chart vignette. */
  portrait?: { src: string; width: number; height: number };
  /** Coordinates shown as quiet editorial margin notes. */
  places: { name: string; coords: string }[];
  languages: { code: string; native: string; dir: "ltr" | "rtl" }[];
  sailing: { club: string; clubShort: string; location: string };
}

export const profile: Profile = {
  name: "Ismael Aish Ghali",
  shortName: "Ismael",
  base: { city: "Palma de Mallorca", region: "Illes Balears", country: "España" },
  codingSinceAge: 13,
  contact: {
    phoneDisplay: "+34 692 577 335",
    phoneE164: "+34692577335",
    email: "ismaelaish11@gmail.com",
    whatsapp: "https://wa.me/34692577335",
  },
  languages: [
    { code: "es", native: "Castellano", dir: "ltr" },
    { code: "ca", native: "Català", dir: "ltr" },
    { code: "en", native: "English", dir: "ltr" },
    { code: "ar", native: "العربية", dir: "rtl" },
    { code: "fr", native: "Français", dir: "ltr" },
  ],
  places: [
    { name: "Palma de Mallorca", coords: "39°34′N 002°39′E" },
    { name: "Port de Pollença", coords: "39°54′N 003°04′E" },
  ],
  sailing: {
    club: "Real Club Náutico Puerto de Pollença",
    clubShort: "RCN Puerto de Pollença",
    location: "Port de Pollença, Mallorca",
  },
};

/** Verified client work. Extend only with confirmed projects; copy lives in i18n under `case.<copyKey>`. */
export interface Project {
  /** Stable id used in the URL-less state store (`activeProjectId`). */
  id: string;
  /** Key of this project's copy in the dictionaries (`case.<copyKey>`). */
  copyKey: "rafa";
  client: string;
  url: string;
  urlDisplay: string;
  /** Year the work went live, as stated by Ismael. */
  year: number;
  place: string;
  /** Role keys resolved through i18n: `case.roles.<key>` */
  roles: ("design" | "development" | "publishing")[];
  /**
   * Optional screenshots, relative to /public (e.g. "cases/rafa-desktop.webp").
   * Desktop 16:10, mobile 9:19.5. Without them the frames show a typographic cover.
   */
  shots?: { desktop?: string; mobile?: string };
}
/** @deprecated alias kept for older imports */
export type CaseStudy = Project;

/** Ordered list: the marquee, the project index and the Project info drawer all read from here. */
export const projects: Project[] = [
  {
    id: "restaurante-rafa",
    copyKey: "rafa",
    client: "Restaurante Rafa",
    url: "https://rafarestaurante.com",
    urlDisplay: "rafarestaurante.com",
    year: 2025, // from Ismael's brief: confirm before publishing more detail
    place: "Mallorca",
    roles: ["design", "development", "publishing"],
  },
];
export const caseStudies = projects;

/* ------------------------------------------------------------------------- */
/* World layout: five zones on the cove. Coordinates are in world units (m). */
/* ------------------------------------------------------------------------- */

export type ZoneId = "start" | "marina" | "chart" | "lab" | "signals";

export interface ZoneDef {
  id: ZoneId;
  /** Chart index, used for keyboard shortcuts 1–5 and ordering in editorial mode. */
  index: number;
  position: [number, number]; // x, z on the water plane
  radius: number; // proximity radius that counts as "arrived"
  buoyColor: string;
  /** Maritime signal flag letter used as the zone glyph. */
  flag: string;
}

export const zones: ZoneDef[] = [
  { id: "start", index: 1, position: [0, 0], radius: 14, buoyColor: "#f2b134", flag: "S" },
  { id: "marina", index: 2, position: [-62, -48], radius: 14, buoyColor: "#e4572e", flag: "M" },
  { id: "chart", index: 3, position: [18, -96], radius: 14, buoyColor: "#3a86c8", flag: "C" },
  { id: "lab", index: 4, position: [78, -42], radius: 14, buoyColor: "#2bb673", flag: "L" },
  { id: "signals", index: 5, position: [52, 32], radius: 14, buoyColor: "#f4f1e8", flag: "K" },
];

/** Hidden easter-egg mark, not listed on the chart. */
export const secretMark = { position: [-46, 118] as [number, number], radius: 9 };

/** Workflow steps shown at the Chart Table; labels and lines live in i18n under `workflow.<key>`. */
export const workflow = ["talk", "proposal", "first", "publish"] as const;

/** True compass heading for each chapter: drives the ambient compass in editorial mode. */
export const headings: Record<ZoneId, number> = { start: 0, marina: 90, chart: 180, lab: 270, signals: 315 };

/**
 * Lab-bench toolkit. Web entries are the stack this very site is built with.
 * EDIT THIS LIST to match reality.
 */
export const labBench = {
  web: ["HTML", "CSS", "JavaScript", "TypeScript", "React", "Next.js", "Tailwind", "Three.js"],
};
// Design skills and school subjects are words, so they live in i18n (`lab.design`, `lab.studies`).
