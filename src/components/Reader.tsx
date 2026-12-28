"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  type Canon,
  type TranslationId,
  type XRef,
  formatRange,
  loadBookText,
  refId,
  toIndex,
} from "@/lib/bible";
import { COLLECTIONS, type Entry, THEMES, entriesTouching } from "@/lib/typology";
import { PassageSearch, TranslationMark } from "./Controls";
import { VerseText, useVerses } from "./Passage";
import ShareSheet from "./ShareSheet";

type Props = {
  canon: Canon;
  translation: TranslationId;
  book: number;
  chapter: number;
  focus: number | null;
  xrefs: XRef[] | null;
  entries: Entry[];
  prophecies: Entry[];
  onFocus: (idx: number | null) => void;
  onGo: (idx: number) => void;
  onOpenEntry: (i: number) => void;
  onOpenProphecy: (i: number) => void;
  /** Selected cross-reference target (highlighted in the link color on the map). */
  selected: number | null;
  onSelect: (to: number | null) => void;
  /** Hover preview of a connection (desktop only). */
  onPreview?: (to: number | null) => void;
  onExploreBook: (book: number) => void;
  /**
   * Phone layout: a one-line header with a tap-to-search title, and tapping a
   * verse opens its own page of connections over the chapter.
   */
  compact?: boolean;
  /** Shown under the verse on its page: where it reaches. */
  verseMap?: React.ReactNode;
  /** Phones: the focused verse's page is open (held above, with the back gesture). */
  versePageOpen?: boolean;
  onVersePage?: (idx: number | null) => void;
};

const PAGE = 10;

export default function Reader(p: Props) {
  const { canon, translation, book, chapter, focus, xrefs, entries, prophecies } = p;
  const b = canon.books[book];
  const [text, setText] = useState<string[] | null>(null);
  const [shown, setShown] = useState(PAGE);
  // Phones open the verse page explicitly; in the desktop panel a focused verse is its page.
  const pageOpen = p.compact ? !!p.versePageOpen : focus !== null;
  const scroller = useRef<HTMLDivElement>(null);
  const first = toIndex(canon, { book, chapter, verse: 1 });

  useEffect(() => {
    let live = true;
    setText(null);
    loadBookText(translation, book).then((t) => live && setText(t[chapter - 1]));
    return () => {
      live = false;
    };
  }, [translation, book, chapter]);

  useEffect(() => {
    setShown(PAGE);
  }, [focus]);

  // A new chapter starts at the top.
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [book, chapter]);

  // Keep the focused verse in view.
  useEffect(() => {
    if (focus === null || !text) return;
    // Under an open verse page it only needs to be there on the way back.
    scroller.current
      ?.querySelector(`[data-v="${focus}"]`)
      ?.scrollIntoView({ block: "center", behavior: pageOpen ? "auto" : "smooth" });
  }, [focus, text, pageOpen]);

  // Which verses in this chapter belong to a curated type.
  const typed = useMemo(() => {
    const m = new Map<number, string>();
    if (!text) return m;
    for (let i = 0; i < text.length; i++) {
      const hit = entriesTouching(entries, first + i);
      if (hit.length) m.set(first + i, THEMES[entries[hit[0]].theme].color);
      else {
        const ph = entriesTouching(prophecies, first + i);
        if (ph.length) m.set(first + i, THEMES[prophecies[ph[0]].theme].color);
      }
    }
    return m;
  }, [entries, prophecies, first, text]);

  // Curated entries on the focused verse: types first, then prophecies.
  const focusEntries: { e: Entry; open: () => void }[] =
    focus === null
      ? []
      : [
          ...entriesTouching(entries, focus).map((i) => ({ e: entries[i], open: () => p.onOpenEntry(i) })),
          ...entriesTouching(prophecies, focus).map((i) => ({ e: prophecies[i], open: () => p.onOpenProphecy(i) })),
        ];
  const nCh = b.chapters.length;
  const go = (bk: number, ch: number) => p.onGo(toIndex(canon, { book: bk, chapter: ch, verse: 1 }));
  const prev = () => (chapter > 1 ? go(book, chapter - 1) : book > 0 && go(book - 1, canon.books[book - 1].chapters.length));
  const next = () => (chapter < nCh ? go(book, chapter + 1) : book < 65 && go(book + 1, 1));

  const connections = (
    <>
      {focusEntries.map(({ e, open }) => {
        return (
          <button
            key={`${e.collection}-${e.id}`}
            type="button"
            onClick={open}
            className="type-link mb-3 block w-full text-left"
            style={{ "--c": THEMES[e.theme].color } as React.CSSProperties}
          >
            <span className="smallcaps text-meta text-muted">{COLLECTIONS[e.collection].kicker} · {THEMES[e.theme].label}</span>
            <span className="block font-display text-xl text-parchment">{e.title} →</span>
          </button>
        );
      })}

      {!xrefs ? (
        <p className="text-sm italic text-muted">Loading connections…</p>
      ) : xrefs.length === 0 ? (
        <p className="text-sm italic text-muted">No cross-references for this verse.</p>
      ) : (
        <>
          <ol className="space-y-1">
            {xrefs.slice(0, shown).map(([a, z, votes]) => (
              <XrefItem
                key={`${a}-${z}`}
                canon={canon}
                translation={translation}
                origin={focus!}
                from={a}
                to={z}
                votes={votes}
                selected={p.selected === a}
                onSelect={() => p.onSelect(p.selected === a ? null : a)}
                onPreview={p.onPreview}
                onGo={p.onGo}
                large
              />
            ))}
          </ol>
          {xrefs.length > shown && (
            <button
              type="button"
              className="smallcaps mt-4 text-xs text-gold hover:text-parchment"
              onClick={() => setShown((s) => s + PAGE * 2)}
            >
              Show more · {xrefs.length - shown} left
            </button>
          )}
          <p className="mt-4 text-meta italic leading-snug text-muted">
            Cross-references are community-ranked by OpenBible.info. They are study aids, not part of the curated types.
          </p>
        </>
      )}
    </>
  );

  const pick = (idx: number) => {
    p.onFocus(idx);
    p.onVersePage?.(idx);
  };

  const nav = { prev, next, onExploreBook: () => p.onExploreBook(book), name: b.name, chapter, nt: b.nt, translation };

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      {p.compact ? <CompactHeader {...nav} canon={canon} onGo={p.onGo} /> : <ReaderHeader {...nav} />}

      <div
        ref={scroller}
        className={`min-h-0 flex-1 overflow-y-auto ${p.compact ? "px-5 pb-8 pt-4" : "px-7 py-6"}`}
      >
        {!text ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="h-4 animate-pulse rounded-sm bg-parchment/5" style={{ width: `${70 + ((i * 37) % 30)}%` }} />
            ))}
          </div>
        ) : (
          <p className="scripture reading">
            {text.map((t, i) => {
              const idx = first + i;
              const mark = typed.get(idx);
              return (
                <span
                  key={idx}
                  data-v={idx}
                  role="button"
                  tabIndex={0}
                  onClick={() => pick(idx)}
                  onKeyDown={(e) => e.key === "Enter" && pick(idx)}
                  className={`verse ${focus === idx ? "is-focus" : ""}`}
                >
                  <sup>
                    {mark && <i className="type-dot" style={{ background: mark }} />}
                    {i + 1}
                  </sup>
                  <VerseText text={t} />{" "}
                </span>
              );
            })}
          </p>
        )}
      </div>

      {/* Hidden rather than unmounted when closed, so the map strip keeps its WebGL context. */}
      {focus !== null && (
        <VersePage
          open={pageOpen}
          panel={!p.compact}
          focus={focus}
          back={`${b.name} ${chapter}`}
          refLabel={formatRange(canon, focus, focus)}
          translation={translation}
          text={text}
          first={first}
          map={p.verseMap}
          count={xrefs?.length ?? null}
          onBack={() => (p.compact ? p.onVersePage?.(null) : p.onFocus(null))}
          onStep={pick}
        >
          {connections}
        </VersePage>
      )}
    </div>
  );
}

/** One verse on its own page, with where it reaches and its connections, over the chapter. */
function VersePage(v: {
  translation: TranslationId;
  open: boolean;
  /** The desktop side panel (wider, on the panel color, clear of its close button). */
  panel?: boolean;
  focus: number;
  back: string;
  refLabel: string;
  text: string[] | null;
  first: number;
  map: React.ReactNode;
  /** How many connections the verse has (null while loading). */
  count: number | null;
  onBack: () => void;
  onStep: (idx: number) => void;
  children: React.ReactNode;
}) {
  const body = useRef<HTMLDivElement>(null);
  // Each verse's page starts at the top.
  useEffect(() => {
    body.current?.scrollTo({ top: 0 });
  }, [v.focus]);
  const n = v.focus - v.first + 1;
  const step = "link-btn smallcaps text-meta";
  return (
    <section className={`verse-page absolute inset-0 flex-col ${v.panel ? "z-[5] bg-ink-2" : "z-10 bg-ink"} ${v.open ? "flex" : "hidden"}`}>
      <header className={`flex items-center border-b border-parchment/10 py-1.5 text-[17px] ${v.panel ? "gap-4 pl-4 pr-14 pt-4 pb-3" : "justify-between pl-2 pr-5"}`}>
        <button type="button" onClick={v.onBack} className="link-btn px-3 py-2">
          ‹ {v.back}
        </button>
        <h2 className={v.panel ? "font-display text-[1.7rem] leading-none text-parchment" : "text-parchment"}>{v.refLabel}</h2>
      </header>
      <div ref={body} className={`min-h-0 flex-1 overflow-y-auto pb-8 ${v.panel ? "px-7 pt-6" : "px-5 pt-5"}`}>
        <blockquote className={`font-serif leading-normal text-parchment ${v.panel ? "text-[calc(21px*var(--read-scale))]" : "text-[calc(20px*var(--read-scale))]"}`}>
          {v.text && <VerseText text={v.text[n - 1]} />}
        </blockquote>
        <p className="smallcaps mt-2 text-meta text-muted">
          <TranslationMark id={v.translation} paren />
        </p>
        <div className={v.panel ? "mb-6 mt-6" : "mb-4 mt-5"}>{v.map}</div>
        {v.panel && v.count !== null && v.count > 0 && (
          <h3 className="smallcaps mb-3 text-meta text-muted">
            {v.count} connection{v.count === 1 ? "" : "s"} · ranked by readers
          </h3>
        )}
        {v.children}
        <div className="mt-8 flex">
          {n > 1 && (
            <button type="button" className={step} onClick={() => v.onStep(v.focus - 1)}>
              ‹ Verse {n - 1}
            </button>
          )}
          {v.text && n < v.text.length && (
            <button type="button" className={`${step} ml-auto`} onClick={() => v.onStep(v.focus + 1)}>
              Verse {n + 1} ›
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

type NavProps = { name: string; chapter: number; nt: boolean; translation: TranslationId; prev: () => void; next: () => void; onExploreBook: () => void };

function ChapterArrows({ prev, next, large }: { prev: () => void; next: () => void; large?: boolean }) {
  const cls = `icon-btn ${large ? "is-lg" : ""}`;
  return (
    <>
      <button type="button" className={cls} onClick={prev} aria-label="Previous chapter">
        ‹
      </button>
      <button type="button" className={cls} onClick={next} aria-label="Next chapter">
        ›
      </button>
    </>
  );
}

function ReaderHeader(n: NavProps) {
  return (
    <header className="flex items-end justify-between gap-4 border-b border-parchment/10 pb-4 pl-7 pr-14 pt-6">
      <div>
        <div className="smallcaps text-xs text-muted">
          {n.nt ? "New Testament" : "Old Testament"} · <TranslationMark id={n.translation} />
        </div>
        <h2 className="font-display text-[2.4rem] leading-none text-parchment">
          {n.name} <span className="text-gold">{n.chapter}</span>
        </h2>
        <button type="button" onClick={n.onExploreBook} className="smallcaps mt-2 text-meta text-muted hover:text-gold">
          Where {n.name} connects ›
        </button>
      </div>
      <div className="flex gap-1 pb-1">
        <ChapterArrows prev={n.prev} next={n.next} />
      </div>
    </header>
  );
}

/** Phones: one line, and the title opens search. */
function CompactHeader({ canon, onGo, ...n }: NavProps & { canon: Canon; onGo: (idx: number) => void }) {
  const [searching, setSearching] = useState(false);
  return (
    <header className="flex items-center justify-between gap-3 border-b border-parchment/10 px-5 py-2.5">
      {searching ? (
        <PassageSearch
          canon={canon}
          onGo={(idx) => {
            setSearching(false);
            onGo(idx);
          }}
          className="flex-1"
          inputClassName="w-full text-[16px]"
          autoFocus
          onBlur={() => setSearching(false)}
        />
      ) : (
        <>
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => setSearching(true)}
              aria-label={`${n.name} ${n.chapter}. Go to another passage`}
              className="block max-w-full truncate text-left font-display text-[1.7rem] leading-tight text-parchment"
            >
              {n.name} <span className="text-gold">{n.chapter}</span>
              <span className="ml-1.5 align-middle text-base text-muted">⌄</span>
            </button>
            <span className="smallcaps block text-meta text-muted">
              {n.nt ? "New Testament" : "Old Testament"} ·{" "}
              <button type="button" onClick={n.onExploreBook} className="smallcaps text-soft underline decoration-parchment/20">
                where it connects
              </button>
            </span>
          </div>
          <div className="flex shrink-0">
            <ChapterArrows prev={n.prev} next={n.next} large />
          </div>
        </>
      )}
    </header>
  );
}

function XrefItem({
  canon,
  translation,
  origin,
  from,
  to,
  votes,
  selected,
  onSelect,
  onPreview,
  onGo,
  large,
}: {
  canon: Canon;
  translation: TranslationId;
  /** Phones: on the verse page the connections are the reading, so they read near the verse's size. */
  large?: boolean;
  /** The focused verse this cross-reference comes from. */
  origin: number;
  from: number;
  to: number;
  votes: number;
  selected: boolean;
  onSelect: () => void;
  onPreview?: (to: number | null) => void;
  onGo: (idx: number) => void;
}) {
  // Collapsed: a short preview. Selected: the whole passage (capped for very long ranges).
  const end = selected ? Math.min(to, from + 11) : Math.min(to, from + 2);
  const verses = useVerses(canon, translation, from, end);
  const [sharing, setSharing] = useState(false);
  return (
    <li
      className={`xref group ${selected ? "is-selected" : ""}`}
      onPointerEnter={() => onPreview?.(from)}
      onPointerLeave={() => onPreview?.(null)}
    >
      <button type="button" onClick={onSelect} aria-pressed={selected} className="block w-full text-left">
        <span className="flex items-baseline justify-between gap-3">
          <span className={`xref-ref font-display ${large ? "text-[1.3rem]" : "text-lg"}`}>{formatRange(canon, from, to)}</span>
          <span className="smallcaps shrink-0 text-meta text-muted" title="OpenBible.info votes">
            {votes} {votes === 1 ? "vote" : "votes"}
          </span>
        </span>
        {selected ? (
          <span className={`mt-1 block leading-relaxed text-parchment/90 ${large ? "text-[calc(17px*var(--read-scale))]" : "text-[calc(16px*var(--read-scale))]"}`}>
            {verses
              ? verses.map((v) => (
                  <span key={v.n}>
                    {to > from && <sup className="mr-[0.2em] text-[0.62em] text-[var(--link)]/80">{v.n}</sup>}
                    {v.text}{" "}
                  </span>
                ))
              : "…"}
            {to > end && <span className="italic text-muted"> continues in context…</span>}
          </span>
        ) : (
          <span className={`line-clamp-2 text-soft ${large ? "text-[calc(17px*var(--read-scale))] leading-[1.55]" : "text-[calc(15px*var(--read-scale))] leading-snug"}`}>
            {verses ? verses.map((v) => v.text).join(" ") + (to > end ? " …" : "") : "…"}
          </span>
        )}
      </button>
      {selected && (
        <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1">
          <button type="button" onClick={() => onGo(from)} className="link-btn smallcaps text-meta">
            Read {formatRange(canon, from, from)} in context ›
          </button>
          <button type="button" onClick={() => setSharing(true)} className="link-btn smallcaps text-meta">
            Share this connection
          </button>
        </div>
      )}
      {sharing && (
        <ShareSheet
          target={{ a: refId(canon, origin), b: refId(canon, from), be: to > from ? refId(canon, to) : undefined }}
          name={`${formatRange(canon, origin, origin)} and ${formatRange(canon, from, to)}`}
          translation={translation}
          onClose={() => setSharing(false)}
        />
      )}
    </li>
  );
}
