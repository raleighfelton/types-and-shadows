import { Fragment } from "react";
import Link from "next/link";
import type { Canon } from "@/lib/bible";
import {
  type Connection,
  PAGE_TRANSLATION,
  answer,
  bookSlug,
  chapterLabel,
  connections,
  description,
  faqs,
  heading,
  inBook,
  kicker,
  mapHash,
  neighbours,
  themeLabel,
  tierOf,
  verseHash,
  verses,
} from "@/lib/connections";
import { APP_LIVE, APP_STORE_URL, SITE_NAME, SITE_URL } from "@/lib/site";
import { COLLECTIONS, THEMES } from "@/lib/typology";
import { ConnectionRows } from "./ConnectionList";
import JsonLd from "./JsonLd";
import Shell from "./Shell";

/** One Old Testament to New Testament connection, as a readable page. */
export default async function ConnectionPage({ canon, c }: { canon: Canon; c: Connection }) {
  const e = c.entry;
  const C = COLLECTIONS[e.collection];
  const h1 = heading(canon, c);
  const lead = answer(c);
  const qa = faqs(canon, c);
  const { prev, next } = neighbours(canon, c);
  const otBook = c.shadow[0].ref.book;
  const ntBook = c.anchor.ref.book;
  const sameTheme = connections(canon).filter((x) => x !== c && x.entry.theme === e.theme).slice(0, 6);
  const sameOt = inBook(canon, otBook).filter((x) => x !== c).slice(0, 6);
  const sameNt = inBook(canon, ntBook).filter((x) => x !== c).slice(0, 6);
  const shadowText = await Promise.all(c.shadow.map(async (p) => ({ p, v: await verses(canon, p) })));
  const substanceText = await Promise.all(c.substance.map(async (p) => ({ p, v: await verses(canon, p) })));
  const color = THEMES[e.theme].color;

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: h1,
      description: description(c),
      about: ["Biblical typology", e.title, c.anchor.label],
      citation: [...c.shadow, ...c.substance].map((p) => p.label),
      author: { "@type": "Person", name: "Raleigh Felton", url: "https://raleighfelton.com" },
      isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
      mainEntityOfPage: `${SITE_URL}${c.path}`,
      image: `${SITE_URL}/card?${e.collection === "types" ? "type" : "prophecy"}=${e.id}&f=wide`,
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: qa.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];

  return (
    <Shell crumbs={[{ name: e.collection === "types" ? "Types" : "Prophecies", href: `/${e.collection}` }, { name: e.title, href: c.path }]}>
      <JsonLd data={jsonLd} />
      <article style={{ "--c": color } as React.CSSProperties}>
        <p className="smallcaps flex items-center gap-2 text-[13px] text-muted">
          <i className="h-2 w-2 rounded-full bg-[var(--cc)]" />
          {kicker(c)} · {themeLabel(e)}
        </p>
        <h1 className="mt-2 font-display text-[2.2rem] leading-[1.1] text-parchment sm:text-[2.6rem]">{h1}</h1>
        <p className="mt-6 text-[18px] leading-relaxed text-soft [text-wrap:pretty]">{lead}</p>

        <dl className="mt-8 grid grid-cols-[6.5rem_1fr] gap-x-4 gap-y-2 border-y border-parchment/10 py-4 text-[15px]">
          <dt className="smallcaps pt-[2px] text-meta text-gold">{C.left}</dt>
          <dd className="text-soft">{c.shadow.map((p) => p.label).join(", ")}</dd>
          <dt className="smallcaps pt-[2px] text-meta text-gold">{C.right}</dt>
          <dd className="text-soft">{c.substance.map((p) => p.label).join(", ")}</dd>
          <dt className="smallcaps pt-[2px] text-meta text-gold">Anchor</dt>
          <dd className="text-soft">{c.anchor.label}</dd>
          {c.all.map((x) => (
            <Fragment key={x.id}>
              <dt className="smallcaps pt-[2px] text-meta text-gold">{c.all.length > 1 ? `${COLLECTIONS[x.collection].kicker} tier` : "Tier"}</dt>
              <dd className="text-soft">
                {tierOf(x).label}
                <span className="text-muted"> · {tierOf(x).description}</span>
              </dd>
            </Fragment>
          ))}
          {e.word && (
            <>
              <dt className="smallcaps pt-[2px] text-meta text-gold">The word</dt>
              <dd className="text-soft">{e.word}</dd>
            </>
          )}
        </dl>

        <Passages title={`${C.left}: the Old Testament`} items={shadowText} />
        <Passages title={`${C.right}: the New Testament`} items={substanceText} anchor={c.anchor.label} />

        <section className="mt-10">
          <h2 className="font-display text-2xl text-parchment">What the New Testament does with it</h2>
          <div className="mt-3 space-y-3 text-[17px] leading-relaxed text-soft [text-wrap:pretty]">
            {c.all.map((x) => (
              <p key={x.id}>
                {c.all.length > 1 ? `As a ${COLLECTIONS[x.collection].one}, "${x.title}" is ` : "This entry is "}
                <strong className="font-semibold text-parchment">{tierOf(x).label.toLowerCase()}</strong>: {tierOf(x).description}
                {x.word ? ` The word the New Testament uses is ${x.word}.` : ""}
              </p>
            ))}
            <p>
              {chapterLabel(canon, c.shadow[0])} is taken up in {chapterLabel(canon, c.anchor)}
              {c.substance.length > 1 ? `, and the same connection is made in ${c.substance.slice(1).map((p) => p.label).join(", ")}` : ""}.
              Read the whole chapter on either side to see the connection in its setting.
            </p>
          </div>
        </section>

        <section className="mt-10">
          <h2 className="font-display text-2xl text-parchment">Questions</h2>
          <dl className="mt-3 space-y-4">
            {qa.map((f) => (
              <div key={f.q}>
                <dt className="text-[17px] font-semibold text-parchment">{f.q}</dt>
                <dd className="mt-1 text-[16px] leading-relaxed text-soft">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="mt-10 rounded-md border border-parchment/10 bg-ink-2 px-5 py-4">
          <p className="smallcaps text-meta text-muted">See it on the map</p>
          <p className="mt-1 text-[16px] leading-relaxed text-soft">
            <Link className="link-btn underline decoration-parchment/20" href={mapHash(e)}>
              Open this connection on the interactive map
            </Link>
            , where every colored arc is a connection the New Testament makes itself.
            {APP_LIVE && (
              <>
                {" "}
                Also{" "}
                <a className="link-btn underline decoration-parchment/20" href={APP_STORE_URL} target="_blank" rel="noopener noreferrer">
                  free for iPhone and iPad
                </a>
                .
              </>
            )}
          </p>
        </section>

        <Related title={`More in ${themeLabel(e)}`} list={sameTheme} href={`/${e.collection}#${e.theme}`} />
        <Related title={`More from ${canon.books[otBook].name}`} list={sameOt} href={`/books/${bookSlug(canon, otBook)}`} />
        <Related title={`More in ${canon.books[ntBook].name}`} list={sameNt} href={`/books/${bookSlug(canon, ntBook)}`} />

        <nav aria-label="Previous and next" className="mt-10 flex justify-between gap-6 text-[15px]">
          {prev ? (
            <Link className="quiet-link text-soft" href={prev.path}>
              ← {prev.entry.title}
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link className="quiet-link text-right text-soft" href={next.path}>
              {next.entry.title} →
            </Link>
          )}
        </nav>
      </article>
    </Shell>
  );
}

function Passages({
  title,
  items,
  anchor,
}: {
  title: string;
  items: { p: Connection["shadow"][number]; v: Awaited<ReturnType<typeof verses>> }[];
  anchor?: string;
}) {
  return (
    <section className="mt-10">
      <h2 className="font-display text-2xl text-parchment">{title}</h2>
      {items.map(({ p, v }) => (
        <figure key={p.label} className="mt-5">
          <figcaption className="flex items-baseline justify-between gap-4">
            <span className="smallcaps text-[13px] text-parchment/80">
              {p.label}
              {anchor === p.label && <span className="text-gold"> · anchor</span>}
            </span>
            <Link className="quiet-link text-meta text-muted" href={verseHash(v[0])}>
              Read in context →
            </Link>
          </figcaption>
          <blockquote className="scripture mt-2">
            {v.map((x) => (
              <span key={x.id}>
                <sup>{x.n}</sup>
                {x.text}{" "}
              </span>
            ))}
            <span className="smallcaps text-meta text-muted">({PAGE_TRANSLATION})</span>
          </blockquote>
        </figure>
      ))}
    </section>
  );
}

function Related({ title, list, href }: { title: string; list: Connection[]; href: string }) {
  if (!list.length) return null;
  return (
    <section className="mt-10">
      <h2 className="flex items-baseline justify-between font-display text-xl text-parchment">
        {title}
        <Link className="quiet-link font-serif text-meta not-italic text-muted" href={href}>
          All →
        </Link>
      </h2>
      <ConnectionRows list={list} />
    </section>
  );
}
