"use client";

import clsx from "clsx";
import map from "@/data/map.json";
import { SITE_IDS, type SiteId, siteMeta } from "@/lib/data";
import { useLang } from "@/lib/i18n";

/** Offline locator map: pre-projected Natural Earth outlines, no tiles or WebGL needed. */
export function BangladeshMap({
  selected,
  onSelect,
  labels,
  className,
}: {
  selected?: SiteId;
  onSelect?: (s: SiteId) => void;
  labels?: Partial<Record<SiteId, string>>;
  className?: string;
}) {
  const { lang } = useLang();
  const sites = map.sites as Record<SiteId, [number, number]>;
  return (
    <svg
      viewBox={`0 0 ${map.width} ${map.height}`}
      className={clsx("h-auto w-full", className)}
      role="img"
      aria-label="Map of Bangladesh with the four study sites"
    >
      <defs>
        <pattern
          id="bd-water"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 3 H6" stroke="#0E86C8" strokeWidth={0.5} opacity={0.5} />
        </pattern>
      </defs>
      <rect width={map.width} height={map.height} fill="#dceef8" />
      <rect width={map.width} height={map.height} fill="url(#bd-water)" />
      <path
        d={map.neighbours}
        fill="#f2f0ea"
        stroke="#9c8f7a"
        strokeWidth={0.7}
      />
      <path
        d={map.graticule}
        fill="none"
        stroke="#0E86C8"
        strokeWidth={0.5}
        opacity={0.45}
      />
      <path
        d={map.bangladesh}
        fill="#ffffff"
        stroke="#111111"
        strokeWidth={1.3}
      />
      <text
        x={map.bay[0]}
        y={map.bay[1]}
        textAnchor="middle"
        className="fill-rain font-water text-[15px] italic"
        style={{ letterSpacing: "0.06em" }}
      >
        {lang === "bn" ? "বঙ্গোপসাগর" : "Bay of Bengal"}
      </text>
      {SITE_IDS.map((id) => {
        const [x, y] = sites[id];
        const m = siteMeta(id);
        const on = selected === id;
        const name = lang === "bn" ? (m.nameBn ?? m.name) : m.name;
        return (
          // biome-ignore lint/a11y/noStaticElementInteractions: SVG <g> gets role="button" when interactive.
          <g
            key={id}
            role={onSelect ? "button" : undefined}
            tabIndex={onSelect ? 0 : undefined}
            aria-label={name}
            onClick={() => onSelect?.(id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") onSelect?.(id);
            }}
            className={clsx(onSelect && "cursor-pointer outline-none")}
          >
            {/* Survey trig-point triangle; filled when selected. */}
            <path
              d={`M${x} ${y - 8} L${x + 7.5} ${y + 5} H${x - 7.5} Z`}
              fill={on ? "#111111" : "#ffffff"}
              stroke="#111111"
              strokeWidth={1.5}
            />
            <text
              x={x + 14}
              y={y - 2}
              textAnchor="start"
              className={clsx(
                "font-display text-[15px] font-semibold uppercase tracking-[0.06em]",
                on ? "fill-fg" : "fill-fg-muted",
              )}
            >
              {name}
            </text>
            {labels?.[id] && (
              <text
                x={x + 14}
                y={y + 15}
                textAnchor="start"
                className="fill-fg-muted text-[12px]"
              >
                {labels[id]}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
