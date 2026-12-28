// Fetches the NET Bible chapter by chapter from Bible.org's own API into
// .cache/NET.json in the same shape as the scrollmapper texts, so build-data
// can treat it like any other download. Permission to carry the full text in
// Types & Shadows was granted by Bible.org (David Austin, December 2026):
// show "(NET)" beside the text and link to netbible.org when online.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const CACHE = join(ROOT, ".cache");
const CHAPTERS = join(CACHE, "net");
mkdirSync(CHAPTERS, { recursive: true });
const books = JSON.parse(readFileSync(join(CACHE, "KJV.json"), "utf8")).books;
// Names the API accepts (it wants "Psalms", "Song of Solomon").
const API_NAME = (n) =>
  n.replace(/^III /, "3 ").replace(/^II /, "2 ").replace(/^I /, "1 ").replace(/^Revelation of John$/, "Revelation").replace(/^Song of Solomon$/, "Song of Songs");

async function chapter(bookName, c) {
  const file = join(CHAPTERS, `${bookName.replace(/\s/g, "_")}.${c}.json`);
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const url = `https://labs.bible.org/api/?passage=${encodeURIComponent(`${API_NAME(bookName)} ${c}`)}&type=json`;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(String(r.status));
      const data = await r.json();
      if (!Array.isArray(data) || data.length === 0) throw new Error("empty");
      writeFileSync(file, JSON.stringify(data));
      return data;
    } catch (e) {
      await new Promise((f) => setTimeout(f, 800 * (attempt + 1)));
      if (attempt === 4) throw new Error(`${bookName} ${c}: ${e.message}`);
    }
  }
}

// The API wraps disputed passages in [[ ]] and marks speaker headings and
// some OT quotations with <b>; neither belongs in the verse text.
const clean = (t) => t.replace(/\[\[|\]\]/g, "").replace(/<\/?b>/g, "").replace(/\s+/g, " ").trim();
const out = [];
let done = 0;
for (const b of books) {
  const chapters = [];
  const jobs = b.chapters.map((ch, i) => chapter(b.name, i + 1).then((d) => (chapters[i] = d)));
  await Promise.all(jobs);
  out.push({
    name: b.name,
    chapters: chapters.map((d, i) => ({
      chapter: i + 1,
      verses: d.map((v) => ({ verse: Number(v.verse), text: clean(v.text) })),
    })),
  });
  done += b.chapters.length;
  process.stdout.write(`\r${b.name}: ${done} chapters`);
}
writeFileSync(join(CACHE, "NET.json"), JSON.stringify({ translation: "NET", books: out }));
console.log(`\nwrote .cache/NET.json (${out.length} books)`);
