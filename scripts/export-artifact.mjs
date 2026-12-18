// Post-processes the static export in out/ so every asset URL is relative to the file that uses it.
import { readdirSync, readFileSync, writeFileSync, statSync, renameSync, rmSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = "out";
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const SEARCH =
  "An interactive 3D portfolio where you sail a small dinghy around a stylized Mediterranean cove. Steer with the keyboard or by dragging on the water; five buoys open sections on client work, how the work is done, a lab bench and contact details. Includes a scroll-based reading mode and a nautical chart. Similar to a sailing game or explorable web experience.";

for (const f of walk(root)) {
  let s = readFileSync(f, "utf8");
  const before = s;
  if (f.endsWith(".html")) {
    const depth = f.split("/").length - 2; // out/index.html → 0, out/legal/x.html → 1
    const up = depth ? "../".repeat(depth) : "./";
    s = s.replaceAll("/__REL__/_next/", `${up}assets/`).replaceAll('\\"p\\":\\"/__REL__\\"', `\\"p\\":\\"${depth ? ".." : "."}\\"`).replaceAll('"/icon.svg', `"${up}icon.svg`);
    if (depth === 0 && !s.includes('name="claude:search"'))
      s = s.replace("</title>", `</title><meta name="claude:search" content="${SEARCH}"/>`);
  } else if (f.endsWith(".css")) {
    s = s.replaceAll("/__REL__/_next/static/media/", "../media/");
  } else if (f.endsWith(".js")) {
    // webpack public path for lazy chunks: relative to the document (index.html sits at the root)
    s = s.replaceAll("/__REL__/_next/", "./assets/");
  }
  if (s !== before) writeFileSync(f, s);
}
// The artifact host reserves names starting with "_": serve Next's _next/ folder as assets/
// and drop files the app router never requests (pages-router manifests and chunks, RSC .txt payloads).
renameSync(join(root, "_next"), join(root, "assets"));
for (const f of walk(root)) {
  const rel = f.slice(root.length + 1);
  if (/\/chunks\/main-(?!app)[^/]+\.js$/.test(f) || f.endsWith(".txt") || rel === "404.html" || rel.split("/").some((seg) => seg.startsWith("_"))) rmSync(f);
}
for (const d of ["assets/static/chunks/pages", "assets/static/chunks/app/_not-found"]) if (existsSync(join(root, d))) rmSync(join(root, d), { recursive: true });
const left = walk(root).filter((f) => readFileSync(f, "latin1").includes("_next/"));
if (left.length) console.warn("still referencing _next/:", left);
console.log("artifact export ready in out/");
