"use client";

import { Download } from "lucide-react";
import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";

/** The browser's install prompt (Chromium only), kept until the user asks for it. */
interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
let saved: InstallPrompt | null = null;
const listeners = new Set<() => void>();
const notify = () => {
  for (const l of listeners) l();
};

/** Registers the service worker (production builds only: it would cache dev reloads). */
export function PwaRegister() {
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      saved = e as InstallPrompt;
      notify();
    };
    const onInstalled = () => {
      saved = null;
      notify();
    };
    addEventListener("beforeinstallprompt", onPrompt);
    addEventListener("appinstalled", onInstalled);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => {
      removeEventListener("beforeinstallprompt", onPrompt);
      removeEventListener("appinstalled", onInstalled);
    };
  }, []);
  return null;
}

/** "Install app" button; renders nothing until the browser offers installation. */
export function InstallButton({ className }: { className?: string }) {
  const { t } = useLang();
  const [can, setCan] = useState(false);
  useEffect(() => {
    const l = () => setCan(!!saved);
    listeners.add(l);
    l();
    return () => {
      listeners.delete(l);
    };
  }, []);
  if (!can) return null;
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        const p = saved;
        if (!p) return;
        await p.prompt();
        await p.userChoice;
        saved = null;
        notify();
      }}
    >
      <Download size={15} aria-hidden="true" />
      {t("install")}
    </button>
  );
}
