import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connectionFor, description, heading, loadCanon, ownIds } from "@/lib/connections";
import { SITE_NAME } from "@/lib/site";
import type { Collection } from "@/lib/typology";
import ConnectionPage from "./ConnectionPage";

/** /types/[id] and /prophecies/[id] share everything but the collection. */
export function entryRoute(collection: Collection) {
  type Props = { params: Promise<{ id: string }> };
  const param = collection === "types" ? "type" : "prophecy";
  return {
    async generateStaticParams() {
      return ownIds(await loadCanon(), collection).map((id) => ({ id }));
    },
    async generateMetadata({ params }: Props): Promise<Metadata> {
      const { id } = await params;
      const canon = await loadCanon();
      const c = connectionFor(canon, collection, id);
      if (!c) return {};
      const title = `${heading(canon, c)} · ${SITE_NAME}`;
      const images = [{ url: `/card?${param}=${c.entry.id}&f=wide`, width: 1200, height: 630, alt: c.entry.title }];
      return {
        title,
        description: description(c),
        alternates: { canonical: c.path },
        openGraph: { title, description: description(c), images, type: "article", siteName: SITE_NAME, url: c.path },
        twitter: { card: "summary_large_image", title, description: description(c), images },
      };
    },
    async Page({ params }: Props) {
      const { id } = await params;
      const canon = await loadCanon();
      const c = connectionFor(canon, collection, id);
      if (!c || c.entry.collection !== collection) notFound();
      return <ConnectionPage canon={canon} c={c} />;
    },
  };
}
