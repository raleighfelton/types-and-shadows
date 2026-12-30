import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Cormorant_Garamond, EB_Garamond, Literata } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import AnalyticsInit from "@/components/AnalyticsInit";
import { settingsScript } from "@/lib/settingsConfig";
import JsonLd from "@/components/pages/JsonLd";
import { APP_STORE_URL, AUTHOR_URL, SITE_NAME, SITE_URL, TAGLINE } from "@/lib/site";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
});

const garamond = EB_Garamond({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-garamond",
});

// Optional reading faces: loaded only when chosen.
const literata = Literata({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-literata",
  preload: false,
});

const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-atkinson",
  preload: false,
  // Next has no fallback metrics for this family; skip the size-adjust shim.
  adjustFontFallback: false,
});

const description = `${TAGLINE}. An interactive map of its types, shadows and cross-references, where every curated connection is one the New Testament makes itself.`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: `${SITE_NAME} · ${TAGLINE}`,
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: SITE_NAME,
    description,
  },
  twitter: { card: "summary_large_image", title: SITE_NAME, description },
  description,
  // Safari's banner for the iPhone app.
  itunes: { appId: "6831792356" },
  // Google Search Console (the HTML file in public/ is the other proof).
  verification: { google: "9rHlRviE1-p998G0E38MkosPrPPnEG2DtD8oVMQ8VNo" },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f5f1" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1220" },
  ],
};


const siteLd = [
  { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: SITE_URL, description },
  { "@context": "https://schema.org", "@type": "Person", name: "Raleigh Felton", url: AUTHOR_URL },
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE_NAME,
    applicationCategory: "ReferenceApplication",
    operatingSystem: "iOS, iPadOS, Web",
    url: SITE_URL,
    installUrl: APP_STORE_URL,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${cormorant.variable} ${garamond.variable} ${literata.variable} ${atkinson.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: settingsScript }} />
      </head>
      <body>
        {children}
        <JsonLd data={siteLd} />
        <Analytics />
        <AnalyticsInit />
      </body>
    </html>
  );
}
