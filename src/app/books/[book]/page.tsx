import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConnectionRows } from "@/components/pages/ConnectionList";
import JsonLd from "@/components/pages/JsonLd";
import Shell from "@/components/pages/Shell";
import { type Connection, bookBySlug, bookGuides, bookSlug, inBook, loadCanon } from "@/lib/connections";
import { SITE_NAME, SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ book: string }> };

export const dynamicParams = false;
export async function generateStaticParams() {
  return bookGuides(await loadCanon()).map((g) => ({ book: g.slug }));
}

function copy(name: string, nt: boolean, n: number) {
  const h1 = nt ? `The Old Testament in ${name}` : `${name} in the New Testament`;
  const description = nt
    ? `${n} Old Testament types and prophecies ${name} connects to Christ, each with the verse where ${name} draws the connection.`
    : `${n} passages in ${name} the New Testament names as types of Christ or says were fulfilled in him, each with the New Testament verse that says so.`;
  return { h1, description };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { book: slug } = await params;
  const canon = await loadCanon();
  const book = bookBySlug(canon, slug);
  if (book < 0) return {};
  const b = canon.books[book];
  const { h1, description } = copy(b.name, b.nt, inBook(canon, book).length);
  return { title: `${h1} · ${SITE_NAME}`, description, alternates: { canonical: `/books/${slug}` } };
}

export default async function Page({ params }: Props) {
  const { book: slug } = await params;
  const canon = await loadCanon();
  const book = bookBySlug(canon, slug);
  if (book < 0) notFound();
  const b = canon.books[book];
  const list = inBook(canon, book);
  if (!list.length) notFound();
  const { h1, description } = copy(b.name, b.nt, list.length);
  // Group by the chapter on this book's side, in order.
  const side = (c: Connection) => (b.nt ? c.substance : c.shadow).filter((p) => p.ref.book === book);
  const chapters = new Map<number, Connection[]>();
  for (const c of list) for (const ch of new Set(side(c).map((p) => p.ref.chapter))) chapters.set(ch, [...(chapters.get(ch) ?? []), c]);
  const ordered = [...chapters.keys()].sort((x, y) => x - y);
  const others = bookGuides(canon).filter((g) => g.nt === b.nt && g.book !== book).sort((x, y) => y.count - x.count).slice(0, 8);
  return (
    <Shell crumbs={[{ name: "Books", href: "/books" }, { name: b.name, href: `/books/${slug}` }]}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: h1,
          description,
          url: `${SITE_URL}/books/${slug}`,
          isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
          hasPart: list.map((c) => ({ "@type": "Article", headline: c.entry.title, url: `${SITE_URL}${c.path}` })),
        }}
      />
      <p className="smallcaps text-[13px] text-muted">{b.nt ? "New Testament" : "Old Testament"} · {list.length} connections</p>
      <h1 className="mt-2 font-display text-[2.2rem] leading-[1.1] text-parchment sm:text-[2.6rem]">{h1}</h1>
      <p className="mt-6 text-[18px] leading-relaxed text-soft [text-wrap:pretty]">{description}</p>
      <p className="mt-3 text-[15px] text-muted">
        Only connections the New Testament makes itself are counted. Nothing here rests on tradition or on a reading of the Old Testament alone.
      </p>
      <div className="mt-10 space-y-8">
        {ordered.map((ch) => (
          <section key={ch}>
            <h2 className="smallcaps mb-1 flex items-baseline justify-between text-[13px] text-parchment/80">
              {b.name} {ch}
              <Link className="quiet-link font-serif text-meta not-italic text-muted" href={`/#${b.osis}.${ch}.1`}>
                Read the chapter →
              </Link>
            </h2>
            <ConnectionRows
              list={chapters.get(ch)!}
              sub={(c) => (b.nt ? `${c.shadow[0].label} → ${side(c)[0].label}` : `${side(c)[0].label} → ${c.anchor.label}`)}
            />
          </section>
        ))}
      </div>
      {others.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-xl text-parchment">Other {b.nt ? "New" : "Old"} Testament books</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-soft">
            {others.map((g, i) => (
              <span key={g.slug}>
                {i > 0 && " · "}
                <Link className="quiet-link" href={`/books/${g.slug}`}>
                  {g.name}
                </Link>{" "}
                <span className="text-muted">{g.count}</span>
              </span>
            ))}
          </p>
        </section>
      )}
    </Shell>
  );
}
