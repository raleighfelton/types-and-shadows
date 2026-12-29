// Fails the build if Scripture from a translation that is not public domain
// (NET, LEB, or anything added later) appears in generated page output.
// Licensed text may only be shown in the interactive reader, by its terms.
//
// Checks every verse of the curated passages plus a sample across the whole
// Bible, against every file Next wrote for the app routes.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const PUBLIC_DOMAIN = new Set(["KJV", "BSB", "ASV", "YLT", "Darby", "NHEB", "Geneva1599", "Webster", "Rotherham", "BBE"]);
const textDir = join(root, "public", "data", "text");
const outDir = join(root, ".next", "server", "app");

const norm = (s) =>
  s
    .replace(/<[^>]+>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, " ")
    .toLowerCase()
    .trim();

function walk(dir, out = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(html|rsc|body|txt|xml|json)$/.test(f)) out.push(p);
  }
  return out;
}

if (!existsSync(outDir)) {
  console.error("check-licensed-text: no build output at .next/server/app");
  process.exit(1);
}
const files = walk(outDir).map((p) => ({ p, text: norm(readFileSync(p, "utf8")) }));

const { books } = JSON.parse(readFileSync(join(root, "public", "data", "books.json"), "utf8"));
const bookIndex = new Map(books.map((b, i) => [b.osis, i]));

// Verses in the curated passages: the ones a page would most plausibly quote.
const curated = new Set();
for (const file of ["typology.json", "prophecies.json"]) {
  const { entries } = JSON.parse(readFileSync(join(root, "src", "data", file), "utf8"));
  for (const e of entries) {
    for (const ref of [...e.shadow, ...e.substance, e.anchor]) {
      const m = /^(\w+) (\d+):(\d+)(?:-(\d+))?$/.exec(ref);
      const b = bookIndex.get(m[1]);
      for (let v = +m[3]; v <= +(m[4] ?? m[3]); v++) curated.add(`${b}/${+m[2] - 1}/${v - 1}`);
    }
  }
}

const translations = existsSync(textDir) ? readdirSync(textDir).filter((t) => !PUBLIC_DOMAIN.has(t)) : [];
const kjv = (b) => JSON.parse(readFileSync(join(textDir, "KJV", `${b}.json`), "utf8"));
let hits = 0;
let checked = 0;
for (const t of translations) {
  for (let b = 0; b < books.length; b++) {
    const path = join(textDir, t, `${b}.json`);
    if (!existsSync(path)) continue;
    const text = JSON.parse(readFileSync(path, "utf8"));
    const pd = kjv(b);
    text.forEach((ch, ci) =>
      ch.forEach((verse, vi) => {
        const key = `${b}/${ci}/${vi}`;
        // Every curated verse, and one in forty elsewhere.
        if (!curated.has(key) && (ci * 31 + vi) % 40 !== 0) return;
        const v = norm(verse);
        if (v.length < 40 || v === norm(pd[ci]?.[vi] ?? "")) return;
        checked++;
        for (const f of files) {
          if (f.text.includes(v)) {
            hits++;
            console.error(`${t} text in ${f.p.slice(root.length + 1)}: ${books[b].osis} ${ci + 1}:${vi + 1}`);
            break;
          }
        }
      }),
    );
  }
}
if (hits) {
  console.error(`check-licensed-text: ${hits} licensed verse(s) found in generated pages. Only public-domain text may appear there.`);
  process.exit(1);
}
console.log(`check-licensed-text: ${translations.join(", ") || "no licensed translations"}; ${checked} verses checked against ${files.length} files, none found.`);
