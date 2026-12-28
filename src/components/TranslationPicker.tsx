"use client";

import { usePopover } from "@/lib/usePopover";
import { CREDITED, TRANSLATIONS, type TranslationId } from "@/lib/bible";

/** The short name shown in the control: the id, unless a translation sets a label. */
function shortLabel(id: TranslationId): string {
  const t = TRANSLATIONS.find((x) => x.id === id) as { label?: string } | undefined;
  return t?.label ?? id;
}

export default function TranslationPicker({
  value,
  onChange,
}: {
  value: TranslationId;
  onChange: (t: TranslationId) => void;
}) {
  const { open, setOpen, ref } = usePopover();

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="control smallcaps flex items-center gap-2"
      >
        <span className="text-muted">Text</span>
        <span className="text-parchment">{shortLabel(value)}</span>
        <svg width="9" height="6" viewBox="0 0 9 6" className={`transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="M1 1l3.5 3.5L8 1" stroke="currentColor" fill="none" strokeWidth="1.2" />
        </svg>
      </button>
      {open && (
        <ul
          role="listbox"
          className="popover absolute right-0 top-[calc(100%+8px)] z-30 max-h-[min(80vh,calc(100dvh-5rem))] w-72 overflow-y-auto py-2"
        >
          {TRANSLATIONS.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                role="option"
                aria-selected={t.id === value}
                disabled={!t.available}
                onClick={() => {
                  onChange(t.id);
                  setOpen(false);
                }}
                className="group flex w-full items-baseline gap-3 px-4 py-2 text-left enabled:hover:bg-parchment/5 disabled:cursor-not-allowed"
              >
                <span
                  className={`smallcaps w-11 shrink-0 text-sm ${
                    t.id === value ? "text-gold" : t.available ? "text-parchment" : "text-muted"
                  }`}
                >
                  {shortLabel(t.id)}
                </span>
                <span className="min-w-0">
                  <span className={`block text-[15px] leading-snug ${t.available ? "text-parchment/90" : "text-muted"}`}>
                    {t.name}
                  </span>
                  <span className="block text-xs italic text-muted">
                    {t.note}
                  </span>
                </span>
              </button>
            </li>
          ))}
          <li className="mt-2 border-t border-parchment/10 px-4 pb-2 pt-3 text-[12px] italic leading-snug text-muted">
            <span className="smallcaps block not-italic text-meta">About the text</span>
            <p className="mt-1">
              Most of these are in the public domain. The others are shared freely by their publishers or used with
              their written permission. Types &amp; Shadows is free, has no ads or purchases, and never sends Scripture
              text to AI services.
            </p>
            {CREDITED.map((t) => (
              <p key={t.id} className="mt-1.5">
                {t.copyright}
                {t.url && (
                  <>
                    {" "}
                    <a className="quiet-link" href={t.url} target="_blank" rel="noopener noreferrer">
                      {new URL(t.url).host}
                    </a>
                  </>
                )}
              </p>
            ))}
          </li>
        </ul>
      )}
    </div>
  );
}
