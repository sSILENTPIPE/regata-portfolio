"use client";
/**
 * On the page, or out in the cove. The address says which, as it always did: /?mode=world. So the browser's back button
 * leaves the cove, and the way in can be passed on as a link.
 */
import { useSyncExternalStore } from "react";

const afloat = () => new URLSearchParams(location.search).get("mode") === "world";

const listeners = new Set<() => void>();
const tell = () => listeners.forEach((fn) => fn());
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  addEventListener("popstate", fn);
  return () => {
    listeners.delete(fn);
    removeEventListener("popstate", fn);
  };
};

export const useAfloat = () => useSyncExternalStore(subscribe, afloat, () => false);

let behind = false; // the entry before this one in the browser's history is the page

export function enter() {
  if (afloat()) return;
  const url = new URL(location.href);
  url.searchParams.set("mode", "world");
  // the browser's own pushState, not Next's: Next would load the page again on the way back to an entry like this one
  History.prototype.pushState.call(history, null, "", url);
  behind = true;
  tell();
}

export function leave() {
  if (!afloat()) return;
  if (behind) {
    behind = false; // a second press goes no further back
    addEventListener("popstate", () => { behind = true; }, { once: true });
    return history.back();
  }
  const url = new URL(location.href);
  url.searchParams.delete("mode");
  history.replaceState(history.state, "", url);
  tell();
}
