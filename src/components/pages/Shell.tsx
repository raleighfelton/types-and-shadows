import Link from "next/link";
import { Credit } from "@/components/Controls";
import { APP_LIVE, APP_STORE_URL, SITE_NAME, SITE_URL, TITLE_PARTS } from "@/lib/site";
import JsonLd from "./JsonLd";

export type Crumb = { name: string; href: string };

/** The frame around every content page: brand, section links, breadcrumbs, credits. */
export default function Shell({ crumbs = [], children }: { crumbs?: Crumb[]; children: React.ReactNode }) {
  const trail: Crumb[] = [{ name: SITE_NAME, href: "/" }, ...crumbs];
  return (
    <div className="min-h-dvh bg-ink text-parchment">
      <header className="mx-auto flex max-w-3xl flex-col gap-3 px-6 pt-7 sm:flex-row sm:items-baseline sm:justify-between">
        <Link href="/" className="font-display text-[1.35rem] leading-none">
          {TITLE_PARTS[0]}
          <span className="not-italic text-gold">{TITLE_PARTS[1]}</span>
          {TITLE_PARTS[2]}
        </Link>
        <nav aria-label="Sections" className="smallcaps flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
          <Link className="hover:text-parchment" href="/types">Types</Link>
          <Link className="hover:text-parchment" href="/prophecies">Prophecies</Link>
          <Link className="hover:text-parchment" href="/books">Books</Link>
          <Link className="hover:text-parchment" href="/">Map</Link>
        </nav>
      </header>
      {crumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mx-auto mt-8 max-w-3xl px-6 text-meta text-muted">
          <ol className="flex flex-wrap gap-x-2">
            {trail.map((c, i) => (
              <li key={c.href} className="flex gap-x-2">
                {i > 0 && <span aria-hidden>›</span>}
                {i < trail.length - 1 ? (
                  <Link className="quiet-link" href={c.href}>{c.name}</Link>
                ) : (
                  <span aria-current="page">{c.name}</span>
                )}
              </li>
            ))}
          </ol>
          <JsonLd
            data={{
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: trail.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${SITE_URL}${c.href}` })),
            }}
          />
        </nav>
      )}
      <main className="mx-auto max-w-3xl px-6 pb-16 pt-6">{children}</main>
      <footer className="mx-auto max-w-3xl space-y-2 border-t border-parchment/10 px-6 pb-12 pt-6 text-meta italic leading-snug text-muted">
        <p>
          Free, with no ads and no purchases. Scripture on these pages is the King James Version, public domain. Cross-references{" "}
          <a className="quiet-link" href="https://www.openbible.info/labs/cross-references/" target="_blank" rel="noopener noreferrer">
            OpenBible.info
          </a>{" "}
          (CC BY).
        </p>
        <p>
          <Credit withSource />
          {APP_LIVE && (
            <>
              {" · "}
              <a className="quiet-link" href={APP_STORE_URL} target="_blank" rel="noopener noreferrer">
                Free for iPhone and iPad
              </a>
            </>
          )}
          {" · "}
          <Link className="quiet-link" href="/privacy">Privacy</Link>
        </p>
      </footer>
    </div>
  );
}
