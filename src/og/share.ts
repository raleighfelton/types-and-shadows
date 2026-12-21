// Server side of the share URL format (see lib/shareUrl.ts): resolves the
// parameters against the canon.
import { type Canon, parseRefId, refId } from "@/lib/bible";
import { DEFAULTS, PALETTE_COLORS } from "@/lib/settingsConfig";
import { FORMATS, pick } from "@/lib/shareUrl";
import { COLLECTIONS, type Entry, resolveEntries, resolveProphecies } from "@/lib/typology";
import { isTranslation } from "./data";

export type ShareTarget =
  | { kind: "type"; entry: Entry }
  | { kind: "pair"; a: number; b: number; bEnd: number }
  /** One verse and everywhere it reaches: /s?a=Exod.15.26 */
  | { kind: "verse"; a: number };

export function parseTarget(canon: Canon, q: URLSearchParams): ShareTarget | null {
  const type = q.get("type");
  if (type) {
    const entry = resolveEntries(canon).find((e) => e.id === type);
    return entry ? { kind: "type", entry } : null;
  }
  const prophecy = q.get("prophecy");
  if (prophecy) {
    const entry = resolveProphecies(canon).find((e) => e.id === prophecy);
    return entry ? { kind: "type", entry } : null;
  }
  const a = parseRefId(canon, q.get("a") ?? "");
  const b = parseRefId(canon, q.get("b") ?? "");
  if (a === null) return null;
  if (b === null) return { kind: "verse", a };
  const be = parseRefId(canon, q.get("be") ?? "");
  return { kind: "pair", a, b, bEnd: be !== null && be >= b ? be : b };
}

export function parseStyle(q: URLSearchParams) {
  const t = q.get("t");
  return {
    translation: isTranslation(t) ? t : "KJV",
    format: pick(q.get("f"), FORMATS, "square"),
    light: q.get("theme") === "light",
    palette: pick(q.get("p"), PALETTE_COLORS, DEFAULTS.palette),
  };
}

/** Where the share link should land in the app. */
export function appHash(canon: Canon, target: ShareTarget) {
  return target.kind === "type" ? `#${COLLECTIONS[target.entry.collection].hash}/${target.entry.id}` : `#${refId(canon, target.a)}`;
}
