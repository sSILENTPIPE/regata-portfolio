/**
 * Addresses. `npm run build:artifact`, the build that is published, may be served from any folder, so its pages link to each
 * other as relative .html files. Everywhere else the routes are absolute.
 */
const STATIC = process.env.NEXT_PUBLIC_ARTIFACT === "1";

/** The public address, without a final slash. The deploy workflow passes its own; the certificate is Cloudflare's, so always https. */
export const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://isma.page").replace(/^http:/, "https:").replace(/\/$/, "");

export const legalHref = (doc: string, from: "home" | "legal" = "home") =>
  STATIC ? (from === "legal" ? `${doc}.html` : `legal/${doc}.html`) : `/legal/${doc}`;

/** Home as seen from a legal text. */
export const homeHref = () => (STATIC ? "../index.html" : "/");

/** Home as seen from an address that does not exist, at whatever depth: no relative link would do. */
export const HOME = `${new URL(SITE).pathname.replace(/\/$/, "")}/`;
