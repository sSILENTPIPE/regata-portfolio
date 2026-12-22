/**
 * Keyboard, mouse and touch. The original's keys, and its click or drag on the water to steer there. A finger does the same
 * with a tap; when it is drawn over the water it is a hand on the helm: sideways the tiller, up and down the sheet. And for
 * two thumbs there are four buttons, each of them one of the keys: `data-hold` says which.
 */
import { clamp } from "./height";

export interface Asked {
  /** A place on the picture. `first`: just pressed; if not, a mouse is being drawn along. */
  point(x: number, y: number, first: boolean): void;
  /** A mouse passes over a place. Says whether there is something to press. */
  over(x: number, y: number): boolean;
  /** A hand on helm or sheet: no automatic helm. */
  hand(): void;
  /** A letter, a digit, "enter" or "escape". Says whether it meant anything. */
  key(name: string): boolean;
}

const HELM: Record<string, [axis: "rudder" | "sheet", way: -1 | 1]> = {
  KeyW: ["sheet", 1], ArrowUp: ["sheet", 1], KeyS: ["sheet", -1], ArrowDown: ["sheet", -1],
  KeyA: ["rudder", -1], ArrowLeft: ["rudder", -1], KeyD: ["rudder", 1], ArrowRight: ["rudder", 1],
};
const REACH = 58; // pixels from the middle of the cross to its end

export class Controls {
  /** Pressed with a mouse and not let go yet. */
  dragging = false;
  private readonly keys = new Set<string>();
  private finger: { id: number; x: number; y: number; dx: number; dy: number; moved: boolean } | null = null;
  private readonly off = new AbortController();

  constructor(private readonly canvas: HTMLElement, private readonly cross: HTMLElement, private readonly hands: HTMLElement[], private readonly asked: Asked) {
    const { signal } = this.off, on = <K extends keyof WindowEventMap>(type: K, f: (e: WindowEventMap[K]) => void) => addEventListener(type, f, { signal });
    on("keydown", (e) => this.down(e));
    on("keyup", (e) => this.keys.delete(e.code));
    on("blur", () => this.release());
    on("pointermove", (e) => this.move(e));
    for (const type of ["pointerup", "pointercancel"] as const) on(type, (e) => this.up(e));
    canvas.addEventListener("pointerdown", (e) => this.press(e), { signal });
    canvas.addEventListener("contextmenu", (e) => { if (this.finger) e.preventDefault(); }, { signal }); // a finger that rests
    for (const button of hands) {
      const code = button.dataset.hold!, loose = () => { this.keys.delete(code); button.classList.remove("on"); };
      button.addEventListener("pointerdown", (e) => {
        if (e.button) return;
        button.setPointerCapture(e.pointerId); // a thumb that slips off is still holding
        button.classList.add("on");
        this.take(code);
      }, { signal });
      for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) button.addEventListener(type, loose, { signal });
      button.addEventListener("contextmenu", (e) => e.preventDefault(), { signal });
      // pressed without a finger, by a keyboard or a screen reader: a short pull
      button.addEventListener("click", (e) => { if (!e.detail) { this.take(code); setTimeout(loose, 500); } }, { signal });
    }
  }

  /** −1 to 1 each: the sheet let out or hauled in, the bow to port or to starboard. */
  get helm() {
    const { finger, keys } = this, held = (axis: string) => { let v = 0; for (const code of keys) if (HELM[code][0] === axis) v += HELM[code][1]; return clamp(v, -1, 1); };
    const part = (v = 0) => (finger?.moved ? clamp(Math.sign(v) * Math.max(0, Math.abs(v) - 7) / (REACH - 7), -1, 1) : 0);
    return { rudder: clamp(held("rudder") + part(finger?.dx), -1, 1), sheet: clamp(held("sheet") - part(finger?.dy), -1, 1) };
  }

  release() {
    this.keys.clear();
    this.hands.forEach((button) => button.classList.remove("on"));
    this.dragging = false;
    this.finger = null;
    this.cross.classList.remove("on");
  }

  private take(code: string) {
    this.asked.key("helm");
    this.keys.add(code);
    if (HELM[code][0] === "rudder" || HELM[code][1] < 0) this.asked.hand(); // hauling in leaves the automatic helm on
  }

  private down(e: KeyboardEvent) {
    const at = e.target instanceof Element ? e.target : null;
    if (e.ctrlKey || e.metaKey || e.altKey || at?.closest("input, textarea, select, [contenteditable]")) return;
    if (HELM[e.code]) {
      if (e.code.startsWith("Arrow")) e.preventDefault(); // the page does not scroll under the game
      if (!e.repeat) this.take(e.code);
      return;
    }
    // Enter and space belong to a word that has the focus
    const enter = e.code === "Enter" || e.code === "NumpadEnter" || e.code === "Space";
    if (e.repeat || (enter && at?.closest("a, button"))) return;
    const name = enter ? "enter" : e.code === "Escape" ? "escape" : /^(Digit|Numpad)\d$/.test(e.code) ? e.code.slice(-1) : /^[a-z]$/i.test(e.key) ? e.key.toLowerCase() : e.code.startsWith("Key") ? e.code[3].toLowerCase() : "";
    if (name && this.asked.key(name)) e.preventDefault();
  }

  private at(e: PointerEvent): [number, number] {
    const b = this.canvas.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top];
  }

  private press(e: PointerEvent) {
    if (e.button || this.finger) return;
    const [x, y] = this.at(e);
    if (e.pointerType === "touch") this.finger = { id: e.pointerId, x, y, dx: 0, dy: 0, moved: false };
    else {
      this.dragging = true;
      this.asked.point(x, y, true);
    }
  }

  private move(e: PointerEvent) {
    const { finger, canvas, cross } = this, [x, y] = this.at(e);
    if (finger) {
      if (e.pointerId !== finger.id) return;
      finger.dx = x - finger.x;
      finger.dy = y - finger.y;
      if (!finger.moved && Math.hypot(finger.dx, finger.dy) > 9) {
        finger.moved = true;
        this.asked.key("helm");
        this.asked.hand();
        cross.classList.add("on");
      }
      const far = Math.max(1, Math.hypot(finger.dx, finger.dy) / REACH);
      cross.style.transform = `translate(${finger.x}px, ${finger.y}px)`;
      (cross.lastElementChild as HTMLElement).style.transform = `translate(${finger.dx / far}px, ${finger.dy / far}px)`;
    } else if (this.dragging) this.asked.point(x, y, false);
    else if (e.pointerType !== "touch" && e.target === canvas) canvas.classList.toggle("on", this.asked.over(x, y));
  }

  private up(e: PointerEvent) {
    const { finger } = this;
    if (finger ? e.pointerId !== finger.id : !this.dragging) return;
    if (finger && !finger.moved && e.type === "pointerup") this.asked.point(finger.x, finger.y, true);
    this.dragging = false;
    this.finger = null;
    this.cross.classList.remove("on");
  }

  stop() {
    this.off.abort();
    this.release();
  }
}
