import { ImageResponse } from "next/og";
import { PALETTE_COLORS } from "@/lib/settingsConfig";
import { IconArt } from "@/og/icon";

// The installed app's icons (see manifest.ts), drawn from the site's own icon
// and built once at deploy time.
//   192.png, 512.png    the icon as it is, rounded corners on a clear ground
//   maskable-512.png    full bleed, with the art inside the safe zone, for
//                       systems that cut the icon to their own shape
const ICONS: Record<string, { size: number; maskable?: boolean }> = {
  "192.png": { size: 192 },
  "512.png": { size: 512 },
  "maskable-512.png": { size: 512, maskable: true },
};

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(ICONS).map((name) => ({ name }));

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const icon = ICONS[(await params).name];
  if (!icon) return new Response("Not found", { status: 404 });
  const { size, maskable } = icon;
  return new ImageResponse(
    maskable ? (
      <div style={{ width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center", background: PALETTE_COLORS.lapis.dark.ink }}>
        <IconArt size={Math.round(size * 0.74)} />
      </div>
    ) : (
      <IconArt size={size} />
    ),
    { width: size, height: size },
  );
}
