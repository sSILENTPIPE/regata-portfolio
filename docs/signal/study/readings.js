/*
 * What the field says when asked: receiver, bearings, light characters, trace, clock.
 * Words come from the markup; this file writes only numbers.
 *
 *   const r = new Readings(root, map, { text, dec });   root holds [data-gl], [data-ov] and [data-lab=a|f]
 *   r.speak(text, dec)                                   same field, another language
 *   r.stop()
 *
 * Inside `text`: [data-quiet] blocks the field dims behind, [data-row] rows it answers, and the slots
 * [data-pos] [data-place] [data-trace] [data-clock] [data-hidden].
 * For stills: t, born, focus, probe [x, y] in miles from the centre, clock.
 */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  const VOID = "4,5,6";
  const INK = "217,221,223";
  const PALMA = { bearing: 225, miles: 28.6 };
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mod = (v, n) => ((v % n) + n) % n;
  const pad = (n, w) => String(n).padStart(w, "0");
  const ink = (a) => `rgba(${INK},${a.toFixed(3)})`;

  // the two characters as they are printed on the trace: on or off
  const SIGNAL = {
    a: (t) => { t = mod(t, 8); return (t > 4.5 && t < 5.5) || t > 7 ? 0 : 1; }, // Oc(2) 8s
    f: (t) => { t = mod(t, 20); return t % 3 < 0.34 && t < 9.5 ? 1 : 0; }, // Fl(4) 20s
  };

  function bearing(from, to) {
    const dx = to[0] - from[0], dy = to[1] - from[1];
    return { miles: Math.hypot(dx, dy), deg: mod((Math.atan2(dx, dy) * 360) / TAU, 360) };
  }

  class Readings {
    constructor(root, map, opt = {}) {
      this.root = root;
      this.opt = opt;
      this.gl = root.querySelector("[data-gl]");
      this.ov = root.querySelector("[data-ov]");
      this.ctx = this.ov.getContext("2d");
      this.labs = { a: root.querySelector("[data-lab=a]"), f: root.querySelector("[data-lab=f]") };
      this.mono = getComputedStyle(this.labs.a).fontFamily;
      this.bay = new Bay(this.gl, map, { keep: true });
      this.frozen = opt.t !== undefined; // a still at time t
      this.ask = { probe: 0, sail: 0, code: 0, study: 0, head: 0, web: 0 }; // how far each answer has come in, 0..1
      this.want = opt.focus || null;
      this.probe = opt.probe || null;
      this.at = opt.probe || this.bay.club; // where the receiver is
      this.got = { a: 1, f: 0 };
      this.shown = { a: 1, f: 1 };
      this.W = this.H = this.last = this.touched = 0;
      this.start = performance.now();
      this.on = [];
      this.sizes = new ResizeObserver(() => this.resize());
      this.words = new ResizeObserver(() => this.measure());
      this.sizes.observe(root);
      this.setStill();
      this.speak(opt.text, opt.dec);
      this.resize();
      if (!this.frozen) this.listen();
      document.fonts?.ready.then(() => { this.labs.a.w = this.labs.f.w = 0; this.measure(); });
    }

    /* ---- the text around the field */

    speak(text, dec) {
      const $ = (s) => text.querySelector(s);
      this.text = text;
      this.dec = dec || ".";
      this.slot = { pos: $("[data-pos]"), place: $("[data-place]"), trace: $("[data-trace]"), clock: $("[data-clock]"), hidden: $("[data-hidden]") };
      this.rest = { pos: this.slot.pos.textContent, place: this.slot.place.textContent };
      this.words.disconnect();
      this.quiet = [...text.querySelectorAll("[data-quiet]")];
      this.quiet.forEach((e) => this.words.observe(e));
      this.second = -1;
      this.measure();
    }

    num(v) { return v.toFixed(1).replace(".", this.dec); }

    degrees(v, width, plus, minus) {
      let d = Math.floor(Math.abs(v)), m = ((Math.abs(v) - d) * 60).toFixed(1);
      if (m === "60.0") { d++; m = "0.0"; }
      return `${pad(d, width)}°${pad(m, 4).replace(".", this.dec)}′${v < 0 ? minus : plus}`;
    }

    /* ---- size, framing, and the space the words need */

    resize() {
      const { root } = this;
      this.W = root.offsetWidth;
      this.H = root.offsetHeight;
      if (!this.W || !this.H) return;
      this.D = Math.min(2, window.devicePixelRatio || 1);
      for (const c of [this.gl, this.ov]) { c.width = Math.round(this.W * this.D); c.height = Math.round(this.H * this.D); }
      this.measure();
    }

    measure() {
      const { W, H, bay, root } = this, o = bay.o;
      if (!W || !H || !this.text) return;
      const r = root.getBoundingClientRect(), k = H / r.height;
      const box = (e, px = 0, py = 0) => { const b = e.getBoundingClientRect(); return [(b.left - r.left) * k - px, (b.top - r.top) * k - py, (b.right - r.left) * k + px, (b.bottom - r.top) * k + py]; };
      this.boxes = [...this.quiet, this.slot.trace.parentNode].map((e) => box(e, 8, 4));
      this.strip = box(this.slot.trace);

      this.tall = getComputedStyle(this.slot.trace.parentNode.previousElementSibling).flexDirection === "column"; // the stylesheet decides
      o.lens = [0, 0];
      if (this.tall) {
        // looking up the bay from the south-west, centred in the space between the name and the data
        const top = this.boxes[0][3], room = this.boxes[2][1] - top, want = Math.max(1, 0.54 * room);
        Object.assign(o, { heading: 42, pitch: 43, shift: [0.55, 0], dist: 29.5 * clamp((0.275 * H) / want, 0.9, 1.24) });
        bay.camera(0);
        const mid = bay.project((bay.a[0] + bay.f[0]) / 2, (bay.a[1] + bay.f[1]) / 2, 0);
        o.lens = [0, (mid[1] - (top + room / 2) / H) * 2];
      } else {
        Object.assign(o, { heading: 0, pitch: 33, shift: [0.45, -0.12], dist: 17.8 * Math.max(1, (1.5 * H) / W) });
        if (H < 560) o.lens = [0.16, 0.16];
      }

      const q = new Float32Array(16).fill(-9);
      this.quiet.slice(0, 4).forEach((e, i) => {
        const b = e.getBoundingClientRect();
        q.set([((b.left + b.right) / 2 - r.left) / r.width, 1 - ((b.top + b.bottom) / 2 - r.top) / r.height, b.width / 2 / r.width, b.height / 2 / r.height], i * 4);
      });
      bay.quiet = q;
      this.wake();
    }

    /** Is this rectangle clear of the edges, the words, and the two light characters? */
    free(x, y, w, h, others = []) {
      if (x < 12 || y < 8 || x + w > this.W - 12 || y + h > this.H - 8) return false;
      return ![...this.boxes, ...others].some((b) => x < b[2] && x + w > b[0] && y < b[3] && y + h > b[1]);
    }

    /* ---- time */

    setStill() {
      this.still = !!this.opt.still || calm.matches;
      this.bay.o.still = this.still;
      clearInterval(this.tick);
      if (this.still && !this.frozen) this.tick = setInterval(() => this.wake(), 1000);
    }

    wake() {
      if (this.over) return;
      cancelAnimationFrame(this.raf);
      this.raf = requestAnimationFrame((now) => this.frame(now));
    }

    frame(now) {
      if (this.over) return;
      if (!this.W) return this.resize();
      const live = !this.frozen && !this.still;
      if (live) {
        this.raf = requestAnimationFrame((n) => this.frame(n));
        if (now - this.touched > 4000 && now - this.last < 26) return; // left alone, every other frame
      }
      const dt = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      const since = (now - this.start) / 1000;
      const t = this.frozen ? this.opt.t : this.still ? 36 : 36 + since;
      const born = this.frozen ? this.opt.born ?? 99 : this.still ? 99 : since - 0.25;
      const ease = (s) => (live ? 1 - Math.exp(-dt / s) : 1);

      const { ask, bay } = this, asked = this.probe ? "probe" : this.want;
      for (const n in ask) ask[n] += ((n === asked ? 1 : 0) - ask[n]) * ease(0.42);
      const aim = this.probe || bay.club, g = ease(0.16);
      this.at = [this.at[0] + (aim[0] - this.at[0]) * g, this.at[1] + (aim[1] - this.at[1]) * g];

      bay.o.lift = 2.2 * (1 - ask.code);
      bay.o.amb = 0.2 * (1 - 0.82 * ask.head) * (this.tall ? 0.8 : 1);
      bay.o.gain = this.tall ? 1.7 : 2.2;
      bay.draw(t, this.D * Math.max(1, Math.min(this.W / 1440, this.H / 900)), born);
      this.answer(t, born, ease(0.42));
      this.trace(this.still && !this.frozen ? 40 : t, ease(0.5));
      if (Math.floor(now / 250) !== this.second) { this.second = Math.floor(now / 250); this.write(); }
      this.ready = true;
    }

    /* ---- marks on the field */

    px(p, z = 0) { const s = this.bay.project(p[0], p[1], z); return [s[0] * this.W, s[1] * this.H]; }

    path(points, alpha, dash = []) {
      const { ctx } = this;
      ctx.beginPath();
      points.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.setLineDash(dash);
      ctx.strokeStyle = typeof alpha === "number" ? ink(alpha) : alpha;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    cross([x, y], alpha) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) this.path([[x + dx * 2.5, y + dy * 2.5], [x + dx * 7, y + dy * 7]], alpha);
    }

    lamp([x, y], v, alpha) {
      const { ctx } = this, r = 26, g = ctx.createRadialGradient(x, y, 0, x, y, r);
      for (const [stop, a] of [[0, 0.85], [0.09, 0.42], [0.3, 0.1], [1, 0]]) g.addColorStop(stop, `rgba(255,251,242,${(a * v * alpha).toFixed(3)})`);
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = `rgba(255,251,242,${(alpha * (0.34 + 0.66 * v)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, TAU);
      ctx.fill();
    }

    /** A reading: printed at the first spot that is free, or not at all. */
    note(txt, alpha, spots, taken) {
      const { ctx } = this;
      ctx.font = `12px ${this.mono}`;
      ctx.direction = "ltr";
      ctx.textBaseline = "middle";
      const w = ctx.measureText(txt).width;
      const at = spots.find(([x, y]) => this.free(x - w / 2 - 5, y - 9, w + 10, 18, taken));
      if (!at) return;
      ctx.fillStyle = `rgba(${VOID},${(alpha * 0.8).toFixed(3)})`;
      ctx.fillRect(at[0] - w / 2 - 5, at[1] - 9, w + 10, 18);
      ctx.fillStyle = ink(alpha * 0.95);
      ctx.fillText(txt, at[0] - w / 2, at[1]);
    }

    answer(t, born, ease) {
      const { ctx, bay, ask, W, H, D } = this, notes = [];
      ctx.setTransform(D, 0, 0, D, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 1;
      const up = { a: clamp((born - 0.2) / 1.6, 0, 1), f: clamp((born - 6) / 1.5, 0, 1) };
      const lift = bay.o.lift / 1852, lights = { a: this.px(bay.a, 29 * lift), f: this.px(bay.f, 210 * lift) };

      const line = (from, to, alpha, seen) => {
        const a = this.px(from), b = this.px(to), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L < 26) return;
        const on = (f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
        const r = bearing(from, to), x = (a[0] + b[0]) / 2, low = Math.max(a[1], b[1]) + 34, high = Math.min(a[1], b[1]) - 30;
        this.path([on(9 / L), on(1 - 12 / L)], alpha * (seen ? 0.5 : 0.34), seen ? [] : [1.5, 5]);
        notes.push([`${pad(Math.round(r.deg) % 360, 3)}° ${this.num(r.miles)} M`, alpha, L > 190 ? [0.5, 0.6, 0.4, 0.7, 0.3].map(on) : [[x, low], [x + 40, low], [x, high], [x + 70, high]]]);
      };

      if (ask.probe > 0.01) for (const k of ["a", "f"]) line(this.at, bay[k], ask.probe, bay.reach(...this.at, k) > 0.004);
      if (ask.sail > 0.01) { line(bay.club, bay.a, ask.sail, true); line(bay.club, bay.f, ask.sail, false); }
      if (Math.max(ask.probe, ask.sail) > 0.01) this.cross(this.px(this.at), Math.max(ask.probe, ask.sail) * 0.8);
      if (ask.study > 0.01) {
        for (let i = 1; i <= 4; i++) this.path(Array.from({ length: 97 }, (_, j) => this.px([bay.a[0] + Math.sin((j / 96) * TAU) * i, bay.a[1] + Math.cos((j / 96) * TAU) * i])), ask.study * (0.42 - i * 0.075));
        const p = this.px([bay.a[0] + 1.02, bay.a[1] - 0.2]);
        notes.push(["c = 1 M/s", ask.study, [[p[0] + 42, p[1]], [p[0] - 60, p[1] + 30]]]);
      }
      if (ask.web > 0.01) {
        const a = (PALMA.bearing * TAU) / 360, s = this.px(bay.club), e = this.px([bay.club[0] + Math.sin(a) * 4.6, bay.club[1] + Math.cos(a) * 4.6]);
        const on = (f) => [s[0] + (e[0] - s[0]) * f, s[1] + (e[1] - s[1]) * f], fade = ctx.createLinearGradient(...s, ...e);
        fade.addColorStop(0, ink(0.62 * ask.web));
        fade.addColorStop(1, ink(0));
        this.path([on(0.03), e], fade);
        this.cross(s, ask.web * 0.8);
        notes.push([`${PALMA.bearing}° ${this.num(PALMA.miles)} M`, ask.web, [...[0.46, 0.36, 0.28, 0.2].map(on), [s[0] + 24, s[1] + 26], [s[0] + 60, s[1] - 24]]]);
      }

      // lines die out before they reach the words
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.shadowColor = ctx.fillStyle = "#000";
      ctx.shadowBlur = 30 * D;
      for (const b of this.boxes) ctx.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
      ctx.restore();

      const taken = [];
      for (const k of ["a", "f"]) {
        const el = this.labs[k], w = (el.w = el.w || el.offsetWidth), x = lights[k][0] + 13, y = lights[k][1] - 21, ok = this.free(x - 5, y, w, 20);
        this.shown[k] += (ok - this.shown[k]) * ease;
        el.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`;
        el.style.opacity = (up[k] * this.shown[k]).toFixed(3);
        if (ok) taken.push([x - 5, y, x + w - 5, y + 20]);
      }
      notes.forEach((n) => this.note(...n, taken));
      const steady = this.still && !this.frozen;
      this.lamp(lights.a, steady ? 1 : Bay.occ(t), up.a);
      this.lamp(lights.f, steady ? 0.5 : Math.min(1, Bay.fla(t) * 1.6), up.f);
    }

    /** Both lights as this position receives them: late by the distance, flat where the land is in the way. */
    trace(t, ease) {
      const [x0, y0, x1, y1] = this.strip, w = x1 - x0, span = Math.max(22, w / 27);
      ["a", "f"].forEach((k, i) => {
        const late = bearing(this.at, this.bay[k]).miles / this.bay.o.c, y = y0 + (y1 - y0) * (i ? 0.82 : 0.3), pts = [];
        this.got[k] += ((this.bay.reach(...this.at, k) > 0.004 ? 1 : 0) - this.got[k]) * ease;
        const up = (on) => y - on * this.got[k] * 7;
        let was;
        for (let x = 0; x <= w; x += 0.5) {
          const on = SIGNAL[k](t - (1 - x / w) * span - late);
          if (on === was) continue;
          if (x) pts.push([x0 + x - 0.5, up(was)]);
          pts.push([x0 + x, up(on)]);
          was = on;
        }
        pts.push([x1, up(was)]);
        this.path(pts, (0.26 + 0.34 * this.got[k]) * (1 + 0.5 * this.ask.head));
      });
      this.slot.hidden.style.opacity = (1 - this.got.f).toFixed(2);
    }

    write() {
      const { slot, ask, bay, rest } = this, set = (e, v) => { if (e.textContent !== v) e.textContent = v; };
      set(slot.clock, this.opt.clock || CLOCK.format(new Date()));
      const [lat, lon] = bay.toLL(...this.at), height = bay.height(lat, lon), asked = ask.probe > 0.3;
      set(slot.pos, asked || ask.sail > 0.3 ? `${this.degrees(lat, 2, "N", "S")} ${this.degrees(lon, 3, "E", "W")}` : rest.pos);
      const level = asked && height !== null;
      set(slot.place, level ? `${Math.round(height)} m` : rest.place);
      slot.place.classList.toggle("m", level);
    }

    /* ---- being asked */

    listen() {
      const add = (e, type, fn) => { e.addEventListener(type, fn); this.on.push(() => e.removeEventListener(type, fn)); };
      const place = (ev, ms) => {
        const r = this.root.getBoundingClientRect(), p = this.bay.unproject((ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height);
        const inside = p && ((p[0] - 0.35) / 7.4) ** 2 + ((p[1] - 0.55) / 5.4) ** 2 < 1;
        this.probe = inside ? p : null;
        this.touched = performance.now();
        clearTimeout(this.idle);
        this.idle = setTimeout(() => { this.probe = null; this.wake(); }, ms);
        this.wake();
      };
      const row = (ev) => ev.target.closest?.("[data-row]")?.dataset.row || null;
      const want = (n) => { if (n) this.probe = null; if (n !== this.want) { this.want = n; this.touched = performance.now(); this.wake(); } };
      add(this.gl, "pointermove", (ev) => place(ev, ev.pointerType === "mouse" ? 9000 : 6000));
      add(this.gl, "pointerdown", (ev) => place(ev, 6000));
      add(this.gl, "pointerleave", (ev) => { if (ev.pointerType === "mouse") { this.probe = null; this.wake(); } });
      add(this.root, "pointerover", (ev) => want(row(ev)));
      add(this.root, "focusin", (ev) => want(row(ev)));
      add(this.root, "focusout", () => want(null));
      add(calm, "change", () => { this.setStill(); this.wake(); });
    }

    stop() {
      this.over = true;
      cancelAnimationFrame(this.raf);
      clearInterval(this.tick);
      clearTimeout(this.idle);
      this.sizes.disconnect();
      this.words.disconnect();
      this.on.forEach((off) => off());
    }
  }

  const CLOCK = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
  window.Readings = Readings;
})();
