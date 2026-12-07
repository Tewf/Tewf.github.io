---
name: tewf.github.io
description: An index of real work on squared paper, with one dark gold kept for measured results.
colors:
  paper: "#F7F7F9"
  surface: "#FFFFFF"
  raised: "#FFFFFF"
  sunken: "#EFEFF3"
  ink: "#101014"
  dim: "#55575F"
  muted: "#6A6D77"
  line: "#1010141F"
  grid: "#10101410"
  result: "#8A5F00"
  correction: "#B23A1B"
  field-violet: "#CFC0FF"
  field-mint: "#BFEFDC"
  field-peach: "#FFD9C4"
  field-blue: "#C6DCFF"
  teal: "#3B2BFF"
  gold: "#9A6B00"
typography:
  display:
    fontFamily: "Archivo Variable, Archivo Metric, system-ui, sans-serif"
    fontSize: "clamp(3.2rem, 9vw, 8.5rem)"
    fontWeight: 800
    lineHeight: 0.86
    letterSpacing: "-0.055em"
    fontVariation: "'wdth' 118"
  headline:
    fontFamily: "Archivo Variable, Archivo Metric, system-ui, sans-serif"
    fontSize: "clamp(2.2rem, 5vw, 4rem)"
    fontWeight: 750
    lineHeight: 1.05
    letterSpacing: "-0.04em"
    fontVariation: "'wdth' 112"
  section:
    fontFamily: "Archivo Variable, Archivo Metric, system-ui, sans-serif"
    fontSize: "clamp(1.6rem, 3.2vw, 2.6rem)"
    fontWeight: 750
    lineHeight: 1.05
    letterSpacing: "-0.04em"
    fontVariation: "'wdth' 112"
  row-title:
    fontFamily: "Archivo Variable, Archivo Metric, system-ui, sans-serif"
    fontSize: "clamp(1.35rem, 2.3vw, 2.05rem)"
    fontWeight: 720
    lineHeight: 1.05
    letterSpacing: "-0.035em"
    fontVariation: "'wdth' 110"
  title:
    fontFamily: "Archivo Variable, Archivo Metric, system-ui, sans-serif"
    fontSize: "clamp(1.1rem, 1.7vw, 1.35rem)"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.04em"
  body:
    fontFamily: "Archivo Variable, Archivo Metric, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "normal"
  lede:
    fontFamily: "Archivo Variable, Archivo Metric, system-ui, sans-serif"
    fontSize: "clamp(1.02rem, 1.3vw, 1.18rem)"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "normal"
  label:
    fontFamily: "JetBrains Mono Variable, ui-monospace, SF Mono, Menlo, Consolas, monospace"
    fontSize: "0.76rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  figure:
    fontFamily: "JetBrains Mono Variable, ui-monospace, SF Mono, Menlo, Consolas, monospace"
    fontSize: "0.8rem"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "tabular-nums lining"
rounded:
  r: "20px"
  r-sm: "12px"
  pill: "999px"
spacing:
  page-inline: "clamp(18px, 3.5vw, 40px)"
  row-block: "clamp(1.1rem, 2vw, 1.6rem)"
  section-top: "clamp(2.6rem, 5vw, 4rem)"
  gutter: "clamp(12px, 1.4vw, 20px)"
  grid-cell: "28px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    padding: "0.72rem 1.4rem"
  button-secondary:
    backgroundColor: "color-mix(in srgb, #FFFFFF 75%, transparent)"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0.72rem 1.4rem"
  button-secondary-hover:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0.72rem 1.4rem"
  now-link:
    backgroundColor: "color-mix(in srgb, #FFFFFF 70%, transparent)"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0.45rem 0.95rem"
  index-row:
    textColor: "{colors.ink}"
    padding: "clamp(1.1rem, 2vw, 1.6rem) 0"
  row-picture:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.r}"
  pin:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.r}"
    padding: "0.85rem 0.95rem 1rem"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.r}"
    padding: "1.1rem 1.2rem"
  preview-panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.r}"
    padding: "0.85rem"
  caveat:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.dim}"
    rounded: "{rounded.r}"
    padding: "1rem 1.15rem"
  site-header:
    backgroundColor: "color-mix(in srgb, #F7F7F9 70%, transparent)"
    textColor: "{colors.ink}"
    height: "58px"
    padding: "0 clamp(18px, 3.5vw, 40px)"
---

# Design System: tewf.github.io

Format: the DESIGN.md spec (frontmatter tokens, then the eight canonical sections). Rewritten 2026-12-07 from
`src/styles/style.css` and `public/site/tokens.css` after the redesign replaced the iridescent board; the earlier
version is in git history.

## Overview

**Creative North Star: "The Lab Notebook Index"**

The page is the corner of a squared notebook page. A fine 28px grid fades out
from the top left, the name is written large across it, and below it sits an
index of the work, one row per piece. Each row gives the title, one line of what it is, the
result in gold, and where and when. A picture of the work appears beside whichever
row the eye is on. A board of real captures and charts closes the page for the
reader who wants to look rather than read.

The site owns one colour, a dark gold, and spends it only on measured results. Everything
else is ink, white and hairlines, because most pictures are figures rendered on
white by repositories this site does not build, and a surface that matches them
stops the page fighting its own content. Monospace appears only where the content
is machine truth: results, paths, dates, captions, table headers.

The confirmed rejections: nothing sits above a heading (no kicker, no eyebrow),
and there is no dark scheme. No component carries a colour except a result (gold)
and a published correction (rust). No surface floats in a translucent pane over a
decorative field.

**Key Characteristics:**

- Squared paper behind the opening only, masked out before the work.
- An index of rows, two thirds of the width, with the pointed row's picture in the last third.
- One accent, dark gold, for measured results and nothing else.
- Archivo on two axes carries the name, headings and body; JetBrains Mono carries evidence.
- Hairlines separate; shadows belong to things that lift or float (pins, the row picture).
- Light only, by decision, with a stated condition for reconsidering it.

## Colors

A near-white ground and near-black ink, a faint ink grid behind the opening, and
one dark gold.

### Primary

- **Signal Ink** (`#101014`): all body text, headings, the primary button fill,
  the current navigation underline, the emphasised chart bar, the selection
  highlight and the focus ring.

### Secondary

- **Result Gold** (`#8A5F00`, `--result`, declared in the site stylesheet): the
  text of a measured result in an index row and on a board pin. It is the shared
  `--gold` (`#9A6B00`) darkened until it holds as text: 5.28:1 on the ground and
  5.65:1 on white (computed with the WCAG formula), where `--gold` gives 4.4:1 on
  the ground and fails.

### Tertiary

- **Correction Rust** (`#B23A1B`): the heading of a published-correction panel and
  nothing else (5.98:1 on white).

### Neutral

- **Page Ground** (`#F7F7F9`): the body ground.
- **Grid Ink** (`#10101410`): the 1px lines of the squared paper, ink at about 6%.
- **Component White** (`#FFFFFF`): pins, cards, panels, the row picture's frame.
- **Loading Ground** (`#EFEFF3`): the placeholder behind a pin image before it paints.
- **Secondary Ink** (`#55575F`): the line under a row title, inactive navigation,
  card descriptions, caveat prose, the Now panel's sentences (6.73:1 on the ground).
- **Label Grey** (`#6A6D77`): where and when in a row, pin captions, chart labels,
  table headers, the footer note (4.83:1 on the ground).
- **Hairline** (`#1010141F`): every border, divider, row rule and table rule.

### Contract colours this site does not use

- **Field Violet, Mint, Peach, Blue** (`#CFC0FF`, `#BFEFDC`, `#FFD9C4`,
  `#C6DCFF`), **Legacy Teal** (`#3B2BFF`) and **Legacy Gold** (`#9A6B00`). They
  are defined in the shared `public/site/tokens.css` and pinned by
  `site/tokens.lock.json`, because sibling project sites on this origin link that file. No selector in this
  site reads them; `--result` is derived from `--gold` but declared locally.

### Named Rules

**The Gold Means Measured Rule.** Result Gold sets a number the work produced and
nothing else. It is never a link colour, a hover, a heading, a button or a
decoration. A row or pin without an honest number shows no gold at all.

**The Correction Rule.** Correction Rust marks a published correction and nothing
else.

**The No Dark Scheme Rule.** `color-scheme: light` is declared. Most pictures are
rendered on white by repositories this site does not build; inverting around them
gives white slabs on black. A dark scheme becomes possible the day those figures
are re-rendered on dark grounds.

**The Shared Names Rule.** `public/site/tokens.css` is served unhashed and linked by
sibling sites. Its names are an additive-only contract checked against
`site/tokens.lock.json` on every build: values may change, names may be added,
removal or renaming lands in the same commit as the lock file. It holds custom
properties only. A colour only this site needs, like `--result`, is declared in
`src/styles/style.css`.

## Typography

**Display Font:** Archivo Variable (with `Archivo Metric`, then system-ui)
**Body Font:** Archivo Variable (same stack; roles differ by weight and `wdth`)
**Label/Mono Font:** JetBrains Mono Variable (with ui-monospace, SF Mono, Menlo, Consolas)

**Character:** one widened grotesque, heavy at display scale and quiet at reading
scale, against a monospace that appears only for numbers, paths and dates. A lab
notebook rather than a brochure.

### Hierarchy

- **Display** (800, `clamp(3.2rem, 9vw, 8.5rem)`, line-height 0.86, `wdth` 118,
  -0.055em, in its own case): the name on the home page, one word per line. The
  surname steps down to weight 350 and `wdth` 112 rather than to a grey, so both
  lines keep full contrast.
- **Headline** (750, `clamp(2.2rem, 5vw, 4rem)`, `wdth` 112): the page title on
  every other page.
- **Section** (750, `clamp(1.6rem, 3.2vw, 2.6rem)`, `wdth` 112): the home page's
  section headings (the index, open source, the board) and the footer's "Write to me".
- **Row title** (720, `clamp(1.35rem, 2.3vw, 2.05rem)`, `wdth` 110, -0.035em): the
  title of an index row.
- **Title** (600, `clamp(1.1rem, 1.7vw, 1.35rem)`): section headings on reading pages.
- **Body** (400, 16px, line-height 1.55): prose at a 68ch measure.
- **Lede** (400, `clamp(1.02rem, 1.3vw, 1.18rem)`): the sentence under a title, in
  Secondary Ink; on the home page in Signal Ink, because it is who this is.
- **Label** (400, 0.72rem to 0.8rem, monospace, Label Grey): where and when,
  captions, the repository of a contribution, meta lines, the footer note.
- **Figure** (monospace, `tabular-nums lining`): every number meant to be compared;
  in gold when it is a result.

### Named Rules

**The Mono-Is-For-Evidence Rule.** Monospace marks machine truth: a result, a
path, a date, a caption, a table header. Never prose, a heading, a button or a lede.

**The One Family, Two Axes Rule.** Hierarchy comes from Archivo's weight and `wdth`
axes and from scale, never from a second sans.

**The Metric Fallback Rule.** The name is set at up to 136px, so the swap from a
fallback face is visible on a cold cache. `Archivo Metric` is a local-only
`@font-face` matched to Archivo's metrics. The first paint has the same size and
shape. Any face that carries the name inherits this.

**The Nothing Above A Heading Rule.** No kicker, eyebrow or category label above a
heading, on the site or in the share image (`tools/og.html`). The course and the
university open the sentence under the name.

## Layout

A centred column, `max-width: 1440px`, fluid inline padding
`clamp(18px, 3.5vw, 40px)`. Reading pages cap every direct child of `main` at 920px;
the home page's opening, index, open-source list and board use the full width.

The home opening is a two-column grid (8fr and 4fr): the name, lede and two actions
on the left, the Now panel on the right, bottom-aligned, closed by a hairline. It
stacks under 900px. The squared paper is `body::before`: two 1px linear gradients
on a 28px cell, `height: min(100vh, 980px)`, masked by a radial gradient centred at
18% 10% that is opaque to 35% and gone by 78%.

The index list takes two thirds of the width. Each row is a three-column grid
(title and line, result, where and when). The pointed row's picture is absolutely
positioned in the last third, level with its row; with nothing pointed at, the
first row's picture stands in. Under 980px, or without hover, every row carries
its own 88px picture and the list takes the full width. The open-source list
follows the same two-thirds rule.

The board is CSS multi-column masonry: four columns, three under 1180px, two under
820px, one under 460px.

### Named Rules

**The Paper Stops Before The Work Rule.** The grid is behind the opening only. No
row, pin or picture is read against it.

**The Index Before The Board Rule.** The rows come first because they carry the
claim and the number; the board follows for the reader who wants pictures.

## Elevation & Depth

Flat by default, separated by 1px hairlines. Shadows belong only to things that
lift or float above the page.

### Shadow Vocabulary

- **Pin rest** (`0 1px 2px #1010140A, 0 10px 26px -18px #10101433`): a board pin at rest.
- **Pin lift** (`0 2px 6px #1010140F, 0 26px 50px -24px #1010143D`): the same on
  hover and focus-visible, with a 6px rise.
- **Row picture** (`0 1px 2px #1010140A, 0 24px 50px -30px #10101440`): the picture
  floating beside the pointed index row.

One translucent surface remains: the sticky header (70% ground, 18px backdrop blur).

### Named Rules

**The Hairline-First Rule.** A new surface separates itself with a 1px hairline. A
shadow needs a reason: the thing lifts, or floats above other content.

**The Lift Ladder Rule.** Movement scales with the element: a button rises 2px, a
card 4px, a pin 6px, a row title slides 10px right. All on
`cubic-bezier(.16, 1, .3, 1)`, 0.28s to 0.45s.

## Shapes

Two radii and a pill. Surfaces take 20px (pins, cards, panels, the row picture).
Figures nested inside a surface take 12px, as does the row picture on small
screens. Anything you act on that is not a row or a card takes 999px (buttons, the
Now links, the repository chip). Borders are single hairlines. The index rows have no corners
at all: they are ruled lines, like a notebook.

## Components

### Buttons

- **Shape:** pill, 0.72rem by 1.4rem, 0.92rem at weight 550.
- **Primary:** ink fill, ground text. One per viewport.
- **Secondary:** 75% white with a hairline border.
- **Hover / Focus:** both rise 2px; the secondary turns opaque white and steps its
  border to Secondary Ink.

### Navigation

- **Header:** sticky, 58px, 70% translucent ground with an 18px blur and a hairline
  bottom. The name (700, `wdth` 110), then Research, Work, Contact at 0.92rem in
  Secondary Ink, then the language link and the GitHub chip in monospace.
- **Current page:** ink, with a 1.5px inset ink underline.
- **Phone (under 640px):** two lines, the name and the language, then the three
  sections; the GitHub chip hides because the opening and footer carry it.
- **Footer:** a hairline, "Write to me" at Section size, the e-mail, LinkedIn and
  GitHub as plain underlined links, and a monospace note in Label Grey.

### Now Panel

It sits beside the name on the home page. A small heading (1rem, 650) tops two
sentences in Secondary Ink: what he studies, and the internship topics he is
looking for. Three pill links follow (e-mail, LinkedIn, GitHub), 70% white with a
hairline.

### Index Row (signature)

The site's defining component. A ruled row that is one link.

- **Content:** row title; one line in Secondary Ink at 0.93rem, 48ch; the result in
  Result Gold, monospace 0.8rem; where and when right-aligned in Label Grey.
- **Picture:** 4:3, `object-fit: contain` on white, hairline, 20px radius, the
  row-picture shadow. It fades and rises in over 0.3s to 0.45s.
- **States:** on hover or focus-within the row's picture shows, its title slides
  10px right, and every other row dims to 42% opacity.
- **Order:** rows sort moving pictures first, then by lead.

### Open-Source List

Pull requests to other people's projects, refreshed from GitHub at each deploy by
`tools/contributions.mjs`. Ruled rows like the index: repository in monospace,
title at weight 600 (underlined on hover), state and date in Label Grey.

### Board Pin

A white card in a masonry column whose top is a real artifact.

- **Face:** a 0.9rem weight-550 description, the result in gold monospace where
  there is one, and the project in Label Grey monospace.
- **States:** rises 6px into pin lift on hover and focus-visible, only under
  `(hover: hover)` and `prefers-reduced-motion: no-preference`.

**The Stills-First Rule.** The markup ships the still and carries the animation in
`data-motion`; the entry script swaps it only when reduced motion is not
requested, because no CSS rule stops an animated image looping.

**The Alt-Empty Pin Rule.** A pin image has `alt=""` because its description is the
visible caption inside the same link.

### Preview Panel, Cards, Caveat, Charts (project pages)

- **Preview panel:** white, hairline, 20px, sticky 70px from the top; images in
  equal columns, `object-fit: contain`, at 50% opacity and half saturation at rest.
- **Cards:** white, hairline, 20px, 1.1rem by 1.2rem; a monospace tag, a 620-weight
  title, a Secondary Ink description; rise 4px on hover.
- **Caveat:** white, hairline, 20px; a heading in Correction Rust over Secondary Ink prose.
- **Charts:** hand-drawn inline SVG, monospace 11px labels in Label Grey; the
  emphasised bar in ink, the other in Label Grey; gridlines are the hairline.

### Share Image

`public/og.png`, 2400 by 1260, rendered from `tools/og.html` by `node tools/og.mjs`
(headless Chrome). Same world: squared paper, the name, one sentence, the domain
in monospace. Re-render it when the opening changes.

## Do's and Don'ts

### Do:

- **Do** set a measured result in Result Gold (`#8A5F00`), monospace, lining figures.
- **Do** separate surfaces with a 1px hairline (`#1010141F`) on white or on the ground.
- **Do** keep the squared paper behind the opening only.
- **Do** give focus everything hover has: a focused row shows its picture as a pointed one does.
- **Do** scale motion with the element (2px, 4px, 6px, 10px) and gate it behind
  `prefers-reduced-motion: no-preference`.
- **Do** keep the page readable without JavaScript: every row, picture and result is in the HTML.
- **Do** add token names to the shared file freely, and update the lock file in the
  same commit as any removal or rename.

### Don't:

- **Don't** use gold for anything but a result: not links, hovers, headings or decoration.
- **Don't** put a kicker, eyebrow or category label above a heading.
- **Don't** bring back a coloured field, a gradient wash or a translucent pane over decoration.
- **Don't** add a dark scheme while the figures are rendered on white.
- **Don't** crop a figure to fill a frame; charts are contained, never covered.
- **Don't** introduce a second sans or a display-only face.
- **Don't** set prose, headings, buttons or ledes in monospace.
- **Don't** load anything from a CDN or run third-party code in the browser.
