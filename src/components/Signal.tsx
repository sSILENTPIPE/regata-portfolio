"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PARTS, profile, type Part } from "@/data/profile";
import type { Readings } from "@/field";
import { LIGHTS } from "@/field/chart";
import { loadMaps } from "@/field/map";
import { Parts } from "@/field/parts";
import { dictionaries, type Dict } from "@/i18n";
import { legalHref } from "@/lib/links";
import { setLanguage, useLanguage } from "@/state/language";

/**
 * The page: one screen that stays, and seven short parts that pass through it. The design is in docs/signal/README.md.
 *
 * The words are plain markup, held in place by globals.css and let in and out by the scroll (field/parts.ts). Behind them
 * the field, loaded after the first paint. `plain` is the same page over a still picture: no WebGL, or the maps cannot be read.
 */
export function Signal() {
  const language = useLanguage();
  const t = dictionaries[language];
  const text = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const live = useRef<{ parts?: Parts; readings?: Readings; dec: string }>({ dec: t.dec });
  const [state, setState] = useState<"dark" | "live" | "plain">("dark");

  // the words of the chosen language are in: see Boot
  useLayoutEffect(() => {
    const html = document.documentElement;
    if (html.lang === language) html.classList.remove("wait");
  }, [language]);

  useEffect(() => {
    const root = field.current!, words = text.current!, now = live.current, off = new AbortController(), { signal } = off;
    const parts = (now.parts = new Parts(words, () => now.readings?.touch()));
    document.documentElement.classList.add("glide"); // an address like /#web is already in place

    (async () => {
      const probe = document.createElement("canvas").getContext("webgl2");
      if (!probe) throw new Error("no webgl");
      probe.getExtension("WEBGL_lose_context")?.loseContext();
      const [{ light }, maps] = await Promise.all([import("@/field"), loadMaps(), document.fonts.ready]);
      if (signal.aborted) return;
      const readings = await light(root, words, maps, parts, now.dec);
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
  }, [t]);

  return (
    <main data-field={state}>
      <div className="text" ref={text}>
        <header className="top">
          <div data-quiet>
            <h1>{profile.name}</h1>
            <p className="dim">{t.base}</p>
          </div>
          <div data-quiet className="end">
            <p className="num" dir="ltr" data-pos>{profile.place.coords}</p>
            <p className="dim" data-place>{profile.place.name}</p>
          </div>
        </header>
        <nav className="scale" aria-label={t.sheet}>
          {PARTS.map((part, i) => (
            <a key={part} href={`#${part}`} aria-current={i === 0 ? "true" : undefined} className={i === 1 ? "next" : undefined}>
              <span>{t.parts[part].key}</span>
            </a>
          ))}
          <i />
        </nav>
        <dl>
          {PARTS.map((part) => (
            <div key={part} id={part} className="part" data-part={part}>
              <dt>{t.parts[part].key}</dt>
              <Words part={part} t={t} language={language} />
            </div>
          ))}
        </dl>
        <div className="trace num" aria-hidden>
          <div><span>0{t.dec}125 Hz</span><span>0{t.dec}050 Hz</span></div>
          <div data-trace />
          <div className="now"><span data-clock>--:--:--</span><span data-hidden dir="auto">{t.hidden}</span></div>
        </div>
      </div>
      <div className="field" ref={field} role="img" aria-label={t.alt}>
        <canvas data-gl />
        <canvas data-ov />
        <p className="label num" data-lab="a">{LIGHTS.a.character}</p>
        <p className="label num" data-lab="f">{LIGHTS.f.character}</p>
      </div>
    </main>
  );
}

function Words({ part, t, language }: { part: Part; t: Dict; language: string }) {
  if (part === "lang")
    return (
      <dd className="line">
        {profile.languages.map(({ code, native }) => (
          <button key={code} type="button" lang={code} aria-pressed={code === language} onClick={() => setLanguage(code)}>{native}</button>
        ))}
      </dd>
    );
  if (part === "reach")
    return (
      <dd className="line">
        <a href={profile.contact.whatsapp}>WhatsApp</a>
        <a href={`mailto:${profile.contact.email}`}>{profile.contact.email}</a>
        <a href={`tel:${profile.contact.phone.dialled}`} className="num" dir="ltr">{profile.contact.phone.shown}</a>
        <a href={legalHref("aviso-legal")}>{t.legal}</a>
      </dd>
    );
  const { fact = "", more } = t.parts[part];
  return (
    <dd>
      {/* the one link on the page, and a name that never breaks across two lines */}
      {fact.split(/(\{rafa\}|RCN Puerto de Pollença)/).map((bit, i) =>
        bit === "{rafa}" ? <a key={i} href={profile.rafa.url} className="link"><bdi>{profile.rafa.name}</bdi></a>
        : bit === profile.club ? <bdi key={i} className="whole">{bit}</bdi>
        : bit,
      )}
      <span className="more">{more}</span>
    </dd>
  );
}
