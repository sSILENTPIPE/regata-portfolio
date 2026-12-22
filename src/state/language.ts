"use client";
/**
 * The language: the one thing this page remembers.
 *
 * components/Boot settles it before the first paint and writes it on <html>; this reads it from there. The server, and the
 * first render in the browser, are Spanish.
 */
import { useSyncExternalStore } from "react";
import { profile, type LocaleCode } from "@/data/profile";
import { KEPT } from "./kept";

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
const current = () => document.documentElement.lang as LocaleCode;

export const useLanguage = () => useSyncExternalStore(subscribe, current, (): LocaleCode => "es");

export function setLanguage(code: LocaleCode) {
  const html = document.documentElement;
  html.lang = code;
  html.dir = profile.languages.find((l) => l.code === code)?.dir ?? "ltr";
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
