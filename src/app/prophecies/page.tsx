import { IndexPage, indexMetadata } from "@/components/pages/IndexPage";

export const metadata = indexMetadata("prophecies");
export default function Page() {
  return <IndexPage collection="prophecies" />;
}
