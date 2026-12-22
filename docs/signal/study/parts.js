/*
 * How far the page has been scrolled, as a number: 0 the opening, 1 sailing … 6 contact, 1.5 halfway between two.
 * The words of every part are in the page and CSS holds them in place; this file only lets them in and out.
 *
 *   const parts = new Parts(screen, text, heard);   heard() runs whenever parts.s has moved
 *   parts.speak(text)                               same place, another language
 *   parts.go(i)                                     bring a part to the middle of its stretch
 *   parts.stop()
 */
(function () {
  "use strict";
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const soft = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

  class Parts {
    constructor(screen, text, heard = () => {}) {
      Object.assign(this, { screen, heard, s: 0, on: [] });
      const add = (e, type, fn) => { e.addEventListener(type, fn, { passive: true }); this.on.push(() => e.removeEventListener(type, fn)); };
      add(screen, "scroll", () => { if (this.size === this.text.offsetHeight) this.read(); }); // else the page has just changed size: measure first
      add(screen, "focusin", (ev) => {
        // the keyboard can reach words that are not in sight yet
        const i = this.list.indexOf(ev.target.closest("[data-part]"));
        if (i >= 0 && Math.abs(this.s - i) > 0.2 && ev.target.matches(":focus-visible")) this.go(i);
      });
      add(calm, "change", () => this.read());
      // a turned phone stays in its part
      this.sizes = new ResizeObserver(() => { const s = this.s; this.measure(); if (Math.abs(this.s - s) > 0.02) this.go(s, "instant"); });
      this.speak(text);
      document.fonts?.ready.then(() => this.measure());
    }

    speak(text) {
      this.text = text;
      this.list = [...text.querySelectorAll("[data-part]")];
      this.keys = [...text.querySelectorAll(".scale a")];
      this.measure();
      this.sizes.disconnect();
      [this.screen, text].forEach((e) => this.sizes.observe(e));
    }

    /** Room for the longest part, and where in the scroll each part has its middle. */
    measure() {
      if (!this.screen.clientHeight) return;
      const tall = Math.max(...this.list.map((e) => e.lastElementChild.offsetHeight));
      this.text.style.setProperty("--rows", `${tall}px`);
      this.size = this.text.offsetHeight;
      const held = getComputedStyle(this.list[0].lastElementChild), top = held.position === "sticky" ? parseFloat(held.top) : this.screen.clientHeight / 2;
      this.mid = this.list.map((e, i) => (i ? e.offsetTop - top + (e.offsetHeight - e.lastElementChild.offsetHeight) / 2 : 0));
      this.mid[this.mid.length - 1] = this.screen.scrollHeight - this.screen.clientHeight; // the end of the page is the last part
      this.held = held.position === "sticky";
      this.edge = 0.495 - tall / 2 / (this.mid[2] - this.mid[1]); // beyond this CSS lets go of the words: they are gone by then
      this.read();
    }

    read() {
      const { mid, list, keys } = this, y = this.screen.scrollTop, last = mid.length - 1;
      let i = 0;
      while (i < last - 1 && y > mid[i + 1]) i++;
      this.s = Math.max(0, Math.min(last, i + (y - mid[i]) / (mid[i + 1] - mid[i])));
      const now = Math.round(this.s), next = Math.floor(this.s + (calm.matches ? 0.5 : this.edge)) + 1;
      list.forEach((e, n) => {
        const d = this.s - n, far = Math.abs(d);
        // words come and go with the scroll itself; the second line a little later than the first
        e.style.setProperty("--a", !this.held ? 1 : calm.matches ? +(n === now) : (1 - soft(this.edge - 0.1, this.edge, far)).toFixed(3));
        e.style.setProperty("--b", !this.held ? 1 : calm.matches ? +(n === now) : (d < 0 ? 1 - soft(0.12, 0.3, far) : 1).toFixed(3));
        e.classList.toggle("on", !this.held || far < this.edge);
        if (n === now) keys[n].setAttribute("aria-current", "true");
        else keys[n].removeAttribute("aria-current");
        keys[n].classList.toggle("next", n === next); // the scale names what comes next
      });
      this.text.style.setProperty("--s", (calm.matches ? now : this.s).toFixed(3));
      this.heard();
    }

    go(i, behavior = calm.matches ? "instant" : "smooth") { this.screen.scrollTo({ top: this.at(i), behavior }); }

    /** Pixels of scroll for any place between the parts. */
    at(s) { const i = Math.min(Math.floor(s), this.mid.length - 2); return this.mid[i] + (this.mid[i + 1] - this.mid[i]) * (s - i); }

    stop() { this.sizes.disconnect(); this.on.forEach((off) => off()); }
  }

  window.Parts = Parts;
})();
