"use client";

import { Download, Share, SquarePlus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";

/** The browser's install prompt (Chromium only), kept until the user asks for it. */
interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
declare global {
  interface Window {
    /** Set by the inline script in layout.tsx if the prompt fires before React mounts. */
    __msInstall?: InstallPrompt | null;
  }
}
let saved: InstallPrompt | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => {
  for (const l of listeners) l();
};

const isStandalone = () =>
  matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** Registers the service worker (production builds only: it would cache dev reloads). */
export function PwaRegister() {
  useEffect(() => {
    if (window.__msInstall) {
      saved = window.__msInstall;
      notify();
    }
    installed = isStandalone();
    const onPrompt = (e: Event) => {
      e.preventDefault();
      saved = e as InstallPrompt;
      notify();
    };
    const onInstalled = () => {
      saved = null;
      window.__msInstall = null;
      installed = true;
      notify();
    };
    addEventListener("beforeinstallprompt", onPrompt);
    addEventListener("appinstalled", onInstalled);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    notify();
    return () => {
      removeEventListener("beforeinstallprompt", onPrompt);
      removeEventListener("appinstalled", onInstalled);
    };
  }, []);
  return null;
}

type Platform = "ios" | "android" | "desktop" | "unsupported";
function platform(): Platform {
  const ua = navigator.userAgent;
  const ios =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (ios) return "ios";
  if (/Android/.test(ua)) return "android";
  // Desktop Firefox and Safari < 17 cannot install web apps.
  if (/Firefox\//.test(ua)) return "unsupported";
  return "desktop";
}

/**
 * "Install app" button. Always shown (until the app is installed): where the browser
 * offers a one-tap prompt it opens that; everywhere else (iPhone, Firefox, before the
 * prompt is ready) it opens short steps for that phone or computer.
 */
export function InstallButton({
  className,
  labelClassName,
  size = 15,
}: {
  className?: string;
  labelClassName?: string;
  size?: number;
}) {
  const { t } = useLang();
  const [state, setState] = useState({ can: false, done: false });
  const [help, setHelp] = useState<Platform | null>(null);
  useEffect(() => {
    const l = () => setState({ can: !!saved, done: installed });
    listeners.add(l);
    l();
    return () => {
      listeners.delete(l);
    };
  }, []);
  if (state.done) return null;
  return (
    <>
      <button
        type="button"
        className={className}
        aria-label={t("install")}
        onClick={async () => {
          const p = saved;
          if (!p) {
            setHelp(platform());
            return;
          }
          await p.prompt();
          const { outcome } = await p.userChoice;
          saved = null;
          window.__msInstall = null;
          if (outcome === "accepted") installed = true;
          notify();
        }}
      >
        <Download size={size} aria-hidden="true" />
        <span className={labelClassName}>{t("install")}</span>
      </button>
      {help && <InstallHelp platform={help} onClose={() => setHelp(null)} />}
    </>
  );
}

/** Steps for browsers with no install prompt, in a native modal dialog. */
function InstallHelp({
  platform: p,
  onClose,
}: {
  platform: Platform;
  onClose: () => void;
}) {
  const { t } = useLang();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  const steps: Record<Platform, string[]> = {
    ios: [t("installIos1"), t("installIos2"), t("installIos3")],
    android: [t("installAnd1"), t("installAnd2"), t("installAnd3")],
    desktop: [t("installDesk1"), t("installDesk2")],
    unsupported: [t("installNo")],
  };
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop click to close; Esc closes a modal dialog natively.
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby="install-title"
      className="m-auto w-[min(26rem,calc(100%-2rem))] rounded-[28px] border-0 bg-ink-850 p-0 text-fg shadow-[0_30px_80px_-20px_rgb(0_0_0/0.5)] backdrop:bg-black/45 backdrop:backdrop-blur-sm"
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="grid size-12 place-items-center rounded-2xl bg-sea text-rain">
            <Download size={24} aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("close")}
            className="grid size-9 place-items-center rounded-full bg-ink-800 text-fg-muted hover:bg-ink-700"
          >
            <X size={18} />
          </button>
        </div>
        <h2
          id="install-title"
          className="mt-4 font-display font-bold text-[24px] leading-tight"
        >
          {t("installTitle")}
        </h2>
        <p className="mt-1.5 text-[16px] text-fg-muted leading-snug">
          {t("installWhy")}
        </p>
        <ol className="mt-5 space-y-3">
          {steps[p].map((s, i) => (
            <li key={s} className="flex items-start gap-3 text-[16px]">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-rain font-semibold text-[14px] text-white">
                {i + 1}
              </span>
              <span className="pt-0.5 leading-snug">
                {s}
                {p === "ios" && i === 0 && (
                  <Share
                    size={17}
                    className="ml-1.5 inline align-[-3px] text-rain"
                    aria-hidden="true"
                  />
                )}
                {p === "ios" && i === 1 && (
                  <SquarePlus
                    size={17}
                    className="ml-1.5 inline align-[-3px] text-rain"
                    aria-hidden="true"
                  />
                )}
              </span>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-full bg-fg py-3 font-semibold text-[16px] text-white hover:bg-rain"
        >
          {t("installOk")}
        </button>
      </div>
    </dialog>
  );
}
