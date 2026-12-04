"use client";

import clsx from "clsx";
import { CloudRain, Languages, Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";
import { LangProvider, type TKey, useLang } from "@/lib/i18n";

// Plain <a> links (full page loads) on purpose: each page is a complete static
// HTML file, which is the most robust way to run the export offline from any
// static server. (Next 16.5's client router requests segment files whose
// names don't match what `output: "export"` writes.)
const NAV: { href: string; key: TKey }[] = [
  { href: "/", key: "navOverview" },
  { href: "/findings/", key: "navFindings" },
  { href: "/observatory/", key: "navObservatory" },
  { href: "/forecast/", key: "navForecast" },
  { href: "/decision/", key: "navDecision" },
  { href: "/validation/", key: "navValidation" },
  { href: "/methods/", key: "navMethods" },
];

function Nav() {
  const { t, lang, setLang } = useLang();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) =>
    href === "/" ? path === "/" : path.startsWith(href);
  return (
    <header className="sticky top-0 z-40 border-white/[0.06] border-b bg-ink-950/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <a
          href="/"
          className="flex items-center gap-2.5"
          onClick={() => setOpen(false)}
        >
          <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-rain to-aqua text-white shadow-[0_0_24px_rgba(51,140,237,0.45)]">
            <CloudRain className="size-4.5" strokeWidth={2.2} />
          </span>
          <span className="font-semibold text-[15px] text-fg tracking-[0.08em]">
            {t("brand")}
          </span>
        </a>
        <nav
          className="hidden flex-1 items-center gap-1 lg:flex"
          aria-label="Main"
        >
          {NAV.map((n) => (
            <a
              key={n.href}
              href={n.href}
              className={clsx(
                "whitespace-nowrap rounded-lg px-2.5 py-2 text-sm transition-colors",
                active(n.href)
                  ? "bg-white/[0.07] text-fg"
                  : "text-fg-muted hover:text-fg",
              )}
            >
              {t(n.key)}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLang(lang === "en" ? "bn" : "en")}
            className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-fg-muted text-sm transition-colors hover:border-rain/60 hover:text-fg"
          >
            <Languages className="size-4" />
            {t("langToggle")}
          </button>
          <button
            type="button"
            aria-label="Menu"
            aria-expanded={open}
            className="rounded-lg p-2 text-fg-muted hover:text-fg lg:hidden"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {open && (
        <nav
          className="border-white/[0.06] border-t px-4 py-3 lg:hidden"
          aria-label="Mobile"
        >
          {NAV.map((n) => (
            <a
              key={n.href}
              href={n.href}
              onClick={() => setOpen(false)}
              className={clsx(
                "block rounded-lg px-3 py-2.5 text-sm",
                active(n.href) ? "bg-white/[0.07] text-fg" : "text-fg-muted",
              )}
            >
              {t(n.key)}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}

function Footer() {
  const { t } = useLang();
  return (
    <footer className="mt-20 border-white/[0.06] border-t">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 text-fg-subtle text-xs sm:px-6 md:grid-cols-[1.4fr_1fr]">
        <div className="space-y-2">
          <p className="font-medium text-fg-muted">⚠ {t("disclaimer")}</p>
          <p>
            Rainfall: CHIRPS v2.0 (UCSB Climate Hazards Center, CC BY 4.0) via
            SERVIR ClimateSERV · ERA5 rainfall and FAO-56 ET0 (Copernicus, CC BY
            4.0) via Open-Meteo · Map: Natural Earth (public domain).
          </p>
        </div>
        <div className="space-y-2 md:text-right">
          <p>
            Onset rule: Han, Montes, Hussain &amp; Krupnik (2024), Climatic
            Change 177:77.
          </p>
          <p>
            Code MIT · Docs &amp; derived data CC BY 4.0 · Runs fully offline.
          </p>
        </div>
      </div>
    </footer>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <LangProvider>
      <Nav />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-10 sm:px-6">
        {children}
      </main>
      <Footer />
    </LangProvider>
  );
}
