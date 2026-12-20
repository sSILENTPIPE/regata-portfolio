"use client";
import { glide } from "@/lib/motion";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useApp } from "@/state/machine";
import { useT } from "@/i18n";


/** Easter-egg notifications driven purely by store transitions. */
export function Toasts() {
  const t = useT();
  const secret = useApp((s) => s.secretFound);
  const night = useApp((s) => s.lights === "off");
  const [msg, setMsg] = useState<string | null>(null);
  const first = useRef(true);

  useEffect(() => {
    if (secret) setMsg(t.easter.secret);
  }, [secret, t]);
  useEffect(() => {
    if (first.current) return void (first.current = false);
    if (night) setMsg(t.easter.night);
  }, [night, t]);
  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => setMsg(null), 5200);
    return () => clearTimeout(id);
  }, [msg]);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-20 z-40 flex justify-center px-4" aria-live="polite">
      <AnimatePresence>
        {msg && (
          <motion.p key={msg} initial={{ y: -20, opacity: 0, scale: 0.95 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -20, opacity: 0 }} transition={glide}
            className="glass max-w-md rounded-[3px] px-5 py-3 text-center text-sm">
            {msg}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
