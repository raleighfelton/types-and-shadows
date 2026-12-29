import Link from "next/link";
import { type Connection } from "@/lib/connections";
import { THEMES, type ThemeId } from "@/lib/typology";

/** Links to connection pages, grouped under their theme (colored like the map). */
export function ThemedList({ list, themes }: { list: Connection[]; themes: ThemeId[] }) {
  return (
    <div className="space-y-8">
      {themes.map((th) => {
        const group = list.filter((c) => c.entry.theme === th);
        if (!group.length) return null;
        return (
          <section key={th} id={th} className="scroll-mt-6" style={{ "--c": THEMES[th].color } as React.CSSProperties}>
            <h2 className="smallcaps mb-2 flex items-center gap-2 text-[13px] text-parchment/80">
              <i className="h-2 w-2 rounded-full bg-[var(--cc)]" />
              {THEMES[th].label}
              <span className="text-muted">{group.length}</span>
            </h2>
            <ConnectionRows list={group} />
          </section>
        );
      })}
    </div>
  );
}

export function ConnectionRows({ list, sub }: { list: Connection[]; sub?: (c: Connection) => string }) {
  return (
    <ul>
      {list.map((c) => (
        <li key={c.path}>
          <Link
            href={c.path}
            className="group flex items-baseline justify-between gap-4 border-b border-parchment/[0.06] py-[7px]"
          >
            <span className="text-[16px] text-parchment group-hover:text-gold">{c.entry.title}</span>
            <span className="shrink-0 text-right text-meta text-muted">{sub ? sub(c) : `${c.shadow[0].label} → ${c.anchor.label}`}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
