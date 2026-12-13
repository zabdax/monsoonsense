import type { Metadata, Viewport } from "next";
import {
  Hanken_Grotesk,
  Hind_Siliguri,
  Source_Serif_4,
} from "next/font/google";
import { PwaRegister } from "@/components/Pwa";
import { LangProvider } from "@/lib/i18n";
import "./globals.css";

// Monsoon Sky lettering: Hanken Grotesk (a neutral, Apple-like grotesk) for
// everything, Hind Siliguri for Bangla, italic serif only for water names on
// maps. next/font self-hosts all of them, so the static export runs offline.
const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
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

/**
 * Runs before the page paints:
 *  - keeps Chrome's install prompt if it fires before hydration (Pwa.tsx picks it up);
 *  - a page-to-page view transition (globals.css) that cannot run, e.g. in a hidden
 *    tab, is skipped quietly instead of logging an uncaught error.
 */
const EARLY_INSTALL_SCRIPT = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__msInstall=e});function q(e){var v=e.viewTransition;if(v){v.ready.catch(function(){});v.finished.catch(function(){});v.updateCallbackDone&&v.updateCallbackDone.catch(function(){})}}addEventListener("pagereveal",q);addEventListener("pageswap",q);`;

export const metadata: Metadata = {
  title: {
    default: "MonsoonSense: monsoon onset and planting decisions",
    template: "%s · MonsoonSense",
  },
  description:
    "Forecast-informed, false-onset-aware probabilistic agronomic monsoon onset and planting-decision intelligence for rainfed Aman rice in Bangladesh. Research software.",
  applicationName: "MonsoonSense",
  appleWebApp: {
    capable: true,
    title: "MonsoonSense",
    statusBarStyle: "default",
  },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#4b5a63" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${hanken.variable} ${serif.variable} ${bengali.variable} h-full antialiased`}
    >
      <head>
        {/* Catches the install prompt even if it fires before the page hydrates. */}
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: fixed, first-party one-liner.
          dangerouslySetInnerHTML={{ __html: EARLY_INSTALL_SCRIPT }}
        />
      </head>
      <body className="min-h-full">
        <LangProvider>
          <PwaRegister />
          {children}
        </LangProvider>
      </body>
    </html>
  );
}
