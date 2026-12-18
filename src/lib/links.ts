/**
 * Link helpers. In a normal deploy, routes are absolute (/legal/x).
 * In the static artifact build (NEXT_PUBLIC_ARTIFACT=1) the site is served from an unknown
 * sub-path, so links are relative .html files.
 */
const STATIC = process.env.NEXT_PUBLIC_ARTIFACT === "1";

export const legalHref = (doc: string, from: "root" | "legal" = "root") =>
  STATIC ? (from === "legal" ? `${doc}.html` : `legal/${doc}.html`) : `/legal/${doc}`;

export const homeHref = (from: "root" | "legal" = "legal") => (STATIC ? (from === "legal" ? "../index.html" : "index.html") : "/");
