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
        <radialGradient id="site-glow">
          <stop offset="0%" stopColor="#84b9f3" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#84b9f3" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="bd-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1c2742" />
          <stop offset="100%" stopColor="#131c31" />
        </linearGradient>
      </defs>
      <path
        d={map.graticule}
        fill="none"
        stroke="rgba(154,168,196,0.07)"
        strokeWidth={1}
      />
      <path
        d={map.neighbours}
        fill="#0b1222"
        stroke="rgba(154,168,196,0.18)"
        strokeWidth={0.8}
      />
      <path
        d={map.bangladesh}
        fill="url(#bd-fill)"
        stroke="#84b9f3"
        strokeOpacity={0.55}
        strokeWidth={1.2}
      />
      <text
        x={map.bay[0]}
        y={map.bay[1]}
        textAnchor="middle"
        className="fill-fg-subtle text-[13px] italic"
        style={{ letterSpacing: "0.2em" }}
      >
        {lang === "bn" ? "বঙ্গোপসাগর" : "BAY OF BENGAL"}
      </text>
      {SITE_IDS.map((id) => {
        const [x, y] = sites[id];
        const m = siteMeta(id);
        const on = selected === id;
        const name = lang === "bn" ? (m.nameBn ?? m.name) : m.name;
        const right = id !== "barishal";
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
            <circle cx={x} cy={y} r={on ? 34 : 24} fill="url(#site-glow)" />
            <circle
              cx={x}
              cy={y}
              r={on ? 7 : 5.5}
              fill={on ? "#e8eefb" : "#338ced"}
              stroke="#060a13"
              strokeWidth={2}
            />
            <text
              x={right ? x + 14 : x - 14}
              y={y - 2}
              textAnchor={right ? "start" : "end"}
              className={clsx(
                "text-[15px] font-semibold",
                on ? "fill-fg" : "fill-fg-muted",
              )}
            >
              {name}
            </text>
            {labels?.[id] && (
              <text
                x={right ? x + 14 : x - 14}
                y={y + 15}
                textAnchor={right ? "start" : "end"}
                className="fill-rain-soft font-mono text-[12px]"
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
