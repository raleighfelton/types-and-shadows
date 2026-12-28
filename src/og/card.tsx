// Share images: a type or a connection, as a card in three sizes.
// Rendered by next/og (Satori): flexbox only, inline styles, every element
// with more than one child needs display: flex.
import { type Canon, type TranslationId, type XRef, formatRange, fromIndex, translationInfo } from "@/lib/bible";
import { paper, reach as reachOf, spanColor } from "@/lib/palette";
import { type PaletteColors, TEXT_MIX } from "@/lib/settingsConfig";
import { FORMATS, type Format } from "@/lib/shareUrl";
import { SITE_HOST, SITE_NAME, TAGLINE } from "@/lib/site";
import { COLLECTIONS, type Entry, THEMES, tiersOf } from "@/lib/typology";
import { type OgArcs, clip, passageText, readData } from "./data";

type Side = { label?: string; ref: string; text: string };
export type CardModel = {
  /** Short name of the translation quoted, for the "(NET)" mark the license asks for. */
  translation?: string;
  kicker: string;
  /** Theme color for the kicker and the highlighted arc. */
  color: string;
  title: string;
  left: Side;
  right: Side;
  /** The connection to highlight: global verse indexes. */
  arc: [number, number];
  /** A verse's card: everywhere it reaches (the far end of each connection), most-voted first. */
  reach?: number[];
  /** Color of the connection where it isn't the theme color (a cross-reference: the rainbow color of its reach). */
  arcColor?: (light: boolean) => string;
};

// Per-format type scale and text budget (characters per passage).
const SCALE: Record<Format, { pad: number; band: number; title: number; body: number; small: number; label: number; chars: number }> = {
  wide: { pad: 56, band: 150, title: 50, body: 22, small: 15, label: 26, chars: 170 },
  square: { pad: 72, band: 280, title: 68, body: 29, small: 19, label: 34, chars: 230 },
  story: { pad: 88, band: 560, title: 92, body: 38, small: 24, label: 44, chars: 380 },
};

// Colors as [r, g, b]; accepts #rrggbb or rgb(...).
const rgb = (c: string) => (c.startsWith("#") ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : c.match(/\d+/g)!.map(Number));
const mix = (a: string, b: string, t: number) => {
  const [x, y] = [rgb(a), rgb(b)];
  return `rgb(${x.map((v, i) => Math.round(v * (1 - t) + y[i] * t)).join(", ")})`;
};

/** Card colors for a palette and theme (the page's tokens, for Satori). */
function cardColors(P: PaletteColors, light: boolean, theme: string) {
  const mixes = TEXT_MIX[light ? "light" : "dark"];
  // Theme colors are tuned for dark; on paper they become vivid inks, like the map's.
  const ink = light ? paper(theme) : theme;
  return {
    muted: mix(P.ink2, P.fg, mixes.muted),
    arc: ink,
    // Theme color readable as text (mirrors --ct): blended toward the foreground.
    accent: mix(ink, P.fg, light ? 0.5 : 0.26),
    /** The rule under the arcs, and the lighter hairline above the footer. */
    rule: mix(P.ink, P.fg, 0.4),
    hairline: mix(P.ink, P.fg, 0.18),
  };
}

export async function typeCard(e: Entry, canon: Canon, translation: TranslationId, format: Format, origin?: string): Promise<CardModel> {
  const text = (from: number, to: number) =>
    passageText(canon, translation, from, to, origin).then((t) => clip(t, SCALE[format].chars));
  const s = e.shadow[0];
  // The substance passage that contains the anchor verse.
  const t = e.substance.find((p) => p.from <= e.anchor.from && e.anchor.from <= p.to) ?? e.substance[0];
  // The link preview shows no passages, so it doesn't load them.
  const [left, right] = format === "wide" ? ["", ""] : await Promise.all([text(s.from, s.to), text(t.from, t.to)]);
  return {
    translation: translationInfo(translation)?.label ?? translation,
    kicker: format === "wide" ? THEMES[e.theme].label : `${THEMES[e.theme].label} · ${tiersOf(e.collection)[e.tier].label}`,
    color: THEMES[e.theme].color,
    title: e.title,
    left: { label: COLLECTIONS[e.collection].left, ref: s.label, text: left },
    right: { label: COLLECTIONS[e.collection].right, ref: t.label, text: right },
    arc: [s.from, e.anchor.from],
  };
}

export async function pairCard(
  canon: Canon,
  translation: TranslationId,
  format: Format,
  a: number,
  b: number,
  bEnd: number,
  link: string,
  origin?: string,
): Promise<CardModel> {
  const text = (from: number, to: number) =>
    passageText(canon, translation, from, to, origin).then((t) => clip(t, SCALE[format].chars));
  const [left, right] = format === "wide" ? ["", ""] : await Promise.all([text(a, a), text(b, bEnd)]);
  return {
    translation: translationInfo(translation)?.label ?? translation,
    arcColor: (light: boolean) => spanColor(reachOf(a, b, canon.total), light),
    kicker: "Cross-reference",
    color: link,
    title: `${formatRange(canon, a, a)} · ${formatRange(canon, b, bEnd)}`,
    left: { ref: formatRange(canon, a, a), text: left },
    right: { ref: formatRange(canon, b, bEnd), text: right },
    arc: [a, b],
  };
}

/** One verse and where it reaches (link preview only). */
export async function verseCard(canon: Canon, a: number, link: string, origin?: string): Promise<CardModel> {
  const r = fromIndex(canon, a);
  const xrefs = (await readData<Record<string, XRef[]>>(`xref/${r.book}.json`, origin))[`${r.chapter}.${r.verse}`] ?? [];
  const none = { ref: "", text: "" };
  return {
    kicker: canon.books[r.book].nt ? "New Testament" : "Old Testament",
    color: link,
    title: formatRange(canon, a, a),
    left: none,
    right: none,
    arc: [a, a],
    // Enough to show the shape of its reach without turning into the rainbow again.
    reach: xrefs.slice(0, 24).map((x) => x[0]),
  };
}

/** The rainbow of arcs, with one connection highlighted. */
function ArcBand({
  arcs,
  width,
  height,
  light,
  highlight,
  color,
  reach,
  fg,
}: {
  arcs: OgArcs;
  width: number;
  height: number;
  light: boolean;
  /** The connection to pick out, from highlight[0] to highlight[1]. */
  highlight?: [number, number];
  /** Its color (a type's theme color, or a cross-reference's reach color). */
  color?: string;
  /** A verse's card: every place it reaches from highlight[0], each in the rainbow color of its reach. */
  reach?: number[];
  /** Foreground color, for the dot where the connection starts. */
  fg?: string;
}) {
  const hs = Math.min(1, height / (width / 2));
  const x = (i: number) => ((i + 0.5) / arcs.total) * width;
  const d = (a: number, b: number) => {
    const [x1, x2] = [x(Math.min(a, b)), x(Math.max(a, b))];
    const r = Math.max(0.5, (x2 - x1) / 2);
    return `M ${x1} ${height} A ${r} ${r * hs} 0 0 1 ${x2} ${height}`;
  };
  // Behind a picked-out connection the rainbow is only a ghost of itself.
  const alpha = highlight ? (light ? 0.13 : 0.1) : light ? 0.4 : 0.32;
  // Connections are drawn one way in every share image: a solid line, a dot
  // where it lands, and a larger dot in the foreground color where it starts.
  // Sized to the band, so it reads the same in each format.
  const k = width / 640;
  const from = highlight?.[0] ?? 0;
  const lines = !highlight
    ? []
    : reach
      ? // Longest first, so the short ones stay readable on top.
        [...reach].sort((p, q) => Math.abs(q - from) - Math.abs(p - from)).map((to) => ({ to, c: spanColor(reachOf(from, to, arcs.total), light) }))
      : [{ to: highlight[1], c: color ?? fg ?? "#fff" }];
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      {arcs.arcs.map(([a, b], i) => (
        <path key={i} d={d(a, b)} fill="none" stroke={spanColor(reachOf(a, b, arcs.total), light, alpha)} strokeWidth={1.2} />
      ))}
      {lines.map(({ to, c }, i) => [
        <path key={`l${i}`} d={d(from, to)} fill="none" stroke={c} strokeWidth={4 * k} strokeLinecap="round" />,
        <circle key={`d${i}`} cx={x(to)} cy={height - 1} r={5 * k} fill={c} />,
      ])}
      {highlight && <circle cx={x(from)} cy={height - 1} r={8 * k} fill={fg ?? color} />}
    </svg>
  );
}

export function Card({
  model,
  format,
  colors: P,
  light,
  arcs,
}: {
  model: CardModel;
  format: Format;
  colors: PaletteColors;
  light: boolean;
  arcs: OgArcs;
}) {
  if (format === "wide") return <LinkCard model={model} colors={P} light={light} arcs={arcs} />;
  const S = SCALE[format];
  const { width, height } = FORMATS[format];
  const K = cardColors(P, light, model.color);
  // Square and story stack the passages (the wide link preview is LinkCard, above).
  const stacked: boolean = true;
  /** Vertical rhythm between passages and above the footer. */
  const rhythm = S.small * 0.9;

  // Wide: passages side by side. Square/story: stacked and kept together as one
  // block, centered in the space between the title and the footer.
  const side = (s: Side) => (
    <div style={{ display: "flex", flexDirection: "column", flex: stacked ? "none" : 1, minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: S.small * 0.8, marginBottom: S.small * 0.45 }}>
        {s.label && <div style={{ fontFamily: "Cormorant", fontStyle: "italic", fontSize: S.label, color: P.fg }}>{s.label}</div>}
        <div style={{ fontFamily: "Garamond", fontWeight: 600, fontSize: S.small, letterSpacing: 2, color: K.accent }}>
          {s.ref.toUpperCase()}
        </div>
      </div>
      <div style={{ fontFamily: "Garamond", fontSize: S.body, lineHeight: 1.4, color: P.fg }}>{s.text}</div>
    </div>
  );

  return (
    <div style={{ width, height, display: "flex", flexDirection: "column", background: P.ink, padding: S.pad, fontFamily: "Garamond" }}>
      <ArcBand arcs={arcs} width={width - S.pad * 2} height={S.band} light={light} highlight={model.arc} color={model.arcColor?.(light) ?? K.arc} reach={model.reach} fg={P.fg} />
      <div style={{ height: 2, background: K.rule, marginBottom: S.pad * 0.55 }} />
      <div style={{ fontSize: S.small, letterSpacing: 3, color: K.accent, fontWeight: 600 }}>{model.kicker.toUpperCase()}</div>
      <div style={{ fontFamily: "Cormorant", fontSize: S.title, lineHeight: 1.05, color: P.fg, marginTop: S.small * 0.5, marginBottom: S.pad * 0.5 }}>
        {model.title}
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: stacked ? "column" : "row",
          justifyContent: stacked ? "center" : "flex-start",
          gap: stacked ? rhythm : S.pad * 0.85,
          flex: 1,
        }}
      >
        {side(model.left)}
        {stacked && <div style={{ display: "flex", color: K.arc, fontSize: S.body, lineHeight: 1 }}>↓</div>}
        {side(model.right)}
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          color: K.muted,
          fontSize: S.small,
          marginTop: S.pad * 0.4,
          paddingTop: rhythm,
          borderTop: `1px solid ${K.hairline}`,
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
          <div style={{ fontFamily: "Cormorant", fontStyle: "italic", fontSize: S.label * 0.9, color: P.fg }}>{SITE_NAME}</div>
          {model.translation && <div style={{ letterSpacing: 1 }}>{`(${model.translation})`}</div>}
        </div>
        <div style={{ letterSpacing: 2 }}>{SITE_HOST.toUpperCase()}</div>
      </div>
    </div>
  );
}

/**
 * The link preview (wide): shown small, in a message bubble or a feed, so it
 * carries no passages. The rainbow in its own proportions (a half circle, not
 * stretched across the card) with the connection picked out, then what kind
 * of connection it is, its name, and whose it is.
 */
function LinkCard({ model, colors: P, light, arcs }: { model: CardModel; colors: PaletteColors; light: boolean; arcs: OgArcs }) {
  const { width, height } = FORMATS.wide;
  const K = cardColors(P, light, model.color);
  const band = 640; // the rainbow's width; its height is half of that
  // Long names step down a size instead of crowding the card.
  const title = Math.round(Math.min(92, Math.max(58, 2300 / Math.max(12, model.title.length))));
  return (
    <div style={{ width, height, display: "flex", flexDirection: "column", alignItems: "center", background: P.ink, paddingTop: 42 }}>
      <ArcBand arcs={arcs} width={band} height={band / 2} light={light} highlight={model.arc} color={model.arcColor?.(light) ?? K.arc} reach={model.reach} fg={P.fg} />
      <div style={{ width: band, height: 2, background: K.rule }} />
      <div style={{ fontFamily: "Garamond", fontWeight: 600, fontSize: 27, letterSpacing: 4.5, color: K.accent, marginTop: 32 }}>{model.kicker.toUpperCase()}</div>
      <div style={{ fontFamily: "Cormorant", fontSize: title, lineHeight: 1.04, color: P.fg, marginTop: 6, padding: "0 60px", textAlign: "center" }}>{model.title}</div>
      <div style={{ display: "flex", fontFamily: "Cormorant", fontStyle: "italic", fontSize: 38, color: P.fg, opacity: 0.85, marginTop: "auto", marginBottom: 30 }}>
        Types <span style={{ color: P.accent, fontStyle: "normal", margin: "0 10px" }}>&amp;</span> Shadows
      </div>
    </div>
  );
}

/** The site's own preview image (wide). */
export function SiteCard({ colors: P, arcs }: { colors: PaletteColors; arcs: OgArcs }) {
  const { width, height } = FORMATS.wide;
  const pad = SCALE.wide.pad;
  const muted = cardColors(P, false, P.accent).muted;
  return (
    <div style={{ width, height, display: "flex", flexDirection: "column", background: P.ink, padding: pad }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontFamily: "Cormorant", fontStyle: "italic", fontSize: 84, color: P.fg, lineHeight: 1 }}>
            Types <span style={{ color: P.accent, fontStyle: "normal", margin: "0 18px" }}>&amp;</span> Shadows
          </div>
          <div style={{ fontFamily: "Garamond", fontSize: 22, letterSpacing: 4, color: muted, marginTop: 18 }}>{TAGLINE.toUpperCase()}</div>
        </div>
        <div style={{ fontFamily: "Garamond", fontSize: 20, letterSpacing: 3, color: muted, marginTop: 12 }}>{SITE_HOST.toUpperCase()}</div>
      </div>
      <div style={{ display: "flex", flex: 1, alignItems: "flex-end" }}>
        <ArcBand arcs={arcs} width={width - pad * 2} height={360} light={false} />
      </div>
    </div>
  );
}
