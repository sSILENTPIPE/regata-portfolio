"use client";
import es, { type Dict } from "./es";
import ca from "./ca";
import en from "./en";
import ar from "./ar";
import fr from "./fr";
import { useApp } from "@/state/machine";
import type { LocaleCode } from "@/data/profile";

export type { Dict };

export const locales: { code: LocaleCode; label: string; dir: "ltr" | "rtl" }[] = [
  { code: "es", label: "ES", dir: "ltr" },
  { code: "ca", label: "CA", dir: "ltr" },
  { code: "en", label: "EN", dir: "ltr" },
  { code: "fr", label: "FR", dir: "ltr" },
  { code: "ar", label: "عربي", dir: "rtl" },
];

const dicts: Record<LocaleCode, Dict> = { es, ca, en, fr, ar };
export const getDict = (locale: LocaleCode): Dict => dicts[locale] ?? es;
export const dirOf = (l: LocaleCode) => (l === "ar" ? "rtl" : "ltr");

export function useT(): Dict {
  return getDict(useApp((s) => s.locale));
}
