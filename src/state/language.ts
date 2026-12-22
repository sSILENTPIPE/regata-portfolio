"use client";
/**
 * The language: the one thing this page remembers.
 *
 * components/Boot settles it before the first paint and writes it on <html>; this takes it up from there. The server, and
 * the first render in the browser, are Spanish.
 */
import { useSyncExternalStore } from "react";
import { profile, type LocaleCode } from "@/data/profile";
import { KEPT } from "./kept";

let chosen = (typeof document === "undefined" ? "es" : document.documentElement.lang) as LocaleCode;

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export const useLanguage = () => useSyncExternalStore(subscribe, () => chosen, (): LocaleCode => "es");

/**
 * The words of the chosen language are in: <html> says so, and shows them.
 *
 * It also writes again what Boot wrote. When something has changed the page before React could take it up (an extension,
 * Cloudflare's rewritten mail address), React starts over, <html> included, and all of that is gone.
 */
export function dress(language: LocaleCode) {
  if (language !== chosen) return; // the first render, before the chosen one
  const html = document.documentElement;
  html.lang = language;
  html.dir = profile.languages.find((l) => l.code === language)?.dir ?? "ltr";
  html.classList.add("js");
  html.classList.remove("wait");
}

export function setLanguage(code: LocaleCode) {
  chosen = code;
  try {
    localStorage.setItem(KEPT, JSON.stringify({ locale: code }));
  } catch {
    /* storage is blocked: the choice lasts as long as the page */
  }
  // an address that names a language would win over the choice on the next visit
  const url = new URL(location.href);
  if (url.searchParams.has("lang")) {
    url.searchParams.set("lang", code);
    history.replaceState(history.state, "", url);
  }
  listeners.forEach((fn) => fn());
}
