import data from "@/data/typology.json";
import pdata from "@/data/prophecies.json";
import { type Canon, type Passage, parsePassage } from "./bible";

/** The two curated collections, in the same shape. */
export type Collection = "types" | "prophecies";

export type TierId = keyof typeof data.tiers | keyof typeof pdata.tiers;
export type ThemeId = keyof typeof data.themes | keyof typeof pdata.themes;

export type Entry = {
  id: string;
  title: string;
  collection: Collection;
  tier: TierId;
  theme: ThemeId;
  word?: string;
  note: string;
  shadow: Passage[];
  substance: Passage[];
  anchor: Passage;
};

type Tier = { label: string; description: string };

/** Themes of both collections (their ids do not overlap). */
export const THEMES = { ...data.themes, ...pdata.themes } as Record<ThemeId, { label: string; color: string }>;
/** Tiers of the types; prophecies have their own (see tiersOf). */
export const TIERS = data.tiers as Record<string, Tier>;
const PROPHECY_TIERS = pdata.tiers as Record<string, Tier>;

export const COLLECTIONS: Record<
  Collection,
  { label: string; one: string; kicker: string; left: string; right: string; hash: string; motto: string; mottoRef: string; intro: string; highlighted: string }
> = {
  types: {
    label: "Types & Shadows",
    one: "type",
    kicker: "Type & shadow",
    left: "Shadow",
    right: "Substance",
    hash: "type",
    motto: "Col 2:17",
    mottoRef: "Colossians 2:17",
    intro:
      "Each colored arc is a connection the New Testament makes itself. Nothing is here on tradition or inference alone: every entry points to the verse that states it.",
    highlighted: "Highlighted: the New Testament words that make this connection.",
  },
  prophecies: {
    label: "Prophecies",
    one: "prophecy",
    kicker: "Prophecy",
    left: "Promise",
    right: "Fulfilled",
    hash: "prophecy",
    motto: "Luke 24:27",
    mottoRef: "Luke 24:27",
    intro:
      "Only what the New Testament says was fulfilled in Christ, or quotes and applies to him. Nothing rests on a reading of the Old Testament alone: every entry points to the verse that makes the claim.",
    highlighted: "Highlighted: the New Testament words that claim the fulfilment.",
  },
};

export function themesOf(c: Collection): ThemeId[] {
  return Object.keys(c === "types" ? data.themes : pdata.themes) as ThemeId[];
}
export function tiersOf(c: Collection): Record<string, Tier> {
  return c === "types" ? TIERS : PROPHECY_TIERS;
}

function resolve(canon: Canon, collection: Collection, list: typeof data.entries): Entry[] {
  return list.map((e) => ({
    ...e,
    collection,
    tier: e.tier as TierId,
    theme: e.theme as ThemeId,
    shadow: e.shadow.map((s) => parsePassage(canon, s)),
    substance: e.substance.map((s) => parsePassage(canon, s)),
    anchor: parsePassage(canon, e.anchor),
  }));
}

export function resolveEntries(canon: Canon): Entry[] {
  return resolve(canon, "types", data.entries);
}
export function resolveProphecies(canon: Canon): Entry[] {
  return resolve(canon, "prophecies", pdata.entries);
}

/** One arc per shadow → substance pair. */
export type TypeArc = { entry: number; a: number; b: number; primary: boolean };

export function typeArcs(entries: Entry[]): TypeArc[] {
  const arcs: TypeArc[] = [];
  entries.forEach((e, i) => {
    for (const s of e.shadow) {
      for (const t of e.substance) {
        const primary = s === e.shadow[0] && t.from <= e.anchor.from && e.anchor.from <= t.to;
        arcs.push({ entry: i, a: s.from, b: t.from, primary });
      }
    }
  });
  // Primary arcs last so they draw on top.
  return arcs.sort((x, y) => Number(x.primary) - Number(y.primary));
}

export function entriesTouching(entries: Entry[], idx: number): number[] {
  const hit = (p: Passage) => p.from <= idx && idx <= p.to;
  return entries.flatMap((e, i) => (e.shadow.some(hit) || e.substance.some(hit) ? [i] : []));
}

/** Tooltip text for a curated entry on either map. */
export function entryTip(e: Entry) {
  return { title: e.title, sub: `${e.shadow[0].label} → ${e.anchor.label}` };
}
