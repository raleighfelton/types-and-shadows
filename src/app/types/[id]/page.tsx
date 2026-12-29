import { entryRoute } from "@/components/pages/entryRoute";

const route = entryRoute("types");
export const dynamicParams = false;
export const generateStaticParams = route.generateStaticParams;
export const generateMetadata = route.generateMetadata;
export default route.Page;
