import type { Metadata, Viewport } from "next";
import {
  Barlow,
  Barlow_Condensed,
  Hind_Siliguri,
  Source_Serif_4,
} from "next/font/google";
import { Shell } from "@/components/Shell";
import "./globals.css";

// Survey-sheet lettering: condensed caps for names, plain grotesk for text,
// italic serif for water (the cartographic convention). next/font self-hosts
// all of them, so the static export still runs offline.
const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});
const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});
const serif = Source_Serif_4({
  variable: "--font-serif",
  subsets: ["latin"],
  style: ["italic"],
  weight: ["400"],
});
const bengali = Hind_Siliguri({
  variable: "--font-bengali",
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "MonsoonSense: monsoon onset and planting decisions",
    template: "%s · MonsoonSense",
  },
  description:
    "Forecast-informed, false-onset-aware probabilistic agronomic monsoon onset and planting-decision intelligence for rainfed Aman rice in Bangladesh. Research software.",
};

export const viewport: Viewport = { themeColor: "#e9e8e3" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${barlow.variable} ${barlowCondensed.variable} ${serif.variable} ${bengali.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
