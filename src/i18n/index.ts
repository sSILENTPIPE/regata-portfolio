"use client";
import es, { type Dict } from "./es";
import ca from "./ca";
import en from "./en";
import ar from "./ar";
import fr from "./fr";
import { useApp } from "@/state/machine";
import type { LocaleCode } from "@/data/profile";

export type { Dict };
export type DeepPartial<T> = { [K in keyof T]?: T[K] extends string ? string : T[K] extends readonly (infer U)[] ? U[] : DeepPartial<T[K]> };

export const locales: { code: LocaleCode; label: string; dir: "ltr" | "rtl"; complete: boolean }[] = [
  { code: "es", label: "ES", dir: "ltr", complete: true },
  { code: "ca", label: "CA", dir: "ltr", complete: true },
  { code: "en", label: "EN", dir: "ltr", complete: true },
  { code: "fr", label: "FR", dir: "ltr", complete: false },
  { code: "ar", label: "عربي", dir: "rtl", complete: false },
];

function deepMerge<T>(base: T, over: DeepPartial<T> | undefined): T {
  if (!over) return base;
  const out: Record<string, unknown> = Array.isArray(base) ? [...(base as unknown[])] as never : { ...(base as object) };
  for (const k of Object.keys(over) as (keyof T)[]) {
    const v = over[k] as unknown;
    const b = base[k] as unknown;
    out[k as string] = v && typeof v === "object" && !Array.isArray(v) ? deepMerge(b, v as never) : v ?? b;
  }
  return out as T;
}

const cache = new Map<LocaleCode, Dict>();
export function getDict(locale: LocaleCode): Dict {
  if (!cache.has(locale)) {
    const d =
      locale === "es" ? es : locale === "ca" ? ca : locale === "en" ? en : locale === "ar" ? deepMerge(en, ar) : deepMerge(en, fr);
    cache.set(locale, d);
  }
  return cache.get(locale)!;
}
export const dirOf = (l: LocaleCode) => (l === "ar" ? "rtl" : "ltr");

export function useT(): Dict {
  return getDict(useApp((s) => s.locale));
}
