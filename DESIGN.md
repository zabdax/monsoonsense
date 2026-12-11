---
name: MonsoonSense
description: Monsoon onset and planting decisions for rainfed Aman rice. "Monsoon Sky": the real monsoon sky behind, frosted panels and liquid glass on top.
colors:
  sky-fallback: "#4b5a63"
  panel: "#f7f7f5"
  card: "#ffffff"
  fill-light: "#efefec"
  fill: "#e4e4e0"
  rule: "#e3e3e0"
  ink: "#111111"
  text: "#1d1d1f"
  text-muted: "#515154"
  text-subtle: "#6e6e73"
  sea: "#dceef8"
  rain: "#0b6fa8"
  dry: "#a64b1c"
  risk: "#b8322a"
  claim-green: "#00715f"
  sun: "#8a6100"
  onset-early: "#0b4f7a"
  onset-mid: "#3f86b0"
  onset-pale: "#9dc4d8"
  onset-late: "#e9d9b5"
typography:
  display:
    fontFamily: "Hanken Grotesk, Hind Siliguri, sans-serif"
    fontWeight: 700
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Hanken Grotesk, Hind Siliguri, sans-serif"
    fontSize: "17px"
    lineHeight: 1.6
    fontFeature: "tnum"
  water:
    fontFamily: "Source Serif 4 italic, serif"
rounded:
  control: "11px"
  box: "14px"
  card: "20px"
  toolbar: "22px"
  panel: "32px"
  capsule: "9999px"
---

# Design System: MonsoonSense

## Overview

**North Star: "Monsoon Sky"** (chosen by Zarif 2026-12-06 from 3 live prototypes: A Studio, B Monsoon Sky, C Swiss).

The real monsoon sky (`public/media/sky.webp`, a 640px copy of the Bangladesh monsoon-cloud photo, blurred) sits fixed behind every page, like Apple Weather. Each page is one frosted panel floating on it. Floating controls are liquid glass. Type is Apple-like: one neutral grotesk, mixed case, tight tracking. Data keeps its colours.

Replaced: the "Survey Sheet" look (double-ruled map-sheet frame, condensed all-caps Barlow, ink borders). Zarif: "it still looks kinda same". Earlier rejected (2026-12-05): dark navy + glow, Geist, KPI tile rows, mono micro-labels, cream + serif, dark green + lime.

## Pages
- `/` landing (`app/Landing.tsx`): full-bleed hero video loop (`public/media/hero-planting.mp4`, pause button, paused under reduced motion), glass nav, one CTA "Open MonsoonSense", then a frosted panel with the problem, headline numbers, B-roll photos and the four modules.
- `/app/...` the tool (`app/app/`), wrapped by `components/Shell.tsx`.

## Depth (3 levels)
1. **Sky:** `body::before` in `globals.css`. Photo + dark gradient, blur 22px.
2. **Frosted panel:** `.sky-panel`, 32px radius, 90% white, blur 30px. All reading text lives here.
3. **Liquid glass:** `.glass` (+ `.glass-dark`, `.glass-tinted`, `.glass-capsule`), adapted from macbetter (Apache-2.0): blur 14px + saturate 180%, top sheen, inner glow, 1px specular rim. Only for floating things: top toolbar, landing controls, 3D map labels, chart tooltips. Never for reading text; never glass on glass.

Cards on the panel: `.card`, 20px radius, 1px rule hairline, soft two-part shadow.
Glass and panel turn solid under reduced transparency or increased contrast. Glass/card live in `@layer components`, so Tailwind utilities (fixed, absolute, rounded-*) still win.

## Colors
- **Data owns colour.** Chrome is white, greys and ink; colour appears only where it means something.
- Rain `#0b6fa8` = water, rain, links, slider fill, the main CTA. Dry `#a64b1c` = dryness, false onsets, loss. Risk `#b8322a`. Claim green `#00715f`. Sun `#8a6100` (on `#fbf3dd`) = key findings.
- Onset ramp `#0b4f7a → #3f86b0 → #9dc4d8 → #e9d9b5`: onset date early → late. Lightness falls one way, so order reads without hue.
- Text greys are Apple label greys (`#1d1d1f`, `#515154`, `#6e6e73`); all pass 4.5:1 on the panel.

## Typography
- Hanken Grotesk for everything (self-hosted by next/font), Hind Siliguri for Bangla, Source Serif 4 italic only for water names on maps.
- Mixed case only. No all-caps labels, no wide letter-spacing. `.font-display` gets -0.015em.
- Tabular figures everywhere. Monospace only for real code (Methods).

## Shapes
Capsules: buttons, nav pills, language toggle. Segmented control: 14px track, 11px white thumb with shadow (iOS). Slider: 4px round track, rain-blue fill (`Slider` sets `--fill`), 24px white knob. Small boxes 14px, cards and map frames 18–20px, toolbar 22px, panel 32px.

## Components
- **Shell:** glass toolbar (brand, nav pills, language) sticky over the sky; page on `.sky-panel`; footer with sources and disclaimer.
- **Mark (Season Stack):** `components/Mark.tsx`, `app/icon.svg`.
- **3D maps:** `TowerMap.tsx`, `DivisionMap.tsx`, labels are glass capsules.
- **Charts:** ECharts, glass tooltips (`EChart.tsx`).
- **B-roll:** `public/media/broll-*.webp` (1200px WebP), Bangladesh only, credited with licence links on the landing page.

## Do's and Don'ts
- Do put the finding in the heading or readout, with its number and denominator.
- Do keep Bangla equal to English: every new string goes into both dictionaries in `lib/i18n.tsx`.
- Do keep everything offline: no network loads, all media in `public/media`.
- Don't put reading text directly on the sky; it goes on the panel.
- Don't add glow, decorative gradients (only the sky overlay, glass sheen and the onset ramp), KPI tile rows, or all-caps.
- Don't use colour without a meaning listed above.
