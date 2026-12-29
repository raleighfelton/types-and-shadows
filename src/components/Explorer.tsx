"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type Mode, VOTE_STEPS, filterArcs } from "@/lib/arcs";
import {
  type Canon,
  type TranslationId,
  type XRef,
  TRANSLATIONS,
  fromIndex,
  loadArcs,
  loadCanon,
  loadXrefs,
  parseRefId,
} from "@/lib/bible";
import { colorsFor } from "@/lib/palette";
import { useReadingSettings } from "@/lib/settings";
import { type Collection, type Entry, type ThemeId, resolveEntries, resolveProphecies, typeArcs as buildTypeArcs } from "@/lib/typology";
import { useHistoryEntry } from "@/lib/useHistoryEntry";
import { track } from "@/lib/analytics";
import { useMediaQuery } from "@/lib/useMediaQuery";
import ArcCanvas from "./ArcCanvas";
import BookPicker from "./BookPicker";
import BookView from "./BookView";
import { AppButton, Credit, DownloadMapButton, ModeTabs, PassageSearch, VoteFilter, TranslationMark } from "./Controls";
import AppSheet from "./AppSheet";
import Welcome, { WELCOME_KEY } from "./Welcome";
import PosterSheet from "./PosterSheet";
import ReachStrip from "./ReachStrip";
import MobileShell, { type Tab } from "./MobileShell";
import { useQuote } from "./Passage";
import Reader from "./Reader";
import ReadingSettings from "./ReadingSettings";
import TranslationPicker from "./TranslationPicker";
import { TypeEntry, TypeIndex } from "./TypePanel";

type Panel = { kind: "reader"; at: number } | { kind: "entry"; i: number } | { kind: "prophecy"; i: number } | { kind: "index" } | null;

/** `fallback` is server-rendered content for the moment before the app mounts (and for crawlers that don't run scripts). */
export default function Explorer({ fallback }: { fallback?: React.ReactNode }) {
  const [canon, setCanon] = useState<Canon | null>(null);
  const [arcs, setArcs] = useState<Int16Array | null>(null);
  const [mode, setMode] = useState<Mode>("types");
  const [posterOpen, setPosterOpen] = useState(false);
  const [appOpen, setAppOpen] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [translation, setTranslation] = useState<TranslationId>("KJV");
  const [voteStep, setVoteStep] = useState(3);
  const [themeFilter, setThemeFilter] = useState<ThemeId | null>(null);
  const [panel, setPanel] = useState<Panel>({ kind: "index" });
  const [focus, setFocusState] = useState<number | null>(null);
  const [focusXrefs, setFocusXrefs] = useState<XRef[] | null>(null);
  const [book, setBook] = useState<number | null>(null); // null = whole Bible
  // Phones: the verse whose page is open over the reader.
  const [versePage, setVersePage] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const isMobile = useMediaQuery("(max-width: 767px)");
  const reading = useReadingSettings();
  const [tab, setTab] = useState<Tab>("map");
  // On phones, Read and Types are separate tabs, so each remembers its place.
  const [lastReader, setLastReader] = useState<number | null>(null);
  const [entryView, setEntryView] = useState<number | null>(null);
  const [prophecyView, setProphecyView] = useState<number | null>(null);
  // Which collection the index shows.
  const [collection, setCollectionState] = useState<Collection>("types");
  const setCollection = useCallback((c: Collection) => {
    setCollectionState(c);
    setThemeFilter(null);
  }, []);

  useEffect(() => {
    loadCanon().then(setCanon);
    loadArcs().then(setArcs);
    const saved = localStorage.getItem("translation");
    if (TRANSLATIONS.some((t) => t.id === saved && t.available)) setTranslation(saved as TranslationId);
    // First visit to the front door (not a link into a verse or type): the welcome, once.
    if (!localStorage.getItem(WELCOME_KEY) && !location.hash) setWelcomeOpen(true);
  }, []);

  const entries: Entry[] = useMemo(() => (canon ? resolveEntries(canon) : []), [canon]);
  const typeArcs = useMemo(() => buildTypeArcs(entries), [entries]);
  const prophecies: Entry[] = useMemo(() => (canon ? resolveProphecies(canon) : []), [canon]);

  // Load cross-references for the focused verse.
  useEffect(() => {
    if (!canon || focus === null) return setFocusXrefs(null);
    let live = true;
    const r = fromIndex(canon, focus);
    loadXrefs(r.book).then((m) => live && setFocusXrefs(m[`${r.chapter}.${r.verse}`] ?? []));
    return () => {
      live = false;
    };
  }, [canon, focus]);

  // A new focus verse clears the selected connection.
  const setFocus = useCallback((idx: number | null) => {
    setFocusState(idx);
    // Any focus change closes a verse page (opening one sets it again after).
    setVersePage(null);
    setPinned(null);
    setPreview(null);
  }, []);
  const linkTo = preview ?? pinned;
  const mapColors = useMemo(() => colorsFor(reading.theme, reading.settings.palette), [reading.theme, reading.settings.palette]);
  const link = useMemo(() => (focus !== null && linkTo !== null ? { from: focus, to: linkTo } : null), [focus, linkTo]);

  const openChapter = useCallback(
    (idx: number) => {
      setPanel({ kind: "reader", at: idx });
      setLastReader(idx);
      setFocus(null);
      setTab("read");
      track("chapter_opened", { idx });
    },
    [setFocus],
  );

  const openVerse = useCallback(
    (idx: number) => {
      setPanel({ kind: "reader", at: idx });
      setLastReader(idx);
      setFocus(idx);
      setTab("read");
      track("verse_opened", { idx });
    },
    [setFocus],
  );

  const openEntry = useCallback(
    (i: number | null) => {
      setFocus(null);
      setPanel(i === null ? { kind: "index" } : { kind: "entry", i });
      setEntryView(i);
      setProphecyView(null);
      if (i !== null) {
        setMode("types");
        setCollection("types");
        track("type_opened", { index: i });
      }
      setTab("types");
    },
    [setFocus, setCollection],
  );

  const openProphecy = useCallback(
    (i: number | null) => {
      setFocus(null);
      setPanel(i === null ? { kind: "index" } : { kind: "prophecy", i });
      setProphecyView(i);
      setEntryView(null);
      if (i !== null) {
        setMode("types");
        setCollection("prophecies");
        track("prophecy_opened", { index: i });
      }
      setTab("types");
    },
    [setFocus, setCollection],
  );

  const exploreBook = useCallback((b: number | null) => {
    setBook(b);
    setTab("map");
    if (b !== null) track("book_zoomed", { book: b });
  }, []);

  // ---- URL hash: #John.3.16 or #type/serpent ------------------------------
  useEffect(() => {
    if (!canon || !entries.length) return;
    const apply = () => {
      for (const part of decodeURIComponent(location.hash.slice(1)).split("&")) {
        if (part.startsWith("type/")) {
          const i = entries.findIndex((e) => e.id === part.slice(5));
          if (i >= 0) openEntry(i);
          continue;
        }
        if (part.startsWith("prophecy/")) {
          const i = prophecies.findIndex((e) => e.id === part.slice(9));
          if (i >= 0) openProphecy(i);
          continue;
        }
        if (part.startsWith("book/")) {
          const i = canon.books.findIndex((b) => b.osis === part.slice(5));
          if (i >= 0) exploreBook(i);
          continue;
        }
        const idx = parseRefId(canon, part);
        if (idx !== null) {
          setMode("all");
          // "Heb.10" opens the chapter; "Heb.10.7" also selects the verse.
          if (part.split(".")[2]) openVerse(idx);
          else openChapter(idx);
        }
      }
    };
    // Only hashes the app didn't write (typed, or a link) are applied. Going
    // back to one it wrote, e.g. from a verse page, keeps the current state and
    // the URL is rewritten to match.
    const onHash = () => !history.state?.app && apply();
    apply();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [canon, entries, prophecies, openEntry, openProphecy, openVerse, openChapter, exploreBook]);

  const writeHash = useRef(() => {});
  writeHash.current = () => {
    if (!canon) return;
    const parts: string[] = [];
    if (book !== null) parts.push(`book/${canon.books[book].osis}`);
    if (panel?.kind === "entry") parts.push(`type/${entries[panel.i].id}`);
    else if (panel?.kind === "prophecy") parts.push(`prophecy/${prophecies[panel.i].id}`);
    else if (panel?.kind === "reader") {
      const r = fromIndex(canon, focus ?? panel.at);
      parts.push(`${canon.books[r.book].osis}.${r.chapter}${focus !== null ? `.${r.verse}` : ""}`);
    }
    const url = parts.length ? `#${parts.join("&")}` : location.pathname;
    const current = parts.length ? location.hash : location.pathname + location.hash;
    if (current !== url || !history.state?.app) history.replaceState({ ...history.state, app: true }, "", url);
  };
  useEffect(() => writeHash.current(), [canon, panel, focus, entries, prophecies, book]);
  // After any back or forward, the URL follows the current state.
  useEffect(() => {
    const onPop = () => writeHash.current();
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const versePageOpen = versePage !== null && versePage === focus;
  useHistoryEntry(versePageOpen, () => setVersePage(null));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || (e.target as HTMLElement)?.tagName === "INPUT") return;
      if (pinned !== null) setPinned(null);
      else if (focus !== null) setFocus(null);
      else if (book !== null) setBook(null);
      else setPanel(mode === "types" ? { kind: "index" } : null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focus, mode, pinned, book, setFocus]);

  function changeTranslation(t: TranslationId) {
    setTranslation(t);
    localStorage.setItem("translation", t);
  }

  function changeMode(m: Mode) {
    setMode(m);
    if (m === "types" && (!panel || panel.kind === "reader") && focus === null) setPanel({ kind: "index" });
    if (m === "all" && panel?.kind !== "reader") setPanel(null);
  }

  const minVotes = VOTE_STEPS[voteStep];
  const visibleArcs = canon && arcs ? filterArcs(canon, arcs, minVotes).keep.length : 0;

  const readerAt = panel?.kind === "reader" && canon ? fromIndex(canon, panel.at) : null;

  // Portaled to <body>, so the same element works in either layout.
  const posterSheet = posterOpen && canon && arcs && (
    <PosterSheet
      canon={canon}
      arcs={arcs}
      entries={entries}
      typeArcs={typeArcs}
      mode={mode}
      minVotes={minVotes}
      theme={reading.theme}
      palette={reading.settings.palette}
      onClose={() => setPosterOpen(false)}
    />
  );

  const appSheet = appOpen && <AppSheet onClose={() => setAppOpen(false)} />;

  const welcome = welcomeOpen && canon && entries.length > 0 && (
    <Welcome
      entries={entries}
      onOpenEntry={openEntry}
      onTypes={() => {
        changeMode("types");
        openEntry(null);
      }}
      onMap={() => {
        changeMode("all");
        setTab("map");
      }}
      onClose={() => setWelcomeOpen(false)}
    />
  );

  if (isMobile === null || (isMobile && !canon)) return <main className="h-dvh overflow-y-auto bg-ink">{fallback}</main>;
  if (isMobile && canon) {
    return (
      <>
        {posterSheet}
        {appSheet}
        {welcome}
        <MobileShell
          theme={reading.theme}
          palette={reading.settings.palette}
          settingsButton={<ReadingSettings settings={reading.settings} onChange={reading.update} />}
          downloadButton={
            <>
              <AppButton onClick={() => setAppOpen(true)} />
              {arcs && <DownloadMapButton onClick={() => setPosterOpen(true)} />}
            </>
          }
          canon={canon}
          arcs={arcs}
          entries={entries}
          prophecies={prophecies}
          collection={collection}
          onCollection={setCollection}
          typeArcs={typeArcs}
          tab={tab}
          onTab={setTab}
          mode={mode}
          onMode={changeMode}
          translation={translation}
          onTranslation={changeTranslation}
          voteStep={voteStep}
          onVoteStep={setVoteStep}
          visibleArcs={visibleArcs}
          themeFilter={themeFilter}
          onTheme={setThemeFilter}
          book={book}
          onBook={exploreBook}
          focus={focus}
          onFocus={setFocus}
          focusXrefs={focusXrefs}
          link={link}
          pinned={pinned}
          onPin={setPinned}
          readerAt={lastReader !== null ? fromIndex(canon, lastReader) : null}
          entryView={entryView}
          prophecyView={prophecyView}
          onOpenProphecy={openProphecy}
          onOpenVerse={openVerse}
          onOpenChapter={openChapter}
          onOpenEntry={openEntry}
          versePageOpen={versePageOpen}
          onVersePage={setVersePage}
        />
      </>
    );
  }

  return (
    <main className="flex h-dvh w-full flex-col overflow-hidden bg-ink text-parchment md:flex-row">
      {posterSheet}
      {appSheet}
      {welcome}
      <div className="relative min-w-0 flex-1">
        {canon && book !== null && (
          <BookView
            theme={reading.theme}
            palette={reading.settings.palette}
            canon={canon}
            book={book}
            minVotes={minVotes}
            mode={mode}
            entries={entries}
            themeFilter={themeFilter}
            focusVerse={focus}
            focusXrefs={focusXrefs}
            link={link}
            activeChapter={readerAt && readerAt.book === book ? readerAt.chapter - 1 : null}
            onOpenChapter={openChapter}
            onOpenVerse={openVerse}
            onPickBook={setBook}
            onPickEntry={openEntry}
            onBack={() => setBook(null)}
          />
        )}
        {canon && arcs && book === null && (
          <ArcCanvas
            theme={reading.theme}
            palette={reading.settings.palette}
            canon={canon}
            arcs={arcs}
            minVotes={minVotes}
            mode={mode}
            entries={entries}
            typeArcs={typeArcs}
            themeFilter={themeFilter}
            focusVerse={focus}
            focusXrefs={focusXrefs}
            focusEntry={panel?.kind === "entry" ? panel.i : null}
            link={link}
            onPickVerse={openVerse}
            onPickEntry={openEntry}
            onPickBook={setBook}
          />
        )}
        {(!canon || !arcs) && (
          <div className="absolute inset-0 grid place-items-center">
            <p className="font-display text-xl italic text-muted">Gathering 31,102 verses…</p>
          </div>
        )}

        {/* Title + mode */}
        <header className="pointer-events-none absolute left-0 top-0 flex w-full flex-wrap items-start justify-between gap-3 px-5 pt-5 md:gap-6 md:px-[3vw] md:pt-7">
          <div className="pointer-events-auto">
            <h1 className="font-display text-[clamp(1.7rem,3.4vw,3.25rem)] font-medium italic leading-[0.95] tracking-[-0.01em]">
              Types <span className="not-italic text-gold">&amp;</span> Shadows
            </h1>
            <p className="smallcaps mt-2 hidden text-meta text-muted sm:block">
              The Bible is the original hypertext
            </p>
            <div className="mt-3 md:mt-5">
              <ModeTabs mode={mode} onMode={changeMode} />
            </div>
            {mode === "all" && arcs && (
              <div className="mt-4">
                <VoteFilter step={voteStep} onStep={setVoteStep} visible={visibleArcs} />
              </div>
            )}
          </div>

          <div className="pointer-events-auto absolute right-5 top-5 flex items-center gap-2 md:static">
            {canon && <PassageSearch canon={canon} onGo={openVerse} className="hidden sm:block" inputClassName="w-44 focus:w-56" />}
            {canon && <BookPicker canon={canon} current={book} onPick={setBook} />}
            <TranslationPicker value={translation} onChange={changeTranslation} />
            <ReadingSettings settings={reading.settings} onChange={reading.update} />
            {arcs && <DownloadMapButton label onClick={() => setPosterOpen(true)} />}
            <AppButton label onClick={() => setAppOpen(true)} />
          </div>
        </header>

        {canon && book === null && !panel && (
          <p className="pointer-events-none absolute right-[3vw] top-24 hidden max-w-[19rem] text-right font-display text-[15px] italic leading-snug text-muted lg:block">
            “<RainbowVerse canon={canon} translation={translation} />”
            <span className="smallcaps mt-1 block not-italic font-serif text-meta text-muted">
              Genesis 9:13 · <TranslationMark id={translation} />
            </span>
          </p>
        )}
        <p className="pointer-events-auto absolute bottom-4 right-[3vw] hidden text-meta italic text-muted md:block">
          <Credit withSource />
        </p>
        <p className="pointer-events-auto absolute bottom-4 left-[3vw] hidden max-w-[62%] text-meta italic leading-snug text-muted md:block">
          Cross-references{" "}
          <a className="quiet-link" href="https://www.openbible.info/labs/cross-references/" target="_blank" rel="noopener noreferrer">
            OpenBible.info
          </a>{" "}
          (CC BY) · Scripture texts in the public domain, or used by permission:{" "}
          <a className="quiet-link" href="https://netbible.org" target="_blank" rel="noopener noreferrer">
            NET Bible®
          </a>{" "}
          © Biblical Studies Press
        </p>
      </div>

      {panel && canon && (
        <aside className="panel h-[56dvh] shrink-0 border-t border-parchment/10 bg-ink-2 md:h-auto md:w-[440px] md:border-l md:border-t-0 xl:w-[480px]">
          <button
            type="button"
            aria-label="Close panel"
            onClick={() => {
              setFocus(null);
              setPanel(null);
            }}
            className="icon-btn absolute right-4 top-4 z-10"
          >
            ×
          </button>
          {panel.kind === "reader" && readerAt && (
            <Reader
              canon={canon}
              translation={translation}
              book={readerAt.book}
              chapter={readerAt.chapter}
              focus={focus}
              xrefs={focusXrefs}
              entries={entries}
              prophecies={prophecies}
              onFocus={setFocus}
              onGo={openVerse}
              onOpenEntry={openEntry}
              onOpenProphecy={openProphecy}
              selected={pinned}
              onSelect={setPinned}
              onPreview={setPreview}
              onExploreBook={setBook}
              verseMap={
                focus !== null &&
                focusXrefs &&
                focusXrefs.length > 0 && (
                  <ReachStrip
                    canon={canon}
                    origin={focus}
                    targets={focusXrefs.map((x) => x[0])}
                    highlight={linkTo}
                    colors={mapColors}
                    className="h-[132px]"
                  />
                )
              }
            />
          )}
          {panel.kind === "entry" && (
            <TypeEntry
              canon={canon}
              translation={translation}
              entries={entries}
              index={panel.i}
              onOpenEntry={openEntry}
              onRead={openVerse}
            />
          )}
          {panel.kind === "prophecy" && (
            <TypeEntry
              canon={canon}
              translation={translation}
              entries={prophecies}
              index={panel.i}
              onOpenEntry={openProphecy}
              onRead={openVerse}
            />
          )}
          {panel.kind === "index" && (
            <TypeIndex
              canon={canon}
              translation={translation}
              entries={entries}
              prophecies={prophecies}
              collection={collection}
              onCollection={setCollection}
              themeFilter={themeFilter}
              onTheme={setThemeFilter}
              onOpenEntry={openEntry}
              onOpenProphecy={openProphecy}
            />
          )}
        </aside>
      )}
    </main>
  );
}

/** Genesis 9:13, the sign of the rainbow, in the chosen translation. */
function RainbowVerse({ canon, translation }: { canon: Canon; translation: TranslationId }) {
  return <>{useQuote(canon, translation, "Gen 9:13") ?? "\u00a0"}</>;
}
