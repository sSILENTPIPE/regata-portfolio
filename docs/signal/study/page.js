/* Language, scroll and field. Stills by address: ?lang=ar&s=2&t=45.2&hold=.8&form=.5&probe=4.2,1.6&born=4&clock=12:41:07 */
(async () => {
  const q = Object.fromEntries(new URLSearchParams(location.search));
  const num = (v) => (v === undefined ? undefined : Number(v));
  const screen = document.querySelector(".screen"), field = screen.querySelector(".field");
  const text = (lang) => screen.querySelector(`.text[lang=${lang}]`);
  const now = () => screen.querySelector(".text:not([hidden])");
  let readings = null;

  function speak(lang) {
    for (const t of screen.querySelectorAll(".text")) t.hidden = t !== text(lang);
    Object.assign(document.documentElement, { lang, dir: now().dir });
    field.querySelector("[data-gl]").setAttribute("aria-label", now().dataset.alt);
    parts.speak(now());
    readings?.speak(now(), now().dataset.dec);
  }

  screen.focus({ preventScroll: true }); // so that the space bar scrolls it; a document needs no such help
  const parts = (window.parts = new Parts(screen, now(), () => readings?.touch()));
  if (text(q.lang || "es")) speak(q.lang || "es");
  screen.addEventListener("click", (e) => {
    const lang = e.target.closest("[data-set]")?.dataset.set;
    if (!lang) return;
    speak(lang);
    now().querySelector(`[data-set=${lang}]`).focus({ preventScroll: true });
  });

  try {
    const meta = await (await fetch("bay.json")).json();
    const [map, island] = await Promise.all([loadBay("bay.png", meta), loadBay("island.png", meta.island)]);
    map.island = island;
    await document.fonts.ready;
    if (q.s) parts.go(num(q.s), "instant");
    readings = window.readings = new Readings(field, map, {
      parts, text: now(), dec: now().dataset.dec, clock: q.clock, still: q.still === "1",
      t: num(q.t), born: num(q.born), hold: num(q.hold), form: num(q.form), probe: q.probe?.split(",").map(Number),
    });
  } catch (err) {
    screen.classList.add("plain"); // no WebGL: the words, over a still of the same bay
    console.info(err.message);
  }
  window.ready = true;
})();
