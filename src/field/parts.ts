/**
 * How far the page has been scrolled, as a number: 0 the name, 1 languages … 7 contact, 1.5 halfway between two.
 *
 * The words of every part are in the page and the stylesheet holds them in place; this only lets them in and out. It writes
 * --a and --b (the first and the second line, 0 to 1) and `on` on each part; --n (the name, 0 to 1), --s and `data-at` on the
 * whole; and marks on the scale where the page is.
 */
export const soft = (a: number, b: number, x: number) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

export class Parts {
  s = 0;
  private readonly text: HTMLElement;
  private readonly list: HTMLElement[];
  private readonly keys: HTMLElement[];
  private step = 1; // pixels of scroll from one part to the next
  private size = 0;
  private edge = 0.45; // beyond this the stylesheet lets go of the words: they are gone by then
  private readonly calm = matchMedia("(prefers-reduced-motion: reduce)");
  private readonly sizes: ResizeObserver;
  private readonly off = new AbortController();

  /** `heard` runs whenever the page has moved. */
  constructor(private readonly page: HTMLElement, private readonly heard: () => void) {
    const text = (this.text = page.querySelector<HTMLElement>(".text")!);
    this.list = [...text.querySelectorAll<HTMLElement>("[data-part]")];
    this.keys = [...text.querySelectorAll<HTMLElement>(".scale a")];
    const { signal } = this.off;
    addEventListener("scroll", () => { if (this.size === text.offsetHeight) this.read(); }, { passive: true, signal }); // else the page has just changed size: measure first
    this.calm.addEventListener("change", () => this.read(), { signal });
    text.addEventListener("focusin", (event) => {
      // the keyboard can reach words that are not in sight yet
      const word = event.target as HTMLElement, i = this.list.indexOf(word.closest<HTMLElement>("[data-part]")!);
      if (i >= 0 && Math.abs(this.s - i) > 0.2 && word.matches(":focus-visible")) this.go(i);
    }, { signal });
    this.measure();
    // a turned phone, or a window drawn larger, stays in its part
    this.sizes = new ResizeObserver(() => { const s = this.s; this.measure(); if (Math.abs(this.s - s) > 0.02) this.go(s, "instant"); });
    this.sizes.observe(text);
    document.fonts.ready.then(() => { if (!signal.aborted) this.measure(); });
  }

  /** Room for the longest part, and every part's own height, so that they all end on the same line. After a change of language, too. */
  measure() {
    const tall = this.list.map((e) => (e.lastElementChild as HTMLElement | null)?.offsetHeight ?? 0), most = Math.max(...tall);
    this.text.style.setProperty("--rows", `${most}px`);
    this.list.forEach((e, i) => e.style.setProperty("--own", `${tall[i]}px`));
    this.size = this.text.offsetHeight;
    this.step = this.list[1].getBoundingClientRect().height;
    this.edge = 0.495 - most / 2 / this.step;
    this.read();
  }

  private read() {
    const { calm, edge, list, keys, page } = this;
    this.s = Math.max(0, Math.min(list.length - 1, scrollY / this.step));
    const now = Math.round(this.s);
    list.forEach((e, i) => {
      const d = this.s - i, far = Math.abs(d), whole = i === now ? 1 : 0;
      // words come and go with the scroll itself; the second line a little later than the first
      e.style.setProperty("--a", (calm.matches ? whole : 1 - soft(edge - 0.1, edge, far)).toFixed(3));
      e.style.setProperty("--b", (calm.matches ? whole : d < 0 ? 1 - soft(0.12, 0.3, far) : 1).toFixed(3));
      e.classList.toggle("on", far < edge);
      if (i === now) keys[i].setAttribute("aria-current", "true");
      else keys[i].removeAttribute("aria-current");
    });
    page.dataset.at = list[now].id;
    page.style.setProperty("--n", (calm.matches ? Number(now === 0) : 1 - soft(0.06, 0.3, this.s)).toFixed(3));
    page.style.setProperty("--s", (calm.matches ? now : this.s).toFixed(3));
    this.heard();
  }

  private go(s: number, behavior: ScrollBehavior = this.calm.matches ? "instant" : "smooth") {
    scrollTo({ top: s * this.step, behavior });
  }

  stop() {
    this.sizes.disconnect();
    this.off.abort();
  }
}
