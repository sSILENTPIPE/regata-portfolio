/**
 * The facts: names, links and numbers. Words live in src/i18n, so that they can be translated.
 *
 * RULE: only what Ismael has confirmed. No client names, figures, quotes or certificates that he has not.
 * What is unconfirmed is left out; the page never says "pending".
 */

/** The eight parts of the page, in the order of the scroll: the name, and seven facts. They are also its addresses: /#sail … /#reach. */
export const PARTS = ["name", "lang", "sail", "code", "study", "head", "web", "reach"] as const;
export type Part = (typeof PARTS)[number];

export type LocaleCode = "es" | "ca" | "en" | "ar" | "fr";

export const profile = {
  name: "Ismael Aish Ghali",
  home: "39°34′N 002°39′E", // Palma
  place: { name: "Port de Pollença", coords: "39°54′N 003°04′E" },
  club: "RCN Puerto de Pollença",
  languages: [
    { code: "es", native: "Castellano", dir: "ltr" },
    { code: "ca", native: "Català", dir: "ltr" },
    { code: "en", native: "English", dir: "ltr" },
    { code: "ar", native: "العربية", dir: "rtl" },
    { code: "fr", native: "Français", dir: "ltr" },
  ] satisfies { code: LocaleCode; native: string; dir: "ltr" | "rtl" }[],
  rafa: { name: "Restaurante Rafa", url: "https://rafarestaurante.com" },
  contact: {
    whatsapp: "https://wa.me/34692577335",
    email: "ismaelaish11@gmail.com",
    phone: { shown: "+34 692 577 335", dialled: "+34692577335" },
    instagram: { shown: "@isma.aish", url: "https://www.instagram.com/isma.aish/" },
  },
} as const;
