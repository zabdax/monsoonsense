"use client";

import clsx from "clsx";
import type { CSSProperties, ReactNode } from "react";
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
    <section className={clsx("card min-w-0 p-5 sm:p-6", className)}>
      {(title || action) && (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && (
              <h2 className="font-display font-semibold text-[22px] text-fg leading-tight">
                {title}
              </h2>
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
  // Kickers above headings are out of the survey-sheet language; the prop stays for callers.
  eyebrow: _eyebrow,
  title,
  body,
}: {
  eyebrow?: string;
  title: string;
  body: string;
}) {
  return (
    <header className="mb-8 max-w-3xl">
      <h1 className="text-balance font-display font-bold text-[clamp(2.25rem,4vw,3.25rem)] text-fg leading-[1.02]">
        {title}
      </h1>
      <p className="mt-3 max-w-[68ch] text-[17px] text-fg-muted leading-relaxed">
        {body}
      </p>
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
    <div data-reveal-block className="border-rule border-t-2 pt-3">
      <div
        className={clsx(
          "font-display font-semibold text-[32px] leading-none",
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
      {hint && <div className="mt-1 text-xs text-fg-subtle">{hint}</div>}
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
      className="grid w-full grid-cols-[repeat(auto-fit,minmax(min(100%,7.5rem),1fr))] gap-0.5 rounded-[14px] bg-ink-700/70 p-[3px] sm:inline-flex sm:w-auto sm:max-w-full sm:flex-wrap"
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
            "min-h-9 rounded-[11px] px-3 py-1.5 text-center font-display text-[15px] leading-tight transition-[background-color,box-shadow,color] duration-150 sm:px-3.5",
            o.value === value
              ? "bg-ink-850 font-semibold text-fg shadow-[0_1px_2px_rgb(17_17_17/0.12),0_3px_8px_-2px_rgb(17_17_17/0.14)]"
              : "text-fg-muted hover:bg-ink-850/50 hover:text-fg",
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
        <span className="font-semibold text-fg">{display ?? value}</span>
      </div>
      <input
        type="range"
        className="w-full"
        style={
          {
            "--fill": `${((value - min) / (max - min || 1)) * 100}%`,
          } as CSSProperties
        }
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
