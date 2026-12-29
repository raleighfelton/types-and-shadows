import Link from "next/link";
import { connections, loadCanon } from "@/lib/connections";
import { APP_LIVE, APP_STORE_URL, TAGLINE, TITLE_PARTS } from "@/lib/site";
import { COLLECTIONS, type Collection } from "@/lib/typology";

/**
 * The front page as plain HTML: what the map shows, as text and links. The
 * interactive map replaces it as soon as the app mounts; crawlers that don't
 * run scripts, and anyone on a slow connection, get this.
 */
export default async function HomeFallback() {
  const canon = await loadCanon();
  const all = connections(canon);
  const rows = (collection: Collection) =>
    all
      .filter((c) => c.all.some((e) => e.collection === collection))
      .map((c) => ({ path: c.path, entry: c.all.find((e) => e.collection === collection)! }));
  return (
    <div className="late mx-auto max-w-3xl px-6 py-12 text-parchment">
      <p className="font-display text-[2.4rem] leading-none">
        {TITLE_PARTS[0]}
        <span className="text-gold">{TITLE_PARTS[1]}</span>
        {TITLE_PARTS[2]}
      </p>
      <p className="smallcaps mt-2 text-[13px] text-muted">{TAGLINE}</p>
      <h1 className="mt-8 font-display text-[1.9rem] leading-tight text-parchment">
        An interactive map of the Bible&apos;s types, shadows and cross-references, where every curated connection is one the New
        Testament makes itself.
      </h1>
      <p className="mt-4 text-[17px] leading-relaxed text-soft [text-wrap:pretty]">
        {COLLECTIONS.types.intro} Click any chapter to read it in a public-domain translation, and any verse to see where it
        connects: about 300,000 cross-references from OpenBible.info.
      </p>
      <p className="mt-4 text-[15px] text-muted">
        <Link className="quiet-link" href="/types">All {rows("types").length} types</Link> ·{" "}
        <Link className="quiet-link" href="/prophecies">All {rows("prophecies").length} prophecies</Link> ·{" "}
        <Link className="quiet-link" href="/books">Book by book</Link>
        {APP_LIVE && (
          <>
            {" "}
            ·{" "}
            <a className="quiet-link" href={APP_STORE_URL}>
              Free for iPhone and iPad
            </a>
          </>
        )}
      </p>
      <div className="mt-10 grid gap-10 sm:grid-cols-2">
        {(["types", "prophecies"] as const).map((collection) => (
          <section key={collection}>
            <h2 className="smallcaps mb-2 text-[13px] text-parchment/80">{COLLECTIONS[collection].label}</h2>
            <ul>
              {rows(collection).map(({ path, entry }) => (
                <li key={entry.id} className="border-b border-parchment/[0.06] py-[6px] text-[15px]">
                  <Link className="hover:text-gold" href={path}>
                    {entry.title}
                  </Link>{" "}
                  <span className="text-meta text-muted">
                    {entry.shadow[0].label} → {entry.anchor.label}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
