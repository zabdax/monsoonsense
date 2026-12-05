---
name: MonsoonSense
description: Monsoon onset and planting decisions for rainfed Aman rice, printed like a Survey of Bangladesh map sheet.
colors:
  desk: "#e9e8e3"
  sheet: "#fbfbf8"
  panel: "#ffffff"
  fill-light: "#f2f0ea"
  fill: "#e4e1d8"
  rule: "#cfcac0"
  ink: "#111111"
  ink-muted: "#474747"
  ink-subtle: "#666666"
  sea: "#dceef8"
  water-print: "#0e86c8"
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
    fontFamily: "Barlow Condensed, Hind Siliguri, sans-serif"
    fontSize: "clamp(2.5rem, 4.4vw, 3.75rem)"
    fontWeight: 700
    lineHeight: 0.98
  wordmark:
    fontFamily: "Barlow Condensed, sans-serif"
    fontSize: "clamp(2.25rem, 5vw, 3.5rem)"
    fontWeight: 700
    lineHeight: 0.9
    letterSpacing: "0.06em"
  headline:
    fontFamily: "Barlow Condensed, Hind Siliguri, sans-serif"
    fontSize: "34px"
    fontWeight: 700
  title:
    fontFamily: "Barlow Condensed, Hind Siliguri, sans-serif"
    fontSize: "22px"
    fontWeight: 600
  body:
    fontFamily: "Barlow, Hind Siliguri, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.6
    fontFeature: "tnum"
  label:
    fontFamily: "Barlow Condensed, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    letterSpacing: "0.06em"
  water:
    fontFamily: "Source Serif 4, serif"
    fontSize: "16px"
    fontWeight: 400
rounded:
  none: "0px"
spacing:
  sheet-pad: "36px"
  section: "96px"
  block: "16px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.none}"
    padding: "12px 20px"
  button-primary-hover:
    backgroundColor: "{colors.rain}"
  button-secondary:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "12px 20px"
  button-secondary-hover:
    backgroundColor: "{colors.sea}"
  nav-cell-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.none}"
    padding: "8px 16px"
  card:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.none}"
    padding: "24px"
---

# Design System: MonsoonSense

## Overview

**Creative North Star: "The Survey Sheet"**

MonsoonSense is printed like a Survey of Bangladesh 1:50,000 topographic sheet: a white sheet with a double-ruled neatline on a grey desk, black condensed lettering, process-cyan water and survey trig points. The look borrows the authority of the map that extension officers already trust. Judges open it on their own laptops, indoors, in daylight, so the ground is light.

Data carries the colour. Chrome stays black, white and grey. Everything is square: no rounded corners, no shadows, no gradients except the onset ramp, which is data.

Rejected on 2026-12-05 as "AI slop": dark navy with glow gradients, Geist, KPI tile rows, uppercase mono micro-labels, cream with serif, dark green with lime.

**Key characteristics:**
- Sheet frame: 1px black border plus a 5px double outline, 6px offset (`.sheet`).
- Title block at the top: mark, wordmark, tagline, then the data the sheet is printed from (rain, seasons, onset rule).
- Navigation drawn as the map's "index to adjoining sheets": a strip of bordered cells, the current page filled black.
- The 3D tower map on the overview is the signature visual.

## Colors

Black lettering on a white sheet, with colour kept for data.

### Primary
- **Survey Ink** (#111111): text, rules, borders, the active nav cell, the primary button.
- **Rain Cyan** (#0b6fa8): rain, water, range bars, links, hover state of the primary button. Passes 4.5:1 as text on white.

### Data roles
- **Onset ramp** (#0b4f7a → #3f86b0 → #9dc4d8 → #e9d9b5): onset date from 15 May (dark) to 15 Sep (sand). Lightness falls in one direction, so order reads without hue. White with a black ring = no onset.
- **Dry Sienna** (#a64b1c): dryness, false onsets, loss.
- **Risk Red** (#b8322a): damaging dry spells, risk.
- **Claim Green** (#00715f): claims we make, good outcomes.
- **Sun Ochre** (#8a6100): notes and key findings (on #fbf3dd).

### Neutral
- **Desk** (#e9e8e3): page background behind the sheet.
- **Sheet** (#fbfbf8): the sheet itself.
- **Panel** (#ffffff): charts and cards on the sheet.
- **Rule** (#cfcac0): table rows and quiet dividers.
- **Sea** (#dceef8): sea fill, selected row, hover fill.

### Named rules
**The Data Owns Colour Rule.** Colour appears only where it means something. Chrome is ink, sheet and rule.
**The Same Meaning Rule.** Cyan is always water, sienna always dryness or loss, on every page and chart.

## Typography

**Display font:** Barlow Condensed (with Hind Siliguri for Bangla)
**Body font:** Barlow (with Hind Siliguri)
**Water names:** Source Serif 4 italic

**Character:** survey-map lettering. Condensed caps name places and sheets; a plain grotesk carries the text; italic serif names water, as printed maps do.

### Hierarchy
- **Wordmark** (700, clamp(2.25rem, 5vw, 3.5rem), uppercase, 0.06em): the title block only.
- **Display** (700, clamp(2.5rem, 4.4vw, 3.75rem), 0.98): one page question, such as "When is it safe to plant?".
- **Headline** (700, 34px): section headings.
- **Title** (600, 22px): card and module titles.
- **Body** (400, 17px, 1.6, max 62ch): explanations. Tabular figures everywhere.
- **Label** (500, 13px, uppercase, 0.06em): table headers and title-block keys only.

### Named rules
**The No Costume Mono Rule.** Numbers use Barlow with tabular figures. Monospace appears only for real code (Methods).
**The No Kicker Rule.** No small label above a heading. `PageHeader` ignores its `eyebrow` prop on purpose.

## Layout

One sheet, max 1440px, 36px inner padding (16px on phones). Sections sit 96px apart on the overview. The overview first screen is a two-column grid, `minmax(0,1.25fr) minmax(0,1fr)`: the 3D map on the left; question, how-to-read list, key, readout and site table on the right. Below 1280px it stacks, map first. Tables run north to south (Dinajpur, Rajshahi, Jashore, Barishal) so they read like the map.

## Elevation & Depth

Flat. No shadows. Depth comes from the sheet sitting on the desk and from the 3D map itself. The only lit surface is the three.js scene (hemisphere plus one directional light).

## Shapes

Square corners everywhere (`rounded: 0`). Borders are 1px ink or rule. Range bars are 6px cyan with a 3px ink median tick. Sites are survey triangles; the selected one is filled.

## Components

- **Mark (Season Stack):** three tower slices, white on top, pale blue, dark blue at the base, 3px ink outline. `components/Mark.tsx` and `app/icon.svg`. Minimum 16px.
- **Title block + sheet index:** `components/Shell.tsx`.
- **Tower map:** `components/TowerMap.tsx`. One authored motion: the land lifts off the sheet, then seasons stack up oldest first (off under reduced motion). Hover a slice for its season; click to select a site; unselected towers fade to 40%.
- **Buttons:** primary = ink fill, sheet text, cyan on hover. Secondary = ink border, sea on hover. Both square.
- **Segmented control:** bordered cells, the active one ink-filled.
- **Card:** white panel, 1px ink border, no radius, no shadow.

## Do's and Don'ts

- Do put the finding in the heading or readout, with its number.
- Do give every range its denominator ("39 of 45 seasons had a real onset").
- Do keep Bangla equal to English: every new string goes into both dictionaries in `lib/i18n.tsx`.
- Don't add rounded corners, shadows, glow or gradients (the onset ramp is data, not decoration).
- Don't add KPI tile rows; use ruled rows: figure, statement, note.
- Don't use colour without a meaning listed above.
- Don't load anything from the network: the export must run offline.
