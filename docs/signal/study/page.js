/* Language and rows. Stills by address: ?lang=ar&t=45.2&focus=sail&open=sail&probe=4.2,1.6&born=4&clock=12:41:07 */
(async () => {
  const q = Object.fromEntries(new URLSearchParams(location.search));
  const num = (v) => (v === undefined ? undefined : Number(v));
  const root = document.querySelector(".bay");
  const text = (lang) => root.querySelector(`.text[lang=${lang}]`);
  const now = () => root.querySelector(".text:not([hidden])");
  let readings = null;

  function open(row) {
    for (const r of root.querySelectorAll("[data-row]")) {
      r.classList.toggle("on", r === row);
      r.querySelector("dt button").setAttribute("aria-expanded", r === row);
    }
  }

  function speak(lang) {
    const kept = now().querySelector(".row.on")?.dataset.row;
    for (const t of root.querySelectorAll(".text")) t.hidden = t !== text(lang);
    Object.assign(root, { lang, dir: now().dir });
    root.querySelector("[data-gl]").setAttribute("aria-label", now().dataset.alt);
    open(kept ? now().querySelector(`[data-row=${kept}]`) : null);
    readings?.speak(now(), now().dataset.dec);
  }

  root.addEventListener("click", (e) => {
    const lang = e.target.closest("[data-set]")?.dataset.set;
    if (lang) {
      speak(lang);
      now().querySelector(`[data-set=${lang}]`).focus({ preventScroll: true });
    }
    const row = e.target.closest("dt button")?.closest("[data-row]");
    if (row) open(row.classList.contains("on") ? null : row);
  });

  if (text(q.lang || "es")) speak(q.lang || "es");
  if (q.open) open(now().querySelector(`[data-row=${q.open}]`));
  try {
    const map = await loadBay("bay.png", await (await fetch("bay.json")).json());
    await document.fonts.ready;
    readings = window.readings = new Readings(root, map, {
      text: now(), dec: now().dataset.dec, clock: q.clock, focus: q.focus, still: q.still === "1",
      t: num(q.t), born: num(q.born), probe: q.probe?.split(",").map(Number),
    });
  } catch (err) {
    root.classList.add("plain"); // no WebGL: the words, over a still of the same bay
    console.info(err.message);
  }
  window.ready = true;
})();
