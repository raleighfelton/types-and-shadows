import type { MetadataRoute } from "next";
import { bookGuides, connections, loadCanon } from "@/lib/connections";
import { SITE_URL } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const canon = await loadCanon();
  const url = (path: string, priority: number) => ({ url: `${SITE_URL}${path}`, priority });
  return [
    url("/", 1),
    url("/types", 0.9),
    url("/prophecies", 0.9),
    url("/books", 0.8),
    ...connections(canon).map((c) => url(c.path, 0.7)),
    ...bookGuides(canon).map((g) => url(`/books/${g.slug}`, 0.6)),
    url("/privacy", 0.2),
  ];
}
