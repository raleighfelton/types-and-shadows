import { IndexPage, indexMetadata } from "@/components/pages/IndexPage";

export const metadata = indexMetadata("types");
export default function Page() {
  return <IndexPage collection="types" />;
}
