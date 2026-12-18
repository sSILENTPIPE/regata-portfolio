/**
 * Single source of truth for facts about Ismael.
 * Only verified facts live here. Copy (prose) lives in src/i18n so it can be
 * translated; this file holds identifiers, links and numbers.
 *
 * RULE: do not add client names, metrics, testimonials or certifications
 * that have not been confirmed by Ismael. Use `pending: true` for anything
 * that still needs confirmation; the UI renders those as visible placeholders.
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
  };
  languages: { code: string; native: string; dir: "ltr" | "rtl" }[];
  sailing: { club: string; clubShort: string; location: string };
}

export const profile: Profile = {
  name: "Ismael Aish Ghali",
  shortName: "Ismael",
  base: { city: "Palma de Mallorca", region: "Illes Balears", country: "España" },
  codingSinceAge: 13,
  contact: {
    phoneDisplay: "+34 693 577 335",
    phoneE164: "+34693577335",
    email: "ismaelaish11@gmail.com",
    whatsapp: "https://wa.me/34693577335",
  },
  languages: [
    { code: "es", native: "Castellano", dir: "ltr" },
    { code: "ca", native: "Català", dir: "ltr" },
    { code: "en", native: "English", dir: "ltr" },
    { code: "ar", native: "العربية", dir: "rtl" },
    { code: "fr", native: "Français", dir: "ltr" },
  ],
  sailing: {
    club: "Real Club Náutico Puerto de Pollença",
    clubShort: "RCN Puerto de Pollença",
    location: "Port de Pollença, Mallorca",
  },
};

/** Verified client work. Extend only with confirmed projects. */
export interface CaseStudy {
  id: string;
  client: string;
  url: string;
  urlDisplay: string;
  /** Role keys resolved through i18n: `case.roles.<key>` */
  roles: ("design" | "development" | "publishing")[];
  /** Fields still to be confirmed with the client are flagged so the UI shows them as placeholders. */
  pending: { year: boolean; results: boolean; testimonial: boolean };
}

export const caseStudies: CaseStudy[] = [
  {
    id: "rafa",
    client: "Restaurante Rafa",
    url: "https://rafarestaurante.com",
    urlDisplay: "rafarestaurante.com",
    roles: ["design", "development", "publishing"],
    pending: { year: true, results: true, testimonial: true },
  },
];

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

/** Workflow steps shown at the Chart Table. Labels are fixed by the brief (Spanish). */
export const workflow = [
  { key: "talk", label: "Hablamos" },
  { key: "proposal", label: "Propuesta" },
  { key: "first", label: "Primera versión" },
  { key: "publish", label: "Publicación" },
] as const;

/**
 * Lab-bench toolkit. Web entries are the stack this very site is built with.
 * Electronics projects are intentionally empty until Ismael confirms real ones;
 * the UI renders a "pending" slot instead of invented projects.
 * EDIT THIS LIST to match reality before launch.
 */
export const labBench = {
  web: ["HTML", "CSS", "JavaScript", "TypeScript", "React", "Next.js", "Tailwind", "Three.js"],
  design: ["UI", "Tipografía", "Identidad visual"],
  studies: ["Física", "Matemáticas"],
  electronicsProjects: [] as { title: string; note: string }[],
};
