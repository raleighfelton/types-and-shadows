import { entryRoute } from "@/components/pages/entryRoute";

// Prophecies that share an anchor with a type redirect to the type's page (next.config).
const route = entryRoute("prophecies");
export const dynamicParams = false;
export const generateStaticParams = route.generateStaticParams;
export const generateMetadata = route.generateMetadata;
export default route.Page;
