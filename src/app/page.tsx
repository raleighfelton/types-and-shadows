import type { Metadata } from "next";
import Explorer from "@/components/Explorer";
import HomeFallback from "@/components/pages/HomeFallback";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Page() {
  return <Explorer fallback={<HomeFallback />} />;
}
