// Finishes the static export in out/, so that it works from any folder: every asset address becomes relative to the file
// that uses it. 404.html is the exception. It answers at any depth, so its addresses start at the root of the site, and it
// keeps no script but the one that settles the language.
import { readdirSync, readFileSync, writeFileSync, statSync, renameSync, rmSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = "out";
const site = new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://isma.page").pathname.replace(/\/?$/, "/");
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));

for (const f of walk(root)) {
  if (!/\.(html|css|js)$/.test(f)) continue;
  let s = readFileSync(f, "utf8");
  const before = s;
  if (f.endsWith(".html")) {
    const lost = f === join(root, "404.html");
    const depth = f.split("/").length - 2; // out/index.html → 0, out/legal/x.html → 1
    const up = lost ? site : depth ? "../".repeat(depth) : "./";
    if (lost) s = s.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, (tag) => (tag.includes('classList.add("js")') ? tag : "")).replace(/<link\b[^>]*as="script"[^>]*>/g, "");
    s = s.replaceAll("/__REL__/_next/", `${up}assets/`).replaceAll('\\"p\\":\\"/__REL__\\"', `\\"p\\":\\"${depth ? ".." : "."}\\"`).replaceAll('"/icon.svg', `"${up}icon.svg`);
  } else if (f.endsWith(".css")) {
    s = s.replaceAll("/__REL__/_next/static/media/", "../media/");
  } else {
    // lazy chunks and maps: relative to the document (index.html sits at the root)
    s = s.replaceAll("/__REL__/_next/", "./assets/");
  }
  if (s !== before) writeFileSync(f, s);
}
// Some hosts reserve names that start with "_": Next's _next/ folder is served as assets/, and files that the app router
// never requests are dropped (chunks for the pages router, RSC payloads).
renameSync(join(root, "_next"), join(root, "assets"));
for (const f of walk(root)) {
  const rel = f.slice(root.length + 1);
  if (/\/chunks\/main-(?!app)[^/]+\.js$/.test(f) || f.endsWith(".txt") || rel.split("/").some((part) => part.startsWith("_"))) rmSync(f);
}
for (const d of ["assets/static/chunks/pages", "assets/static/chunks/app/_not-found"]) if (existsSync(join(root, d))) rmSync(join(root, d), { recursive: true });
const left = walk(root).filter((f) => /_next\/|__REL__/.test(readFileSync(f, "latin1")));
if (left.length) console.warn("still referencing _next/:", left);
console.log("static export ready in out/");
