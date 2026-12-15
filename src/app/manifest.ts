import type { MetadataRoute } from "next";
import { PALETTE_COLORS } from "@/lib/settingsConfig";
import { SITE_NAME, TAGLINE } from "@/lib/site";

// Makes the site installable as a desktop app: "Add to Dock" in Safari,
// "Install" in Chrome and Edge. It opens in its own window with its own icon.
// There is no service worker, so it still needs a connection.
export default function manifest(): MetadataRoute.Manifest {
  const ink = PALETTE_COLORS.lapis.dark.ink;
  return {
    id: "/",
    name: SITE_NAME,
    short_name: SITE_NAME,
    description: `${TAGLINE}. An interactive map of its types, shadows and cross-references.`,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: ink,
    theme_color: ink,
    categories: ["books", "education", "reference"],
    icons: [
      { src: "/app-icon/192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/app-icon/512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/app-icon/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
