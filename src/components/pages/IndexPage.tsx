import type { Metadata } from "next";
import Link from "next/link";
import { connections, loadCanon } from "@/lib/connections";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { COLLECTIONS, type Collection, themesOf, tiersOf } from "@/lib/typology";
import { ThemedList } from "./ConnectionList";
import JsonLd from "./JsonLd";
import Shell from "./Shell";

const COPY: Record<Collection, { h1: string; description: string }> = {
  types: {
    h1: "Types and shadows of Christ in the Old Testament",
    description:
      "Every type and shadow of Christ the New Testament itself names or states, with the Old Testament passage, the New Testament passage, and the verse that draws the connection.",
  },
  prophecies: {
    h1: "Old Testament prophecies the New Testament says were fulfilled in Christ",
    description:
      "Every Old Testament prophecy the New Testament says was fulfilled in Jesus, or quotes and applies to him, with the promise, the fulfilment, and the verse that makes the claim.",
  },
};

export function indexMetadata(collection: Collection): Metadata {
  const { h1, description } = COPY[collection];
  return { title: `${h1} · ${SITE_NAME}`, description, alternates: { canonical: `/${collection}` } };
}

/** /types and /prophecies: every entry in the collection, grouped by theme. */
export async function IndexPage({ collection }: { collection: Collection }) {
  const canon = await loadCanon();
  const C = COLLECTIONS[collection];
  const list = connections(canon).filter((c) => c.all.some((e) => e.collection === collection));
  // Show each entry under its own theme and title, even when it shares a page.
  const rows = list.map((c) => {
    const e = c.all.find((x) => x.collection === collection)!;
    return { ...c, entry: e };
  });
  const { h1, description } = COPY[collection];
  return (
    <Shell crumbs={[{ name: collection === "types" ? "Types" : "Prophecies", href: `/${collection}` }]}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: h1,
          description,
          url: `${SITE_URL}/${collection}`,
          isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
          hasPart: rows.map((c) => ({ "@type": "Article", headline: c.entry.title, url: `${SITE_URL}${c.path}` })),
        }}
      />
      <p className="smallcaps text-[13px] text-muted">{C.label} · {rows.length}</p>
      <h1 className="mt-2 font-display text-[2.2rem] leading-[1.1] text-parchment sm:text-[2.6rem]">{h1}</h1>
      <p className="mt-6 text-[18px] leading-relaxed text-soft [text-wrap:pretty]">{C.intro}</p>
      <dl className="mt-5 space-y-3">
        {Object.values(tiersOf(collection)).map((t) => (
          <div key={t.label} className="grid grid-cols-[5.5rem_1fr] gap-3">
            <dt className="smallcaps pt-[2px] text-meta text-gold">{t.label}</dt>
            <dd className="text-[15px] leading-snug text-soft">{t.description}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 text-[15px] text-muted">
        Each one is also an arc on the{" "}
        <Link className="quiet-link" href="/">
          interactive map
        </Link>
        .
      </p>
      <div className="mt-10">
        <ThemedList list={rows} themes={themesOf(collection)} />
      </div>
    </Shell>
  );
}
