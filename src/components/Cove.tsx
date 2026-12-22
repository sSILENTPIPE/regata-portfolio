"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Dict } from "@/i18n";
import { webgl } from "@/lib/webgl";
import type { Engine, Reading, State } from "@/scene/Engine";
import { HIDDEN, MARKS } from "@/scene/round";
import { leave } from "@/state/afloat";
import { Words } from "./Words";

/** It comes, it is open, it goes. */
export type Stage = "in" | "open" | "out";

/** The engine: asked for when the way in is pressed, or is about to be. */
export const load = () => import("@/scene/Engine");

/** What two thumbs can hold: the helm on the left, the sheet on the right. Each does what its key does. */
const HANDS = [[["ArrowLeft", "port", -90], ["ArrowRight", "starboard", 90]], [["ArrowDown", "ease", 180], ["ArrowUp", "haul", 0]]] as const;
const MINUTE = 600; // readings: ten a second
const GONE = 700; // milliseconds until the last points are out

const pad = (n: number, w: number) => String(n).padStart(w, "0");
const degrees = (angle: number) => `${pad((Math.round((angle * 180) / Math.PI) + 720) % 360, 3)}°`;
/** 1:26 while the clock runs, 1:26,4 at the finish. */
const clock = (seconds: number, dec = "") => { const t = Math.floor(seconds * 10); return `${Math.floor(t / 600)}:${pad(Math.floor(t / 10) % 60, 2)}${dec && dec + (t % 10)}`; };

/**
 * The cove: the same screen with a boat in it. src/scene builds it, sails it and draws it; this is what stands round the
 * picture, where the page has its own words: what to do, the marks as a scale, the numbers and the trace at the bottom. The
 * link at the top of the page is the way in and the way out.
 */
export function Cove({ visit, t, language, stage, tell }: { visit: number; t: Dict; language: string; stage: Stage; tell(visit: number, news: "open" | "gone" | "lost" | "failed"): void }) {
  const c = t.cove;
  const root = useRef<HTMLElement>(null);
  const live = useRef<{ engine?: Engine; dec: string; held: boolean }>({ dec: t.dec, held: false });
  const [state, setState] = useState<State>();
  const phase = state?.phase ?? "ready", open = stage === "open";

  useEffect(() => { live.current.dec = t.dec; }, [t]);

  useEffect(() => {
    const now = live.current, here = root.current!, off = new AbortController(), { signal } = off;
    const all = <E extends HTMLElement>(name: string) => [...here.querySelectorAll<E>(`[data-${name}]`)], one = (name: string) => all(name)[0];
    const slot = { wind: one("wind"), boat: one("boat"), time: one("time"), goal: one("goal") }, trace = strip(all<HTMLCanvasElement>("strip")[0]);
    const knots = (v: number) => `${(v * 1.944).toFixed(1).replace(".", now.dec)} kt`, set = (e: HTMLElement, v: string) => { if (e.textContent !== v) e.textContent = v; };
    const read = (r: Reading) => {
      set(slot.wind, `${degrees(r.from)} ${knots(r.wind)}`);
      set(slot.boat, `${degrees(r.heading)} ${knots(r.speed)}`);
      set(slot.time, clock(r.time));
      set(slot.goal, `${degrees(r.bearing)} ${Math.round(r.distance)} m`);
      trace(r.wind, r.speed);
    };
    if (document.activeElement !== document.body) here.focus({ preventScroll: true }); // from the link: Enter now means the game

    (async () => {
      if (!webgl()) throw new Error("no webgl");
      const { Engine } = await load();
      if (signal.aborted) return;
      now.engine = await Engine.open(all<HTMLCanvasElement>("sea")[0], { marks: all("mark"), light: one("light"), cross: one("cross"), hands: all("hold") }, { change: setState, read, lost: () => tell(visit, "lost") }, signal);
      tell(visit, "open");
    })().catch((reason: Error) => {
      if (signal.aborted) return;
      console.info(`[cove] ${reason.message}`);
      tell(visit, "failed");
    });

    return () => {
      off.abort();
      now.engine?.stop();
      now.engine = undefined;
    };
  }, [visit, tell]);

  useEffect(() => {
    if (stage !== "out") return;
    live.current.engine?.leave();
    const id = setTimeout(() => tell(visit, "gone"), GONE);
    return () => clearTimeout(id);
  }, [visit, stage, tell]);

  // the keyboard stays where the words are
  useEffect(() => {
    const here = root.current!, at = document.activeElement;
    if (live.current.held && (at === document.body || here.contains(at))) (here.querySelector<HTMLElement>("[data-first]") ?? here).focus({ preventScroll: true });
  }, [phase, open]);

  // the picture keeps clear of the words, whatever they are now
  useLayoutEffect(() => {
    const here = root.current!, quiet = () => live.current.engine?.quiet(boxes(here)), sizes = new ResizeObserver(quiet);
    here.querySelectorAll("dt, dd, .trace, .scale, .hands").forEach((e) => sizes.observe(e));
    quiet();
    return () => sizes.disconnect();
  });

  const engine = () => live.current.engine;
  const [key, said] = words();

  /** Bottom left, like the parts of the page: a name, and what there is to say about it. */
  function words(): [ReactNode, ReactNode] {
    if (!state || phase === "ready")
      return [c.name, <dd key="ready">{c.aim}<Keys c={c} /><p className="line do">{open && <button type="button" className="link" data-first onClick={() => engine()?.begin()}>{c.start}</button>}</p></dd>];
    const { best, hint, next, opened, pilot, started, time } = state;
    const again = <button type="button" className={phase === "done" ? "link" : undefined} data-first={phase === "done" ? "" : undefined} onClick={() => engine()?.again()}>{c.again}</button>;
    const back = <button type="button" onClick={leave}>{c.leave}</button>;
    if (phase === "paused")
      return [c.rest, <dd key="paused"><Keys c={c} all /><p className="line do"><button type="button" className="link" data-first onClick={() => engine()?.begin()}>{c.resume}</button>{again}{back}</p></dd>];
    if (phase === "done")
      return [c.finish, <dd key="done"><span className="num">{clock(time, t.dec)}</span><span className="more">{c.best} <span className="num">{clock(best ?? time, t.dec)}</span></span><p className="line do">{again}{back}</p></dd>];
    if (opened !== null && !hint) {
      const { part } = opened === "hidden" ? HIDDEN : MARKS[opened];
      return [t.parts[part].key, <Words key={part} part={part} t={t} language={language} />];
    }
    const note = hint ? { irons: c.irons, heel: c.heel, away: t.lost }[hint] : pilot !== null && (pilot === next || !started) ? c.keys.pilot : "";
    return [next ? `${c.mark} ${next + 1}` : c.line, <dd key={next}>{next || !started ? c.marks[next] : c.home}<span className="more">{note}</span></dd>];
  }

  return (
    <section className={`cove ${stage} ${phase}`} ref={root} tabIndex={-1} aria-label={c.name} onFocus={() => { live.current.held = true; }}>
      <canvas data-sea role="img" aria-label={c.alt} />
      <div className="over">
        <div aria-hidden>
          {MARKS.map((_, i) => <p key={i} className="label num" data-mark />)}
          <p className="label num" data-light />
          <div className="helm" data-cross><b /></div>
        </div>
        <p className="line tools">
          <button type="button" aria-pressed={state?.sound ?? true} onClick={() => engine()?.mute()}>{c.sound}</button>
          {state && phase !== "ready" && <button type="button" aria-label={`${c.view}: ${c.views[state.view]}`} onClick={() => engine()?.look()}>{c.views[state.view]}</button>}
          {phase === "sailing" && <button type="button" onClick={() => engine()?.pause()}>{c.rest}</button>}
        </p>
        <div className="scale" role="group" aria-label={c.keys.pilot} style={{ "--s": state ? MARKS.length - 1 - state.next : 4 } as React.CSSProperties}>
          {MARKS.map((_, i) => MARKS.length - 1 - i).map((i) => (
            <button key={i} type="button" disabled={!open || phase === "done"} aria-pressed={state?.pilot === i} className={`${state?.next === i && phase !== "done" ? "next" : ""} ${state?.taken[i] ? "taken" : ""}`} onClick={() => engine()?.steer(i)}>
              <span><b className="num">{i + 1}</b> <em>{c.marks[i]}</em></span>
            </button>
          ))}
          <i />
        </div>
        <div className="hands" dir="ltr">
          {HANDS.map((pair) => (
            <p key={pair[0][0]}>{pair.map(([code, does, turn]) => <button key={code} type="button" data-hold={code}><svg viewBox="-7 -7 14 14" aria-hidden><path d="M-5 4L0-5L5 4Z" transform={`rotate(${turn})`} /></svg><span>{c.hold[does]}</span></button>)}</p>
          ))}
        </div>
        <div className="said" aria-live="polite">
          <dl key={`${phase} ${state?.opened} ${state?.next}`}>
            <dt>{key}</dt>
            {said}
            {phase === "sailing" && state?.opened === "hidden" && !state.hint && <dd className="more">{c.hidden}</dd>}
          </dl>
        </div>
        <div className="trace num" aria-hidden>
          <div className="pair"><span>{c.wind}</span><b data-wind /><span>{c.boat}</span><b data-boat /></div>
          <canvas data-strip />
          <div className="now"><b data-time /><b data-goal /></div>
        </div>
      </div>
    </section>
  );
}

/** What the keys do and, at a rest, the lesser ones too; on a touch screen, what a finger does. The stylesheet knows which it is. */
function Keys({ c, all }: { c: Dict["cove"]; all?: boolean }) {
  const row = (keys: string[][]) => <span className="keys">{keys.map(([key, does]) => <span key={key}><kbd dir="ltr">{key}</kbd> {does}</span>)}</span>;
  return (
    <>
      {row([["A D ← →", c.keys.helm], ["W ↑", c.keys.haul], ["S ↓", c.keys.ease], ["1–5", c.keys.pilot]])}
      {all && row([["P", c.rest], ["R", c.again], ["V", c.view], ["C", c.views.chart], ["M", c.sound]])}
      <span className="more keys">{c.mouse}</span>
      <span className="more touch">{c.touch}</span>
    </>
  );
}

/** Where the words stand, and what the thumbs hold: the places where the picture stays darker. What is not shown stands far away. */
function boxes(here: HTMLElement) {
  const join = (list: Iterable<Element>) => {
    const all = [...list].map((e) => e.getBoundingClientRect()).filter((b) => b.width), edge = (of: (b: DOMRect) => number, pick: (...v: number[]) => number) => pick(...all.map(of));
    if (!all.length) return new DOMRect(-1e4, -1e4);
    const [x, y] = [edge((b) => b.left, Math.min), edge((b) => b.top, Math.min)];
    return new DOMRect(x, y, edge((b) => b.right, Math.max) - x, edge((b) => b.bottom, Math.max) - y);
  };
  const [name, place] = document.querySelectorAll(".mine, .end"), $ = (s: string) => here.querySelectorAll(s);
  return [join($("dt, dd")), join($(".trace")), join([name, ...$(".tools button")]), join([place]), join($(".scale button, .hands button"))];
}

/** The wind and the boat over the last minute, one line each, beside their numbers. */
function strip(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!, list: [wind: number, boat: number][] = [];
  return (wind: number, boat: number) => {
    list.push([wind, boat]);
    if (list.length > MINUTE) list.shift();
    const D = Math.min(2, devicePixelRatio || 1), W = canvas.clientWidth, H = canvas.clientHeight, w = Math.round(W * D), h = Math.round(H * D);
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    ctx.setTransform(D, 0, 0, D, 0, 0);
    ctx.clearRect(0, 0, W, H);
    /** One of the two, between a calm at its foot and its top value (metres per second). */
    const line = (of: 0 | 1, low: number, high: number, foot: number, alpha: number) => {
      ctx.beginPath();
      list.forEach((v, i) => ctx.lineTo(W - ((list.length - 1 - i) / (MINUTE - 1)) * W, foot - Math.max(0, Math.min(1, (v[of] - low) / (high - low))) * 15));
      ctx.strokeStyle = `rgba(228,232,234,${alpha})`;
      ctx.stroke();
    };
    line(0, 3, 10, H / 2 - 3, 0.5);
    line(1, 0, 6.5, H - 1, 0.8);
  };
}
