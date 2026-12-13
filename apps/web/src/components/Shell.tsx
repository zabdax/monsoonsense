"use client";

import { ArrowUpRight } from "lucide-react";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useRef } from "react";
import { Mark } from "@/components/Mark";
import { InstallButton } from "@/components/Pwa";
import { AutoReveal, SmoothScroll } from "@/components/Reveal";
import { type TKey, useLang } from "@/lib/i18n";

// Plain <a> links (full page loads) on purpose: each page is a complete static
// HTML file, which is the most robust way to run the export offline from any
// static server. (Next 16.5's client router requests segment files whose
// names don't match what `output: "export"` writes.)
const NAV: { href: string; key: TKey }[] = [
  { href: "/app/", key: "navOverview" },
  { href: "/app/findings/", key: "navFindings" },
  { href: "/app/observatory/", key: "navObservatory" },
  { href: "/app/forecast/", key: "navForecast" },
  { href: "/app/decision/", key: "navDecision" },
  { href: "/app/validation/", key: "navValidation" },
  { href: "/app/methods/", key: "navMethods" },
];

export function Brand({
  size = 30,
  className,
}: {
  size?: number;
  className?: string;
}) {
  const { t } = useLang();
  return (
    <a
      href="/"
      className={`flex shrink-0 items-center gap-2.5 no-underline ${className ?? ""}`}
    >
      <Mark size={size} />
      <span className="brand-word">{t("brand")}</span>
    </a>
  );
}

/** Glass toolbar floating over the monsoon sky. On phones the nav scrolls sideways. */
function TopBar() {
  const { t, lang, setLang } = useLang();
  const path = usePathname();
  const active = (href: string) =>
    href === "/app/"
      ? path === "/app" || path === "/app/"
      : path.startsWith(href.slice(0, -1));
  // Bring the current page's tab into view when the nav overflows.
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const ul = list.current;
    const a = ul?.querySelector<HTMLElement>('[aria-current="page"]');
    if (ul && a)
      ul.scrollLeft = a.offsetLeft - (ul.clientWidth - a.offsetWidth) / 2;
  }, []);
  return (
    <header className="glass glass-dark toolbar-enter sticky top-3 z-30 mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-3 gap-y-2 rounded-[22px] px-4 py-2.5 sm:gap-x-6">
      {/* On phones only the mark shows, so brand, portal link and language fit one row. */}
      <Brand className="text-white max-sm:[&_.brand-word]:hidden" />
      <nav
        aria-label="Main"
        className="order-3 w-full min-w-0 lg:order-none lg:w-auto lg:flex-1"
      >
        <ul
          ref={list}
          className="relative flex gap-1 overflow-x-auto [scrollbar-width:none]"
        >
          {NAV.map((n) => {
            const on = active(n.href);
            return (
              <li key={n.href} className="shrink-0">
                <a
                  href={n.href}
                  aria-current={on ? "page" : undefined}
                  className={
                    on
                      ? "block rounded-full bg-white px-3.5 py-1.5 font-semibold text-[#111] text-[15px] no-underline"
                      : "block rounded-full px-3.5 py-1.5 text-[15px] text-white/85 no-underline transition-colors hover:bg-white/15"
                  }
                >
                  {t(n.key)}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
      {/* The farmer portal is its own page, outside the research tool. */}
      <a
        href="/farmer/"
        className="ml-auto inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1.5 font-semibold text-[#111] text-[15px] no-underline"
      >
        {t("navFarmer")}
        <ArrowUpRight size={16} aria-hidden />
      </a>
      <InstallButton className="hidden items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-[15px] text-white transition-colors hover:bg-white/25 md:inline-flex" />
      <button
        type="button"
        onClick={() => setLang(lang === "en" ? "bn" : "en")}
        className="rounded-full bg-white/15 px-3.5 py-1.5 text-[15px] text-white transition-colors hover:bg-white/25"
      >
        {t("langToggle")}
      </button>
    </header>
  );
}

export function Footer() {
  const { t } = useLang();
  return (
    <footer className="mt-16 grid gap-6 border-rule border-t pt-4 text-fg-subtle text-xs md:grid-cols-[1.4fr_1fr]">
      <div className="space-y-2">
        <p className="font-medium text-fg text-sm">{t("disclaimer")}</p>
        <p>
          Rainfall: CHIRPS v2.0 (UCSB Climate Hazards Center, CC BY 4.0) via
          SERVIR ClimateSERV · ERA5 rainfall and FAO-56 ET0 (Copernicus, CC BY
          4.0) via Open-Meteo · Map: Natural Earth (public domain).
        </p>
      </div>
      <div className="space-y-2 md:text-right">
        <p>
          Onset rule: Han, Montes, Hussain &amp; Krupnik (2024), Climatic Change
          177:77.
        </p>
        <p>
          Code MIT · Docs and derived data CC BY 4.0 · Data pages run offline;
          the globe and satellite load NASA imagery online.
        </p>
      </div>
    </footer>
  );
}

/** Monsoon Sky: blurred monsoon sky behind, each page on one frosted panel. */
export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen px-3 pt-3 pb-8 sm:px-6">
      <SmoothScroll />
      <AutoReveal selector="[data-app-panel]" />
      <TopBar />
      <div
        data-app-panel
        className="sky-panel page-enter mx-auto mt-6 max-w-[1440px] px-4 py-8 sm:px-10 sm:py-12"
      >
        <main>{children}</main>
        <Footer />
      </div>
    </div>
  );
}
