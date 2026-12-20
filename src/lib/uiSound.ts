/**
 * Tiny, optional UI cues on a shared WebAudio bus: a soft wooden "tick" for drawers and
 * toggles. Plays only while Sound & motion is on, and only from a user gesture (every
 * call site is a click), so autoplay policies are respected. No audio files.
 */
import { getState } from "@/state/machine";

let ctx: AudioContext | null = null;

function audio() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function uiTick(kind: "open" | "close" | "toggle" = "toggle") {
  if (getState().soundAndMotion !== "on") return;
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  const o = a.createOscillator();
  const g = a.createGain();
  const f = a.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = 2400;
  o.type = "triangle";
  const base = kind === "open" ? 660 : kind === "close" ? 520 : 590;
  o.frequency.setValueAtTime(base, t);
  o.frequency.exponentialRampToValueAtTime(base * (kind === "close" ? 0.8 : 1.25), t + 0.07);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.045, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  o.connect(f).connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + 0.18);
}
