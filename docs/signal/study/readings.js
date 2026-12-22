/*
 * What the field says: the form it takes for each part of the page, receiver, bearings, light characters, trace, clock.
 * Words come from the markup; this file writes only numbers.
 *
 *   const r = new Readings(field, map, { parts, text, dec });   field holds [data-gl], [data-ov] and [data-lab=a|f]
 *   r.speak(text, dec)                                            same field, another language
 *   r.stop()
 *
 * `parts.s` says how far the page has been scrolled (parts.js). Inside `text`: [data-quiet] blocks the field dims
 * behind, the parts [data-part], and the slots [data-pos] [data-place] [data-trace] [data-clock] [data-hidden].
 * For stills: t, born, hold and form (how far the bay or the form of the part has come, 0..1), probe [x, y] in miles
 * from the centre, clock.
 */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  const VOID = "4,5,6";
  const INK = "217,221,223";
  const FORM = { code: "raster", study: "waves", head: "signal", web: "island" }; // sailing is the bay itself
  const TO_PALMA = "225° 28.5 M"; // from the club to the centre of Palma, on the ellipsoid
  const CHANGE = 2.8; // seconds from one form to another, at the fastest
  const CHANNEL = { a: -0.25, f: 4.5 }; // where each light sits beside its signal: just behind the last row
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mod = (v, n) => ((v % n) + n) % n;
  const soft = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  // the bay takes shape on every second group of Formentor's flashes, and lets go again: 0..1
  const gather = (t) => { t = mod(t, 40); return soft(0, 5, t) * (1 - soft(14, 23, t)); };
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
      this.bay = new Bay(this.gl, map, { keep: true });
      this.frozen = opt.t !== undefined; // a still at time t
      this.ask = { probe: 0, sail: 0, code: 0, study: 0, head: 0, web: 0 }; // how far each reading has come in, 0..1
      this.form = { lang: 0, sail: 0, code: 0, study: 0, head: 0, web: 0, reach: 0 }; // how far the field has come to each part, 0..1
      this.parts = opt.parts;
      this.was = opt.parts.s;
      this.probe = opt.probe || null;
      this.at = opt.probe || this.bay.club; // where the receiver is
      this.got = { a: 1, f: 0 };
      this.shown = { a: 1, f: 1 };
      this.W = this.H = this.last = this.touched = this.slow = 0;
      this.cap = 2; // pixel ratio
      this.start = performance.now();
      this.on = [];
      this.sizes = new ResizeObserver(() => this.resize());
      this.words = new ResizeObserver(() => this.measure());
      this.sizes.observe(root);
      this.setStill();
      this.speak(opt.text, opt.dec);
      this.resize();
      if (!this.frozen) this.listen();
      document.fonts?.ready.then(() => this.measure());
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
      this.list = [...text.querySelectorAll("[data-part]")];
      this.names = this.list.map((e) => e.dataset.part);
      [...this.quiet, ...this.list.map((e) => e.lastElementChild)].forEach((e) => this.words.observe(e));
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
      this.D = Math.min(this.cap, window.devicePixelRatio || 1);
      for (const c of [this.gl, this.ov]) { c.width = Math.round(this.W * this.D); c.height = Math.round(this.H * this.D); }
      this.measure();
    }

    measure() {
      const { W, H, bay, root } = this;
      if (!W || !H || !this.text) return;
      const r = root.getBoundingClientRect(), k = H / r.height, out = (b, x, y) => [b[0] - x, b[1] - y, b[2] + x, b[3] + y];
      const box = (e) => { const b = e.getBoundingClientRect(); return [(b.left - r.left) * k, (b.top - r.top) * k, (b.right - r.left) * k, (b.bottom - r.top) * k]; };
      this.strip = box(this.slot.trace);
      this.left = getComputedStyle(this.text).direction === "rtl"; // Arabic: words on the right, scale on the left
      const blocks = [...this.quiet.map(box), this.stand(k), box(this.slot.trace.parentNode)];
      // readings keep clear of the scale and its names as well; the field does not dim behind them
      const keys = [...this.text.querySelectorAll(".scale a, .scale span")].map(box), edge = (i, f) => f(...keys.map((b) => b[i]));
      this.boxes = [...blocks, [edge(0, Math.min), edge(1, Math.min), edge(2, Math.max), edge(3, Math.max)]].map((b) => out(b, 8, 4));
      const face = getComputedStyle(this.labs.a);
      this.face = `${face.fontSize} ${face.fontFamily}`; // readings are set like the light characters
      this.labs.a.w = this.labs.f.w = 0;
      this.tall = getComputedStyle(this.text).getPropertyValue("--tall").trim() === "1"; // the stylesheet decides
      this.views = this.tall ? this.upright() : this.wide();

      const q = new Float32Array(20).fill(-9);
      blocks.forEach((b, i) => q.set([(b[0] + b[2]) / 2 / W, 1 - (b[1] + b[3]) / 2 / H, (b[2] - b[0]) / 2 / W, (b[3] - b[1]) / 2 / H], i * 4));
      bay.quiet = q;
      this.wake();
    }

    /** The one place where the parts speak: as wide and as high as the longest of them, wherever the page is now. */
    stand(k) {
      const range = document.createRange(), key = this.list[0].firstElementChild, word = this.list[0].lastElementChild;
      let w = 0, h = 0;
      for (const { lastElementChild: e } of this.list) {
        range.selectNodeContents(e);
        const b = range.getBoundingClientRect();
        w = Math.max(w, b.width * k);
        h = Math.max(h, e.offsetHeight);
      }
      const top = parseFloat(getComputedStyle(word).top) || 0, start = key.offsetLeft, end = start + key.offsetWidth;
      return this.left ? [end - key.offsetWidth - w, top, end, top + h] : [start, top, end + w, top + h];
    }

    /** One view per part: where the camera stands, and how far off centre the picture sits. */
    wide() {
      const { W, H } = this, far = Math.max(1, (1.5 * H) / W), lens = H < 560 ? [this.left ? -0.12 : 0.12, 0.1] : [0, 0]; // a low screen: clear of the words
      const view = (heading, pitch, dist, shift) => ({ heading, pitch, dist: dist * far, shift, lens });
      return {
        lang: view(0, 34, 16.4, [0.35, 0.1]),
        sail: view(4, 31, 14.6, [0.35, 0.45]),
        code: view(0, 60, 19.6, [0.35, -0.1]),
        study: view(-6, 42, 16.8, [0.5, 0.15]),
        head: view(-14, 32, 16.2, [0, 0.15]),
        web: view(0, 46, 18.8, [0.1, -0.15]),
        reach: view(-8, 30, 27, [0.35, 0.3]),
      };
    }

    upright() {
      const { W, H, bay } = this, o = bay.o;
      // looking up the bay from the south-west, centred in the space between the name and the words
      const top = this.boxes[0][3], room = this.boxes[2][1] - top, want = Math.max(1, 0.54 * room), away = 29.5 * clamp((0.3 * H) / want, 0.86, 1.24);
      const mid = [(bay.a[0] + bay.f[0]) / 2, (bay.a[1] + bay.f[1]) / 2];
      const view = (heading, pitch, dist, shift, centre) => {
        const v = { heading, pitch, dist, shift, lens: [0, 0] };
        Object.assign(o, v);
        bay.camera(0);
        v.lens = [0, (bay.project(centre[0], centre[1], 0)[1] - (top + room / 2) / H) * 2];
        return v;
      };
      return {
        lang: view(42, 43, away, [-0.05, 0.54], mid),
        sail: view(46, 41, away * 0.86, [-0.1, 0.95], mid),
        code: view(42, 70, away * 1.04, [0.55, 0], mid),
        study: view(42, 52, away, [0.55, 0], mid),
        head: view(-10, 38, away * 0.94, [0, 0], [0, 0]),
        web: view(0, 58, Math.max(away, (12.5 * H) / W / 0.4617), [this.left ? -0.25 : 0.35, 0], [0, 0]), // clear of the scale
        reach: view(34, 40, away * 1.5, [0, 0.5], mid),
      };
    }

    /** The camera between views, and what is left for the bay itself. */
    look() {
      const { form, views, bay } = this, e = {}, o = bay.o;
      let sum = 0;
      for (const n in form) sum += e[n] = soft(0, 1, form[n]);
      const over = Math.max(1, sum), rest = Math.max(0, 1 - sum), mix = (f) => { let v = f(views.lang) * rest; for (const n in e) if (e[n]) v += (f(views[n]) * e[n]) / over; return v; };
      for (const k of ["heading", "pitch", "dist"]) o[k] = mix((v) => v[k]);
      for (const k of ["shift", "lens"]) o[k] = [mix((v) => v[k][0]), mix((v) => v[k][1])];
      for (const n in FORM) bay.form[FORM[n]] = form[n];
      for (const n in e) e[n] /= over;
      return e;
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
      if (live) this.pace(dt);
      const since = (now - this.start) / 1000;
      const t = this.frozen ? this.opt.t : this.still ? 36 : 36 + since;
      const born = this.frozen ? this.opt.born ?? 99 : this.still ? 99 : since - 0.25;
      const ease = (s) => (live ? 1 - Math.exp(-dt / s) : 1);

      // the scroll sets a form and breaks it again; halfway between two parts there is only the cloud
      const { ask, bay, form, parts } = this, i = Math.round(parts.s), part = this.names[i], set = 1 - soft(0.28, 0.5, Math.abs(parts.s - i));
      const step = live ? dt / CHANGE : 1, full = this.opt.form ?? 1;
      for (const n in form) form[n] += clamp((n === part ? (this.still ? 1 : set) * full : 0) - form[n], -step, step);
      const flat = form.head + form.web < 0.02; // the receiver reads the bay, not a graph or an island
      const asked = this.probe && flat ? "probe" : part;
      for (const n in ask) ask[n] += ((n === asked ? (n === "probe" ? 1 : soft(0.7, 1, form[n])) : 0) - ask[n]) * ease(0.42);
      const aim = (flat && this.probe) || bay.club, g = ease(0.16);
      this.at = [this.at[0] + (aim[0] - this.at[0]) * g, this.at[1] + (aim[1] - this.at[1]) * g];
      const near = (this.near = this.look());
      bay.hold = Math.max((this.frozen ? this.opt.hold ?? gather(t) : this.still ? 0.72 : gather(t)) * near.lang, form.sail);
      bay.thin = near.reach;

      const dense = clamp(Math.sqrt((this.W * this.H) / 1296000), 0.72, 1); // points lie closer together on a small screen
      bay.o.amb = 0.38 * dense;
      bay.o.gain = 3 * dense;
      bay.here = [this.at[0], this.at[1], ask.probe];
      bay.draw(t, this.D * Math.max(1, Math.min(this.W / 1440, this.H / 900)), born);
      this.answer(t, born, ease(0.42));
      this.trace(this.still && !this.frozen ? 40 : t, ease(0.5));
      if (Math.floor(now / 250) !== this.second) { this.second = Math.floor(now / 250); this.write(); }
      this.ready = true;
    }

    /** Under 24 frames a second for two seconds: first the glow goes, then the fine pixels. */
    pace(dt) {
      this.slow = dt > 1 / 24 ? this.slow + dt : Math.max(0, this.slow - dt);
      if (this.slow < 2) return;
      this.slow = 0;
      if (this.bay.o.halo) this.bay.o.halo = 0;
      else if (this.cap > 1) { this.cap = 1; this.resize(); }
    }

    /* ---- marks on the field */

    px(p, z = 0) { const s = this.bay.project(p[0], p[1], z); return [s[0] * this.W, s[1] * this.H]; }

    path(points, alpha, dash = []) {
      const { ctx } = this;
      ctx.beginPath();
      points.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.setLineDash(dash);
      ctx.strokeStyle = ink(alpha);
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
      ctx.font = this.face;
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

    /** Where a light is: on its cape, flat on the map, beside its own signal, or small on the island. */
    light(k, height) {
      const { bay, near } = this, p = bay[k], island = bay.isl(...p), sign = [this.tall ? -2.4 : -4.9, CHANNEL[k]];
      const keep = 1 - near.head - near.web, z = (height * bay.o.lift * Math.max(0, keep - near.code - near.study)) / 1852;
      return this.px([0, 1].map((i) => p[i] * keep + sign[i] * near.head + island[i] * near.web), z);
    }

    answer(t, born, ease) {
      const { ctx, bay, ask, near, W, H, D } = this, notes = [];
      ctx.setTransform(D, 0, 0, D, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 1;
      const up = { a: clamp((born - 0.2) / 1.6, 0, 1), f: clamp((born - 6) / 1.5, 0, 1) };
      const lights = { a: this.light("a", 29), f: this.light("f", 210) };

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
      if (ask.code > 0.01 && !(this.still && !this.frozen)) {
        // the row being read, by its latitude
        const y = 5.9 - mod(t * 0.55, 11.8), out = 7.2 * Math.sqrt(Math.max(0, 1 - ((y - 0.55) / 5.7) ** 2));
        let x = 0.35 + out, p = this.px([x, y]);
        while (x > -5 && p[0] > W - 104) p = this.px([(x -= 0.1), y]);
        notes.push([this.degrees(bay.toLL(0, y)[0], 2, "N", "S"), ask.code * soft(0.4, 2.6, out), [[p[0] + 44, p[1]]]]);
      }
      if (ask.study > 0.01) {
        // one wavelength, crest to crest, carried outwards by the wave
        const go = this.still && !this.frozen ? 0.5 : mod(0.25 + (t * 0.9) / TAU, 1), way = this.tall ? 2.05 : 4.95, on = (d) => this.px([bay.a[0] + Math.sin(way) * d, bay.a[1] + Math.cos(way) * d]);
        const alpha = ask.study * Math.sin(go * Math.PI), a = on(1 + go), b = on(2 + go), L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(a[1] - b[1]) / L, (b[0] - a[0]) / L];
        this.path([a, b], alpha * 0.55);
        for (const e of [a, b]) this.path([[e[0] - n[0] * 5, e[1] - n[1] * 5], [e[0] + n[0] * 5, e[1] + n[1] * 5]], alpha * 0.8);
        notes.push(["λ = 1 M", alpha, [18, -18].map((d) => [(a[0] + b[0]) / 2 + n[0] * d, (a[1] + b[1]) / 2 + n[1] * d])]);
      }
      if (ask.web > 0.01) {
        const s = this.px(bay.isl(...bay.club)), e = this.px(bay.isl(...bay.palma)), L = Math.hypot(e[0] - s[0], e[1] - s[1]), on = (f) => [s[0] + (e[0] - s[0]) * f, s[1] + (e[1] - s[1]) * f];
        this.path([on(11 / L), on(1 - 12 / L)], ask.web * 0.5);
        this.cross(s, ask.web * 0.8);
        this.lamp(e, 1, ask.web);
        notes.push([TO_PALMA.replace(".", this.dec), ask.web, [0.5, 0.42, 0.58, 0.34].map(on)]);
      }

      const steady = this.still && !this.frozen;
      this.lamp(lights.a, steady ? 1 : Bay.occ(t), up.a);
      this.lamp(lights.f, steady ? 0.5 : Math.min(1, Bay.fla(t) * 1.6), up.f);

      // lines and lamps die out before they reach the words
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.shadowColor = ctx.fillStyle = "#000";
      ctx.shadowBlur = 30 * D;
      for (const b of this.boxes) ctx.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
      ctx.restore();

      const taken = [], known = Math.max(bay.hold, near.code, near.study, near.head);
      const veil = (1 - soft(0, 0.3, near.web)) * Math.abs(1 - 2 * near.head) * soft(0.55, 0.95, known); // a cloud has no names in it
      for (const k of ["a", "f"]) {
        const el = this.labs[k], w = (el.w = el.w || el.offsetWidth), x = lights[k][0] + 13, y = lights[k][1] - 21, ok = this.free(x - 5, y, w, 20);
        this.shown[k] += (ok - this.shown[k]) * ease;
        el.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`;
        el.style.opacity = (up[k] * this.shown[k] * veil).toFixed(3);
        if (ok) taken.push([x - 5, y, x + w - 5, y + 20]);
      }
      notes.forEach((n) => this.note(...n, taken));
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
      this.gl.style.cursor = this.form.head + this.form.web < 0.02 ? "" : "default"; // nothing to receive there
    }

    /* ---- being asked */

    /** The page has moved: the receiver is put down until the pointer moves again. */
    touch() {
      if (Math.abs(this.parts.s - this.was) > 0.02) { this.was = this.parts.s; this.probe = null; }
      this.touched = performance.now();
      this.wake();
    }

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
      add(this.gl, "pointermove", (ev) => { if (ev.pointerType !== "touch") place(ev, 9000); });
      add(this.gl, "click", (ev) => place(ev, 6000)); // a tap; a finger that scrolls asks nothing
      add(this.gl, "pointerleave", (ev) => { if (ev.pointerType === "mouse") { this.probe = null; this.wake(); } });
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
