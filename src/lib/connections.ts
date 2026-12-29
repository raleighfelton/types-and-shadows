// Data behind the server-rendered content pages (/types, /prophecies, /books).
// Everything comes from the curated JSON and from public-domain Bible text read
// from disk at build time, so the pages are plain HTML with no model in the loop.
import { type Canon, type Passage, fromIndex, refId, translationInfo } from "@/lib/bible";
import { clip, loadCanonFrom, readData } from "@/og/data";
import { COLLECTIONS, type Collection, type Entry, THEMES, resolveEntries, resolveProphecies, tiersOf } from "@/lib/typology";

/** The one translation quoted on generated pages. It must be public domain:
 *  licensed text (NET, LEB) stays in the interactive reader. */
export const PAGE_TRANSLATION = "KJV";
{
  const t = translationInfo(PAGE_TRANSLATION);
  if (t?.license && t.license !== "public-domain") throw new Error(`${PAGE_TRANSLATION} is not public domain`);
}

/** One Old Testament to New Testament connection. A type and a prophecy that
 *  share the anchor verse are the same connection, so they make one page. */
export type Connection = {
  /** The type, or the prophecy when no type shares its anchor. */
  entry: Entry;
  /** The other collection's entry with the same anchor, if any. */
  twin?: Entry;
  /** Both entries, primary first. */
  all: Entry[];
  path: string;
  shadow: Passage[];
  substance: Passage[];
  anchor: Passage;
};

export const loadCanon = () => loadCanonFrom();

function unique(ps: Passage[]) {
  const seen = new Set<string>();
  return ps.filter((p) => !seen.has(p.label) && seen.add(p.label));
}

let cached: { canon: Canon; list: Connection[] } | null = null;
export function connections(canon: Canon): Connection[] {
  if (cached?.canon === canon) return cached.list;
  const types = resolveEntries(canon);
  const prophecies = resolveProphecies(canon);
  const byAnchor = new Map(prophecies.map((p) => [p.anchor.label, p]));
  const merged = new Set<string>();
  const list: Connection[] = types.map((e) => {
    const twin = byAnchor.get(e.anchor.label);
    if (twin) merged.add(twin.id);
    const all = twin ? [e, twin] : [e];
    return {
      entry: e,
      twin,
      all,
      path: `/types/${e.id}`,
      shadow: unique(all.flatMap((x) => x.shadow)),
      substance: unique(all.flatMap((x) => x.substance)),
      anchor: e.anchor,
    };
  });
  for (const p of prophecies) {
    if (merged.has(p.id)) continue;
    list.push({ entry: p, all: [p], path: `/prophecies/${p.id}`, shadow: p.shadow, substance: p.substance, anchor: p.anchor });
  }
  cached = { canon, list };
  return list;
}

/** The connection for an entry id in a collection, or the type page a merged prophecy belongs to. */
export function connectionFor(canon: Canon, collection: Collection, id: string): Connection | undefined {
  return connections(canon).find((c) => c.all.some((e) => e.collection === collection && e.id === id));
}

/** Ids that have their own page in a collection (merged prophecies redirect to the type). */
export function ownIds(canon: Canon, collection: Collection): string[] {
  return connections(canon)
    .filter((c) => c.entry.collection === collection)
    .map((c) => c.entry.id);
}

/** Connections whose Old Testament side (shadow) or New Testament side (substance) is in a book. */
export function inBook(canon: Canon, book: number): Connection[] {
  const b = canon.books[book];
  const side = (c: Connection) => (b.nt ? c.substance : c.shadow);
  return connections(canon).filter((c) => side(c).some((p) => p.ref.book === book));
}

export type BookGuide = { book: number; slug: string; name: string; nt: boolean; count: number };

export function bookSlug(canon: Canon, book: number) {
  return canon.books[book].name.toLowerCase().replace(/\s+/g, "-");
}
export function bookBySlug(canon: Canon, slug: string): number {
  return canon.books.findIndex((_, i) => bookSlug(canon, i) === slug);
}

/** Every book that supplies a shadow or a substance, with its count. */
export function bookGuides(canon: Canon): BookGuide[] {
  return canon.books
    .map((b, i) => ({ book: i, slug: bookSlug(canon, i), name: b.name, nt: b.nt, count: inBook(canon, i).length }))
    .filter((g) => g.count > 0);
}

export type Verse = { n: number; text: string; id: string };

/** The verses of a passage in the page translation, from the generated text files. */
export async function verses(canon: Canon, p: Passage): Promise<Verse[]> {
  const out: Verse[] = [];
  for (let i = p.from; i <= p.to; i++) {
    const r = fromIndex(canon, i);
    const book = await readData<string[][]>(`text/${PAGE_TRANSLATION}/${r.book}.json`);
    const text = book[r.chapter - 1]?.[r.verse - 1];
    if (text) out.push({ n: r.verse, text, id: refId(canon, i) });
  }
  return out;
}

/** "Numbers 21" for a passage. */
export function chapterLabel(canon: Canon, p: Passage) {
  return `${canon.books[p.ref.book].name} ${p.ref.chapter}`;
}

/** The page's H1: the connection and the two chapters it joins. */
export function heading(canon: Canon, c: Connection) {
  return `${c.entry.title}: ${chapterLabel(canon, c.shadow[0])} and ${chapterLabel(canon, c.anchor)}`;
}

/** The two-sentence answer at the top of the page, from the entry's own note. */
export function answer(c: Connection) {
  const kind = c.entry.collection === "types" ? "connection" : "fulfilment";
  return `${c.entry.note} The ${kind} runs from ${c.shadow[0].label} to ${c.substance[0].label}, and ${c.anchor.label} is the verse where the New Testament draws it.`;
}

export const description = (c: Connection) => clip(`${c.entry.note} (${c.shadow[0].label} → ${c.anchor.label})`, 200);

export function themeLabel(e: Entry) {
  return THEMES[e.theme].label;
}
export function tierOf(e: Entry) {
  return tiersOf(e.collection)[e.tier];
}
export function kicker(c: Connection) {
  return c.all.map((e) => COLLECTIONS[e.collection].kicker).join(" · ");
}

export type Faq = { q: string; a: string };

/** Questions a reader asks of a connection, answered only from the data. */
export function faqs(canon: Canon, c: Connection): Faq[] {
  const e = c.entry;
  const nt = canon.books[c.anchor.ref.book].name;
  const list: Faq[] = [
    {
      q: `Where does the New Testament connect ${c.shadow[0].label} to Christ?`,
      a: `In ${c.anchor.label}. ${e.note}${c.substance.length > 1 ? ` The same connection appears in ${c.substance.map((p) => p.label).join(", ")}.` : ""}`,
    },
    {
      q: e.collection === "types" ? `Is "${e.title}" a type the Bible itself names?` : `Does the New Testament say ${c.shadow[0].label} was fulfilled?`,
      a: `${tierOf(e).label}: ${tierOf(e).description}${e.word ? ` The word used is ${e.word}.` : ""}`,
    },
    {
      q: `Which Old Testament passage is the ${e.collection === "types" ? "shadow" : "promise"}?`,
      a: `${c.shadow.map((p) => p.label).join(" and ")}. ${nt} ${c.anchor.ref.chapter} is where the New Testament takes it up.`,
    },
  ];
  if (c.twin) {
    list.push({
      q: `Is this a type or a prophecy?`,
      a: `Both. It is listed among the types as "${c.all.find((x) => x.collection === "types")!.title}" and among the prophecies as "${c.all.find((x) => x.collection === "prophecies")!.title}", because the New Testament both quotes the passage as fulfilled and treats it as a figure.`,
    });
  }
  return list;
}

/** Neighbours in the same collection order. */
export function neighbours(canon: Canon, c: Connection) {
  const list = connections(canon).filter((x) => x.entry.collection === c.entry.collection);
  const i = list.indexOf(c);
  return { prev: list[i - 1], next: list[i + 1] };
}

/** Where the connection opens on the interactive map. */
export const mapHash = (e: Entry) => `/#${COLLECTIONS[e.collection].hash}/${e.id}`;
export const verseHash = (v: Verse) => `/#${v.id}`;
