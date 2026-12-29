import type { NextConfig } from "next";
import prophecies from "./src/data/prophecies.json";
import typology from "./src/data/typology.json";

// A prophecy that shares its anchor verse with a type is the same connection, so it has one page.
const typeByAnchor = new Map(typology.entries.map((e) => [e.anchor, e.id]));
const mergedProphecies = prophecies.entries.flatMap((p) => {
  const type = typeByAnchor.get(p.anchor);
  return type ? [{ source: `/prophecies/${p.id}`, destination: `/types/${type}`, permanent: true }] : [];
});

const nextConfig: NextConfig = {
  devIndicators: false,
  // Lets phones on the same Wi-Fi load the dev server.
  allowedDevOrigins: ["10.0.0.*", "192.168.*.*"],
  // Share images read these fonts from disk at request time.
  outputFileTracingIncludes: { "/**": ["./src/og/fonts/**"] },
  redirects: async () => mergedProphecies,
  // iOS reads this file to open typesandshadows.app links in the app.
  headers: async () => [
    {
      source: "/.well-known/apple-app-site-association",
      headers: [{ key: "Content-Type", value: "application/json" }],
    },
  ],
};

export default nextConfig;
