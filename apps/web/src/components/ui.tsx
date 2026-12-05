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
      className={clsx("border border-line bg-ink-850 p-5 sm:p-6", className)}
    >
      {(title || action) && (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && (
              <h2 className="font-display font-semibold text-[22px] text-fg leading-tight tracking-[0.01em]">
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
    <div className="border-line border-t-2 pt-3">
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
      className="inline-flex flex-wrap border-line border-t border-l"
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
            "border-line border-r border-b px-3 py-1.5 font-display text-[15px] tracking-[0.03em] transition-colors",
            o.value === value
              ? "bg-line text-ink-900"
              : "bg-ink-850 text-fg hover:bg-sea",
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
