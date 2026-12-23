"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { PARTS, profile } from "@/data/profile";
import type { Readings } from "@/field";
import { LIGHTS } from "@/field/chart";
import { loadMaps } from "@/field/map";
import { Parts } from "@/field/parts";
import { dictionaries } from "@/i18n";
import { tier } from "@/lib/tier";
import { enter, leave, useAfloat } from "@/state/afloat";
import { dress, useLanguage } from "@/state/language";
import { Cove, load, type Stage } from "./Cove";
import { Name, Sign } from "./Name";
import { Words } from "./Words";

const FACTS = PARTS.slice(1);

/**
 * The page: one screen that stays. First the name across it, over the bay; then seven short facts that pass through it. The
 * design is in docs/signal/README.md.
 *
 * The words are plain markup, held in place by globals.css and let in and out by the scroll (field/parts.ts). Behind them
 * the field, loaded after the first paint. `plain` is the same page over a still picture: no WebGL, or the maps cannot be read.
 *
 * The link at the top goes out to the cove (Cove.tsx), and back. The field rests meanwhile.
 */
export function Signal() {
  const language = useLanguage();
  const t = dictionaries[language];
  const page = useRef<HTMLElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const way = useRef<HTMLAnchorElement>(null);
  const live = useRef<{ parts?: Parts; readings?: Readings; dec: string; visit: number; away: boolean; back?: () => void }>({ dec: t.dec, visit: 0, away: false });
  const [state, setState] = useState<"dark" | "live" | "plain">("dark");
  const afloat = useAfloat();
  const [cove, setCove] = useState<{ visit: number; stage: Stage | null }>({ visit: 0, stage: null });
  const [out, setOut] = useState<"possible" | "failed" | "never">("possible"); // the way out to the cove

  useLayoutEffect(() => dress(language), [language]);

  useEffect(() => {
    const root = field.current!, now = live.current, off = new AbortController(), { signal } = off;
    const parts = (now.parts = new Parts(page.current!, () => now.readings?.touch()));
    document.documentElement.classList.add("glide"); // an address like /#web is already in place

    (async () => {
      if (!tier()) {
        setOut("never");
        throw new Error("no webgl");
      }
      const [{ light }, maps] = await Promise.all([import("@/field"), loadMaps(), document.fonts.ready]);
      while (now.away) await new Promise<void>((back) => { now.back = back; }); // one picture at a time
      if (signal.aborted) return;
      const readings = await light(root, page.current!, maps, parts, now.dec, tier()!);
      if (signal.aborted) return readings.stop();
      now.readings = readings;
      setState("live");
      root.addEventListener("webglcontextlost", () => setState("plain"), { signal, capture: true });
      root.addEventListener("webglcontextrestored", () => setState("live"), { signal, capture: true });
    })().catch((reason: Error) => {
      if (signal.aborted) return;
      console.info(`[field] ${reason.message}`);
      setState("plain");
    });

    return () => {
      off.abort();
      parts.stop();
      now.readings?.stop();
      now.readings = undefined;
    };
  }, []);

  useEffect(() => {
    const now = live.current;
    now.dec = t.dec;
    now.parts?.measure();
    now.readings?.speak(t.dec);
    document.querySelector('meta[name="description"]')?.setAttribute("content", t.desc);
  }, [t, state]); // the still has a line less to say

  useEffect(() => {
    document.documentElement.classList.toggle("afloat", afloat);
    if (afloat) setCove({ visit: ++live.current.visit, stage: "in" });
    else setCove(({ visit, stage }) => ({ visit, stage: stage && "out" }));
  }, [afloat]);

  useEffect(() => {
    const now = live.current, { stage } = cove;
    now.away = stage === "in" || stage === "open";
    if (!now.away) now.back?.();
    if (stage === "out") way.current?.focus({ preventScroll: true });
  }, [cove]);

  useEffect(() => {
    const open = cove.stage === "open", id = setTimeout(() => live.current.readings?.rest(open), open ? 800 : 0); // once it has faded, or once it is there: it may be the later of the two
    return () => clearTimeout(id);
  }, [cove, state]);

  const tell = useCallback((visit: number, news: "open" | "gone" | "lost" | "failed") => {
    if (visit !== live.current.visit) return; // from a cove that has been left, and another begun
    if (news === "open") return setCove((was) => (was.stage === "in" ? { ...was, stage: "open" } : was));
    if (news === "gone") return setCove((was) => ({ ...was, stage: null }));
    if (news === "failed") setOut("failed");
    leave();
  }, []);

  return (
    <main ref={page} data-at="name" data-field={state} data-cove={cove.stage ?? undefined}>
      <Name />
      <div className="text">
        <header className="top">
          <div className="mine" data-quiet="facts">
            <a href={afloat ? undefined : "#name"}><Sign again /></a>
            <p className="dim">{t.base}</p>
          </div>
          <div className="end" data-quiet="all">
            {out === "possible" && (
              <p className="way">
                <a ref={way} href={afloat ? "./" : "?mode=world"} className="link" onPointerEnter={() => void load().catch(() => {})} onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // in another tab or window
                  e.preventDefault();
                  if (afloat) leave();
                  else enter();
                }}>{afloat ? t.cove.leave : t.cove.enter}</a>
              </p>
            )}
            {out === "failed" && <p className="dim">{t.lost}</p>}
            <div className="at">
              <p className="num" dir="ltr" data-pos>{profile.place.coords}</p>
              <p className="dim" data-place>{profile.place.name}</p>
            </div>
          </div>
        </header>
        <div id="name" className="part" data-part="name" />
        <div className="under" data-quiet="name" inert={afloat}>
          <p><span>{t.base}</span> <span className="num" dir="ltr">{profile.home}</span></p>
          <a href={`#${FACTS[0]}`} className="cue"><span>{t.cue}</span><svg viewBox="0 0 14 30" aria-hidden><path d="M7 0V28M1.5 22.5L7 28L12.5 22.5" /><circle cx="7" cy="3" r="2.5" /></svg></a>
        </div>
        <dl inert={afloat}>
          {FACTS.map((part) => (
            <div key={part} id={part} className="part" data-part={part}>
              <dt>{t.parts[part].key}</dt>
              <Words part={part} t={t} language={language} />
            </div>
          ))}
        </dl>
        <div className="trace num" data-quiet="facts" aria-hidden>
          <div><span>0{t.dec}125 Hz</span><span>0{t.dec}050 Hz</span></div>
          <div data-trace />
          <div className="now"><span data-clock>--:--:--</span><span data-hidden dir="auto">{t.hidden}</span></div>
        </div>
        <nav className="scale" aria-label={t.sheet} inert={afloat} data-quiet="all">
          {PARTS.map((part, i) => (
            <a key={part} href={`#${part}`} aria-current={i === 0 ? "true" : undefined}><span>{t.parts[part].key}</span></a>
          ))}
          <i />
        </nav>
      </div>
      <div className="field" ref={field} role="img" aria-label={t.alt} aria-hidden={afloat || undefined}>
        <canvas data-gl />
        <canvas data-ov />
        <p className="label num" data-lab="a">{LIGHTS.a.character}</p>
        <p className="label num" data-lab="f">{LIGHTS.f.character}</p>
      </div>
      {cove.stage && <Cove key={cove.visit} visit={cove.visit} t={t} language={language} stage={cove.stage} tell={tell} />}
    </main>
  );
}
