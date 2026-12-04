"use client";

import clsx from "clsx";
import type { ReactNode } from "react";
import { SITE_IDS, type SiteId, siteMeta } from "@/lib/data";
import { useLang } from "@/lib/i18n";

export function Card({
  children,
  className,
  title,
  subtitle,
  action,
}: {
  children: ReactNode;
  className?: string;
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section
      className={clsx(
        "rounded-2xl border border-white/[0.07] bg-ink-850/80 p-5 shadow-[0_1px_0_0_rgba(255,255,255,0.04)_inset] backdrop-blur sm:p-6",
        className,
      )}
    >
      {(title || action) && (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && (
              <h2 className="font-semibold text-fg tracking-tight">{title}</h2>
            )}
            {subtitle && (
              <p className="mt-1 max-w-prose text-fg-muted text-sm">
                {subtitle}
              </p>
            )}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function PageHeader({
  eyebrow,
  title,
  body,
}: {
  eyebrow?: string;
  title: string;
  body: string;
}) {
  return (
    <header className="animate-rise mb-8 max-w-3xl">
      {eyebrow && (
        <p className="mb-3 font-mono text-[11px] text-rain-soft uppercase tracking-[0.2em]">
          {eyebrow}
        </p>
      )}
      <h1 className="font-semibold text-3xl text-fg tracking-tight sm:text-4xl">
        {title}
      </h1>
      <p className="mt-3 text-fg-muted leading-relaxed">{body}</p>
    </header>
  );
}

export function Stat({
  value,
  label,
  tone = "default",
  hint,
}: {
  value: ReactNode;
  label: string;
  tone?: "default" | "rain" | "aqua" | "dry" | "risk";
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-ink-900/60 p-4">
      <div
        className={clsx(
          "font-semibold text-2xl tabular-nums tracking-tight",
          tone === "rain" && "text-rain-soft",
          tone === "aqua" && "text-aqua",
          tone === "dry" && "text-dry",
          tone === "risk" && "text-risk",
          tone === "default" && "text-fg",
        )}
      >
        {value}
      </div>
      <div className="mt-1 text-fg-muted text-xs leading-snug">{label}</div>
      {hint && <div className="mt-1 text-[11px] text-fg-subtle">{hint}</div>}
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex flex-wrap gap-1 rounded-xl border border-white/[0.07] bg-ink-900/70 p-1"
    >
      {options.map((o) => (
        // biome-ignore lint/a11y/useSemanticElements: styled segmented control inside a radiogroup.
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={clsx(
            "rounded-lg px-3 py-1.5 font-medium text-sm transition-colors focus-visible:outline-2 focus-visible:outline-rain",
            o.value === value
              ? "bg-ink-600 text-fg shadow-sm"
              : "text-fg-muted hover:bg-ink-700/60 hover:text-fg",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SitePicker({
  value,
  onChange,
}: {
  value: SiteId;
  onChange: (s: SiteId) => void;
}) {
  const { t, lang } = useLang();
  return (
    <Segmented
      label={t("site")}
      value={value}
      onChange={onChange}
      options={SITE_IDS.map((id) => {
        const m = siteMeta(id);
        return {
          value: id,
          label: lang === "bn" ? (m.nameBn ?? m.name) : m.name,
        };
      })}
    />
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  display,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  display?: string;
}) {
  return (
    <label className="block">
      <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
        <span className="text-fg-muted">{label}</span>
        <span className="font-medium font-mono text-fg tabular-nums">
          {display ?? value}
        </span>
      </div>
      <input
        type="range"
        className="w-full"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

export function Loading({ error }: { error?: string | undefined }) {
  const { t } = useLang();
  return (
    <div className="flex min-h-[40vh] items-center justify-center text-fg-muted text-sm">
      {error ? (
        <p className="max-w-md text-center text-risk">
          {t("loadError")}
          <br />
          <span className="font-mono text-fg-subtle text-xs">{error}</span>
        </p>
      ) : (
        <p className="animate-pulse">{t("loading")}</p>
      )}
    </div>
  );
}

export function Legend({
  items,
}: {
  items: { color: string; label: string; dashed?: boolean; hollow?: boolean }[];
}) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-fg-muted text-xs">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          {i.hollow ? (
            <span
              className="inline-block size-2.5 rounded-full border-2"
              style={{ borderColor: i.color }}
            />
          ) : (
            <span
              className="inline-block h-0.5 w-4 rounded"
              style={{
                background: i.dashed
                  ? `repeating-linear-gradient(90deg, ${i.color} 0 4px, transparent 4px 7px)`
                  : i.color,
                height: i.dashed ? 2 : 3,
              }}
            />
          )}
          {i.label}
        </li>
      ))}
    </ul>
  );
}
