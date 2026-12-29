import type { Metadata } from "next";
import Link from "next/link";
import Shell from "@/components/pages/Shell";
import { bookGuides, loadCanon } from "@/lib/connections";
import { SITE_NAME } from "@/lib/site";

const h1 = "The Old Testament in the New, book by book";
const description =
  "Which Old Testament books the New Testament draws its types and fulfilled prophecies from, and which New Testament books make the connections. Counts from the curated map.";

export const metadata: Metadata = { title: `${h1} · ${SITE_NAME}`, description, alternates: { canonical: "/books" } };

export default async function Page() {
  const canon = await loadCanon();
  const guides = bookGuides(canon);
  const half = (nt: boolean) => guides.filter((g) => g.nt === nt).sort((a, b) => b.count - a.count);
  return (
    <Shell crumbs={[{ name: "Books", href: "/books" }]}>
      <p className="smallcaps text-[13px] text-muted">Books · {guides.length}</p>
      <h1 className="mt-2 font-display text-[2.2rem] leading-[1.1] text-parchment sm:text-[2.6rem]">{h1}</h1>
      <p className="mt-6 text-[18px] leading-relaxed text-soft [text-wrap:pretty]">{description}</p>
      <div className="mt-10 grid gap-10 sm:grid-cols-2">
        {[false, true].map((nt) => (
          <section key={String(nt)}>
            <h2 className="smallcaps mb-2 text-[13px] text-parchment/80">{nt ? "New Testament books that make the connection" : "Old Testament books the connections come from"}</h2>
            <ul>
              {half(nt).map((g) => (
                <li key={g.slug}>
                  <Link href={`/books/${g.slug}`} className="group flex items-baseline justify-between gap-4 border-b border-parchment/[0.06] py-[7px]">
                    <span className="text-[16px] text-parchment group-hover:text-gold">{g.name}</span>
                    <span className="text-meta text-muted">{g.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Shell>
  );
}
