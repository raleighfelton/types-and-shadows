"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics";
import { APP_LIVE, APP_STORE_URL } from "@/lib/site";
import { type Entry, THEMES } from "@/lib/typology";
import { Icon, Sheet } from "./Controls";

// Shown once, on a first visit: what the types are, and four to start with.
// Closing it in any way (a choice, ×, the backdrop, Escape) means it never
// shows again on this browser.

export const WELCOME_KEY = "welcomed";
const FEATURED = ["passover", "serpent", "jonah", "melchizedek"];

export default function Welcome({
  entries,
  onOpenEntry,
  onTypes,
  onMap,
  onClose,
}: {
  entries: Entry[];
  onOpenEntry: (i: number) => void;
  onTypes: () => void;
  onMap: () => void;
  onClose: () => void;
}) {
  useEffect(() => track("welcome_shown"), []);

  const finish = (choice: string, then?: () => void) => {
    localStorage.setItem(WELCOME_KEY, "1");
    track("welcome_action", { choice });
    onClose();
    then?.();
  };

  return (
    <Sheet title="Types & Shadows" onClose={() => finish("dismissed")}>
      <div className="-mt-1 space-y-5 short:space-y-3">
        <div className="space-y-3">
          <p className="font-display text-[1.9rem] font-medium leading-[1.1] text-parchment short:text-[1.6rem]">Only what the New Testament itself says.</p>
          <p className="text-[16px] leading-relaxed text-soft [text-wrap:pretty] short:text-[15px] short:leading-snug">
            Fifty-eight types and shadows: the Old Testament people, events and objects the New Testament says point to Christ. Each one shows
            the shadow, the substance, and the verse that makes the connection.
          </p>
        </div>

        <div>
          <p className="smallcaps mb-2 text-meta text-muted">Start with one</p>
          <ul className="space-y-2 short:space-y-1.5">
            {FEATURED.map((id) => {
              const i = entries.findIndex((e) => e.id === id);
              if (i < 0) return null;
              const e = entries[i];
              return (
                <li key={id} style={{ "--c": THEMES[e.theme].color } as React.CSSProperties}>
                  <button
                    type="button"
                    onClick={() => finish(`type:${id}`, () => onOpenEntry(i))}
                    className="group flex w-full items-center gap-3 rounded-lg bg-ink px-3.5 py-2.5 text-left short:py-1.5 transition-colors hover:bg-parchment/[0.06]"
                  >
                    <i className="h-8 w-[3px] shrink-0 rounded-full bg-[var(--cc)]" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-[1.25rem] leading-tight text-parchment group-hover:text-[var(--ct)]">{e.title}</span>
                      <span className="block text-[13px] italic text-muted">
                        {e.shadow[0].label} → {e.anchor.label}
                      </span>
                    </span>
                    <span aria-hidden className="text-[var(--ct)]">
                      →
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <p className="text-[14px] italic leading-snug text-muted [text-wrap:pretty] short:hidden">
          Around them: the whole Bible as one map of 340,000 cross-references, and a reader that follows every link.
        </p>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => finish("types", onTypes)}
            className="smallcaps grid h-11 flex-1 place-items-center rounded-full bg-gold px-5 text-[14px] text-ink transition-[transform,background-color] duration-150 hover:bg-parchment active:scale-[0.98]"
          >
            See all the types
          </button>
          <button
            type="button"
            onClick={() => finish("map", onMap)}
            className="smallcaps grid h-11 flex-1 place-items-center rounded-full border border-parchment/20 px-5 text-[14px] text-parchment transition-colors hover:border-parchment/40"
          >
            Explore the map
          </button>
        </div>

        {APP_LIVE && (
          <a
            href={APP_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => finish("app")}
            className="group flex items-center gap-2.5 text-[14px] text-soft transition-colors hover:text-parchment"
          >
            <Icon name="phone" />
            <span>
              Also free for iPhone and iPad. <span className="smallcaps text-meta text-gold group-hover:text-parchment">Get the app →</span>
            </span>
          </a>
        )}
      </div>
    </Sheet>
  );
}
