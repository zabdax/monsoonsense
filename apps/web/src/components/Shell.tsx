"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Mark } from "@/components/Mark";
import { LangProvider, type TKey, useLang } from "@/lib/i18n";

// Plain <a> links (full page loads) on purpose: each page is a complete static
// HTML file, which is the most robust way to run the export offline from any
// static server. (Next 16.5's client router requests segment files whose
// names don't match what `output: "export"` writes.)
const NAV: { href: string; key: TKey }[] = [
  { href: "/", key: "navOverview" },
  // Onset Atlas is WIP: its data (data/processed/divisions.json) is not generated yet.
  // Re-add { href: "/atlas/", key: "navAtlas" } when it is.
  { href: "/findings/", key: "navFindings" },
  { href: "/observatory/", key: "navObservatory" },
  { href: "/forecast/", key: "navForecast" },
  { href: "/decision/", key: "navDecision" },
  { href: "/validation/", key: "navValidation" },
  { href: "/methods/", key: "navMethods" },
];

/** Title block of the sheet: name, subject and the data the sheet is printed from. */
function TitleBlock() {
  const { t, lang, setLang } = useLang();
  const meta: [TKey, TKey][] = [
    ["metaRain", "metaRainV"],
    ["metaSeasons", "metaSeasonsV"],
    ["metaRule", "metaRuleV"],
  ];
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 border-line border-b pb-4">
      <a href="/" className="flex items-center gap-4 text-fg no-underline">
        <Mark size={56} className="shrink-0" />
        <span>
          <span className="block font-display font-bold text-[clamp(2.25rem,5vw,3.5rem)] uppercase leading-[0.9] tracking-[0.06em]">
            {t("brand")}
          </span>
          <span className="mt-2 block text-[15px] text-fg-muted">
            {t("tagline")}
          </span>
        </span>
      </a>
      <div className="flex flex-wrap items-end gap-x-7 gap-y-3">
        <dl className="flex flex-wrap gap-x-7 gap-y-2">
          {meta.map(([k, v]) => (
            <div key={k}>
              <dt className="font-display text-[13px] text-fg-subtle uppercase tracking-[0.08em]">
                {t(k)}
              </dt>
              <dd className="mt-0.5 text-[15px]">{t(v)}</dd>
            </div>
          ))}
        </dl>
        <button
          type="button"
          onClick={() => setLang(lang === "en" ? "bn" : "en")}
          className="border border-line px-3 py-1.5 font-display text-[15px] tracking-[0.04em] hover:bg-sea"
        >
          {t("langToggle")}
        </button>
      </div>
    </header>
  );
}

/** Navigation drawn as the sheet's "index to adjoining sheets". */
function SheetIndex() {
  const { t } = useLang();
  const path = usePathname();
  const active = (href: string) =>
    href === "/" ? path === "/" : path.startsWith(href);
  return (
    <nav aria-label="Main" className="mt-4">
      <ul className="flex flex-wrap border-line border-t border-l">
        {NAV.map((n) => (
          <li key={n.href} className="border-line border-r border-b">
            <a
              href={n.href}
              aria-current={active(n.href) ? "page" : undefined}
              className={
                active(n.href)
                  ? "block bg-line px-4 py-2 font-display text-[16px] text-ink-900 tracking-[0.04em] no-underline"
                  : "block px-4 py-2 font-display text-[16px] text-fg tracking-[0.04em] no-underline hover:bg-sea"
              }
            >
              {t(n.key)}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Footer() {
  const { t } = useLang();
  return (
    <footer className="mt-16 grid gap-6 border-line border-t pt-4 text-fg-subtle text-xs md:grid-cols-[1.4fr_1fr]">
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
        <p>Code MIT · Docs and derived data CC BY 4.0 · Runs fully offline.</p>
      </div>
    </footer>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <LangProvider>
      <div className="sheet mx-auto my-3 w-[calc(100%-1.5rem)] max-w-[1440px] px-4 pt-5 pb-4 sm:my-6 sm:w-[calc(100%-3rem)] sm:px-9 sm:pt-7">
        <TitleBlock />
        <SheetIndex />
        <main className="pt-10">{children}</main>
        <Footer />
      </div>
    </LangProvider>
  );
}
