"use client";
import { useEffect, useRef, useState } from "react";
import { projects } from "@/data/profile";
import type { Dict } from "@/i18n";
import { portfolio, usePortfolio } from "@/context/PortfolioStateContext";

const SPEED = 22; // px / s at full way: slow enough to read without following it
const COPIES = 6; // two identical halves of three runs each: enough for 2560px screens with one project

/**
 * A slow ribbon of client work: "Restaurante Rafa / Mallorca / 2025 / Web y UI /".
 * Driven by rAF (not a CSS animation) so hover and focus ease it to a stop like a boat
 * losing way, then pick it back up. Frozen entirely when Sound & motion is off, and idle
 * while off-screen. New projects in `projects` join the ribbon automatically.
 */
export function Marquee({ t }: { t: Dict }) {
  const motion = usePortfolio((s) => s.soundAndMotion);
  const rtl = usePortfolio((s) => s.locale === "ar");
  const wrap = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const hold = useRef(false);
  const [status, setStatus] = useState<"playing" | "held">("playing");

  useEffect(() => {
    if (motion === "off") return;
    const el = track.current, host = wrap.current;
    if (!el || !host) return;
    let raf = 0, last = performance.now(), x = 0, v = SPEED, visible = true;
    const dir = rtl ? 1 : -1;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(host);
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible) return;
      v += ((hold.current ? 0 : SPEED) - v) * (1 - Math.exp(-dt * 3.2));
      const half = el.scrollWidth / 2;
      if (!half) return;
      x += dir * v * dt;
      if (dir < 0 && x <= -half) x += half;
      if (dir > 0 && x >= 0) x -= half;
      el.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
    };
    if (dir > 0) x = -el.scrollWidth / 2;
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [motion, rtl]);

  const setHold = (h: boolean) => {
    hold.current = h;
    setStatus(h ? "held" : "playing");
  };

  const run = projects.flatMap((p) => [
    { key: `${p.id}-c`, text: p.client, id: p.id, strong: true },
    { key: `${p.id}-p`, text: p.place },
    { key: `${p.id}-y`, text: String(p.year) },
    { key: `${p.id}-d`, text: t.case[p.copyKey].discipline },
  ]);

  return (
    <div className="border-y border-rule">
      <div
        ref={wrap}
        dir="ltr"
        tabIndex={0}
        role="region"
        aria-label={t.index.title}
        aria-describedby="marquee-status"
        onPointerEnter={() => setHold(true)}
        onPointerLeave={() => setHold(false)}
        onFocus={() => setHold(true)}
        onBlur={() => setHold(false)}
        className="relative overflow-hidden py-5 outline-offset-[-1px] [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]"
      >
        <ul className="sr-only">
          {projects.map((p) => (
            <li key={p.id} dir="auto">{`${p.client} / ${p.place} / ${p.year} / ${t.case[p.copyKey].discipline}`}</li>
          ))}
        </ul>
        <div ref={track} aria-hidden className="flex w-max whitespace-nowrap will-change-transform">
          {Array.from({ length: COPIES }).map((_, c) => (
            <span key={c} className="flex items-baseline">
              {run.map((it) => (
                <span key={it.key} className="flex items-baseline">
                  {it.strong ? (
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={(e) => portfolio.openDrawer("project", { projectId: it.id, trigger: wrap.current ?? e.currentTarget })}
                      className="font-display text-[clamp(1.8rem,3.6vw,3rem)] leading-none text-ink transition-colors duration-500 hover:text-navy"
                    >
                      {it.text}
                    </button>
                  ) : (
                    <span dir="auto" className="font-mono text-[13px] text-ink-muted">{it.text}</span>
                  )}
                  <span className="px-5 font-mono text-[13px] text-kilo">/</span>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>
      <p id="marquee-status" className="flex items-center gap-2 border-t border-rule py-2 font-mono text-[10px] text-ink-muted" aria-live="polite">
        <span aria-hidden className={`size-1.5 rounded-full ${motion === "off" || status === "held" ? "bg-ink-muted/50" : "bg-kilo"}`} />
        {motion === "off" ? t.index.still : status === "held" ? t.index.held : t.index.playing}
      </p>
    </div>
  );
}
