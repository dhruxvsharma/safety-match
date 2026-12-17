---
name: Safety Match
description: A React button you strike before it works, shown in one framed column of hairline cells with a single lit-match colour.
colors:
  ember: "#c4501a"
  ember-night: "#ff8a3d"
  background: "#f4f4f2"
  foreground: "#161615"
  muted: "#4f4e4b"
  subtle: "#6b6a66"
  faint: "#a8a7a2"
  line: "rgb(22 22 21 / 0.09)"
  well: "rgb(22 22 21 / 0.04)"
  field: "#fafaf9"
  tick: "rgb(22 22 21 / 0.16)"
  segment: "#ffffff"
  patch: "#fdfcfa"
  fire: "rgb(255 140 50 / 0.2)"
  mat: "#f7f7f5"
  mat-rule: "rgb(22 22 21 / 0.05)"
  background-night: "#0f0f0e"
  foreground-night: "#ededeb"
  muted-night: "#b5b4b0"
  subtle-night: "#8d8c88"
  faint-night: "#52514e"
  line-night: "rgb(255 255 255 / 0.085)"
  well-night: "rgb(255 255 255 / 0.04)"
  field-night: "#151514"
  tick-night: "rgb(255 255 255 / 0.11)"
  segment-night: "#262624"
  patch-night: "#201d19"
  fire-night: "rgb(255 130 40 / 0.14)"
  mat-night: "#131312"
  mat-rule-night: "rgb(255 255 255 / 0.04)"
  match-stick: "#d6b58a"
  match-head: "#9a3322"
  match-head-burnt: "#3a1a12"
  flame: "#ff9a38"
  flame-core: "#fff0c4"
typography:
  wordmark:
    fontFamily: "Instrument Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(52px, 14.6vw, 118px)"
    fontWeight: 600
    lineHeight: 0.92
    letterSpacing: "-0.055em"
  display:
    fontFamily: "Instrument Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Instrument Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: "22px"
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Instrument Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: "22px"
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Instrument Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "22px"
    letterSpacing: "-0.006em"
  body-secondary:
    fontFamily: "Instrument Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13.5px"
    fontWeight: 400
    lineHeight: "21px"
    letterSpacing: "-0.006em"
  control:
    fontFamily: "Instrument Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 500
    lineHeight: "22px"
    letterSpacing: "-0.006em"
  mono:
    fontFamily: "Fragment Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "12.5px"
    fontWeight: 400
    lineHeight: "21px"
  mono-small:
    fontFamily: "Fragment Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "22px"
  label:
    fontFamily: "Fragment Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "10.5px"
    fontWeight: 400
    lineHeight: "16px"
    letterSpacing: "0.07em"
  measure:
    fontFamily: "Fragment Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "10px"
    fontWeight: 400
    lineHeight: 1
  hand-note:
    fontFamily: "Caveat, ui-rounded, cursive"
    fontSize: "18px"
    fontWeight: 500
    lineHeight: "17px"
  hand-signature:
    fontFamily: "Caveat, ui-rounded, cursive"
    fontSize: "30px"
    fontWeight: 500
    lineHeight: "32px"
rounded:
  focus: "4px"
  sm: "6px"
  icon-box: "7px"
  md: "8px"
  full: "9999px"
spacing:
  gutter: "20px"
  gutter-wide: "24px"
  band: "28px"
  row: "48px"
  column: "768px"
  mat-grid: "8px"
components:
  section-head:
    typography: "{typography.headline}"
    textColor: "{colors.foreground}"
    height: "{spacing.row}"
    padding: "0 24px"
  nav-link:
    typography: "{typography.control}"
    textColor: "{colors.subtle}"
    rounded: "{rounded.sm}"
    padding: "4px 8px"
  nav-link-active:
    textColor: "{colors.foreground}"
  icon-button:
    textColor: "{colors.subtle}"
    rounded: "{rounded.sm}"
    size: "32px"
  icon-button-hover:
    backgroundColor: "{colors.well}"
    textColor: "{colors.foreground}"
  copy-button:
    textColor: "{colors.subtle}"
    rounded: "{rounded.sm}"
    size: "28px"
  segmented:
    backgroundColor: "{colors.well}"
    rounded: "{rounded.md}"
    padding: "2px"
  segmented-option:
    typography: "{typography.control}"
    textColor: "{colors.subtle}"
    rounded: "{rounded.sm}"
    height: "24px"
    padding: "0 10px"
  segmented-option-active:
    backgroundColor: "{colors.segment}"
    textColor: "{colors.foreground}"
  switch-on:
    backgroundColor: "{colors.foreground}"
    rounded: "{rounded.full}"
    height: "18px"
    width: "30px"
  text-field:
    backgroundColor: "{colors.field}"
    typography: "{typography.body-secondary}"
    rounded: "{rounded.sm}"
    height: "28px"
    padding: "0 8px"
  command:
    backgroundColor: "{colors.field}"
    textColor: "{colors.muted}"
    typography: "{typography.mono-small}"
    rounded: "{rounded.md}"
    padding: "4px 4px 4px 12px"
  status-pill:
    backgroundColor: "{colors.field}"
    typography: "{typography.control}"
    rounded: "{rounded.full}"
    height: "28px"
    padding: "0 12px 0 10px"
  icon-box:
    backgroundColor: "{colors.field}"
    textColor: "{colors.subtle}"
    rounded: "{rounded.icon-box}"
    size: "28px"
  icon-box-lit:
    textColor: "{colors.ember}"
  colophon-cell:
    typography: "{typography.mono}"
    padding: "16px 24px"
---

# Design System: Safety Match

## Overview

**Creative North Star: "The Specimen Sheet with One Lit Match"**

The page is a single framed column of ruled cells, the way a component reference sheet or a technical drawing lays out its facts: ruled rails down both sides (a tick every 8px, the strip's own grid, a longer one every 64), hairlines running the full width of the window, bands of fine striker grit between sections, and every section a set of bordered cells under a 48px head that carries a short mono note. Hierarchy is carried by grey and weight inside one sans, never by colour or by size jumps. Nothing sits above the button; the margin notes say how to strike it. Below it, a burn gauge read like a fuse: a hairline ruled a tick a second (longer at the ends), feathered out over its outer 14% so it has no hard ends; while lit, an ember line burns back along it with a flickering spark at its end, following the match's real `--burn` and fading in from the left the same way, faster and hotter in the last two seconds. A mono readout either side: the state (unlit, burning beside a letter-sized flickering flame, deployed, went out) and the seconds, an estimate from the burn's own pace that never counts back up. The figure carries the seconds at 12px medium; the ~ and the unit sit back at 10px and half strength, and "to spare" is set in the sans. Press in time and the fuse stops where it was, turns to ink, says what you had to spare and fades; let it burn out and the spark goes up as a wisp of smoke. Readouts change with a 3px rise and a small blur. By day it sits in a pool of light on the paper; by night on a feathered patch of grit.

Into that grey sheet comes exactly one colour, ember, the glow of a lit match. It appears only when something is alive: the status dot while a match burns, the fire icon in the facts grid, the caret, a text selection, and the warmth the pointer leaves on the large wordmark at the foot of the page. Everything else is ink on paper, in an ivory day theme and a near-black night theme that swap with a circular reveal from the toggle.

Density is calm and even. Rows are 48px, gutters 20px (24px from 640px up), body text is 14px on a 22px line. Personality comes from small physical details rather than ornament: two handwritten margin notes with drawn arrows, a tally of spent matches counted in fives, an 8px-ruled bench for the playground, a signature in the colophon.

**Key Characteristics:**
- One 768px column framed by ruled rails, with full-bleed hairlines and 40px grit bands between sections.
- Sections are bordered cells under a 48px head whose anchor link appears on hover.
- One colour, ember, reserved for live, lit and pointer-warmed states.
- Instrument Sans for everything read, Fragment Mono for code, facts, measurements and the colophon, Caveat only for margin notes and the signature.
- Pikaicons line icons at a 1.75 stroke, usually 13–15px, often seated in a 28px icon box.
- Flat surfaces; depth comes from the flame's glow, not shadows.

## Colors

A warm grey sheet in two themes with a single ember accent and a small set of illustration materials that belong to the matches themselves.

### Primary
- **Ember** (`ember`, night `ember-night`): the lit match. Used for the pulsing live status dot, the lit fire icon box (icon in ember, border ember at 40%), `::selection` (ember at 24%), the text caret, and the wordmark glow (ember at 55%, masked to a 110px circle at the pointer). It never fills a button, link, border at rest, or focus ring.

### Neutral
- **Ivory Sheet / Night Sheet** (`background`, `background-night`): the page and the header (86% over a blur).
- **Ink** (`foreground`): headings, body, active states, the on switch, the focus ring.
- **Muted** (`muted`): sub-heading line under the title, command text, inline code names, prop types.
- **Subtle** (`subtle`): all secondary text, inactive nav and segments, icons at rest, cell labels.
- **Faint** (`faint`): marks that need no reading: the `$` prompt, dimension and ruler lines, the anchor icon at rest, the idle status dot.
- **Line** (`line`): every rail, hairline and cell border, and the underline of links at rest.
- **Well** (`well`): hover fill for icon buttons and table rows, the segmented track, the field focus halo.
- **Field** (`field`): command boxes, inputs, the status pill, icon boxes.
- **Tick** (`tick`): the ruler ticks on the column's rails.
- **Grit** (`.grit`): sparse specks over `well` in the section bands, brown by day and warm white by night.
- **Segment** (`segment`): the raised active segment.

### Materials (illustration only)
- **Hero Patch** (`patch`): by day a near-white pool of light with no grain; by night the feathered striker patch, grain at 0.5.
- **Fire Glow** (`fire`): the radial warmth over the stage while a match is lit or has fired.
- **Bench Mat** (`mat`, `mat-rule`): the playground bench, ruled every 8px.
- **Match stick, head, burnt head, flame, flame core** (`match-stick`, `match-head`, `match-head-burnt`, `flame`, `flame-core`): the spent matches of the tally, and the app icon.
- **App icon** (`src/assets/icon.svg`: the favicon, and inlined as the header logo): a close-up of one match on a 64-unit tile with a 15 radius. The ground is warm white in the softest diagonal gradient (#fffdf9 to #f1e7d8) with fine paper grain, warmed round the flame, and a white rim on the top edge. The match lies at 46°, its head a little below centre and its stick running off the bottom-left corner: a squared pine stick 10 units wide with a lit face and a shaded side, grain lines and noise along it, and a soft shadow cast down-right. The head is half again the stick's width, a bead of paste wrapped round its end. Lit, firelight warms the wood, char creeps down from the head, the head is charcoal with a bump-lit surface and a hot orange rim where the flame wraps it, and the flame rises off it: one soft teardrop leaning a touch right, an orange outer layer whose tip fades to nothing, an amber body and a pale core at the root, each with a slight turbulent waver and blur (softest outside, crispest at the core), a faint blue where it leaves the head, and its light thrown on the paper behind. Unlit (header only), the head is red paste and everything marked `icon-lit` fades out; the flame's position sits on an inner group so the flicker never moves it. At 16px it reads as a flame on a stick.

### Named Rules
**The One Lit Match Rule.** Ember marks something live or warmed by the pointer, and nothing at rest. If the element would still be ember with nothing happening, it is the wrong colour.

**The Ink Steps Up Rule.** Active and hovered controls move from subtle to ink (and onto `well` or `segment`), not to a colour.

**The Materials Stay In The Picture Rule.** Stick, head, flame and grit colours draw matches and their surroundings; they never become UI colours.

## Typography

**Display Font:** Instrument Sans (variable, 400–700, self-hosted, with ui-sans-serif, system-ui)
**Body Font:** Instrument Sans
**Label/Mono Font:** Fragment Mono 400 (with ui-monospace, SFMono-Regular, Menlo)
**Hand Font:** Caveat (variable, self-hosted, with ui-rounded, cursive)

**Character:** One quiet grotesk does all the reading at nearly one size; a neutral mono takes over wherever the page states a fact, a value or code; a hand appears twice in the margin and once to sign off.

### Hierarchy
- **Wordmark** (600, clamp(52px, 14.6vw, 118px), 0.92, -0.055em): the faint name at the foot of the page, ink at 6%. Once per page.
- **Display** (600, 28px, 1, -0.04em): the page title under the stage.
- **Headline** (600, 15px, -0.02em): section heads.
- **Title** (600, 14px, -0.015em): cell titles in How it works and Good to know.
- **Body** (400, 14px/22px, -0.006em): all reading text.
- **Body secondary** (400, 13.5px/21px, subtle): cell descriptions; 13px for prop descriptions, control labels and nav.
- **Control** (500, 12.5px): segmented options, the status pill, Reset, the footer bar.
- **Mono** (400, 12.5px/21px): the facts grid, the JSX snippet, colophon values, prop names. **Mono small** (12px): commands, types, defaults, package-manager tabs. 11px for step indexes and the event log; 10px for dimension figures.
- **Label** (Fragment Mono 400, 10.5px, 0.07em, uppercase, subtle): column heads of the API table and field labels of colophon cells only.
- **Hand note** (Caveat 500, 18px/17px, subtle, rotated 4–5°): the two margin notes beside the stage, from 768px up.
- **Hand signature** (Caveat 500, 30px/32px, rotated -4°): the colophon signature.

### Named Rules
**The Grey Not Size Rule.** Between 13px and 15px, importance is set by weight and grey, not by adding sizes. Only the title and the wordmark break scale.

**The Mono States Facts Rule.** Anything that is a value, a measurement, a command, or a prop is in Fragment Mono; prose is never mono.

**The Two Notes and a Signature Rule.** Caveat appears in exactly three places: the two margin notes and the footer signature. It is never a heading, label or button.

## Layout

One centred column, 768px wide (`max-w-[768px]`), with 1px `line` rails on both sides. Every row is a full-width block with a `line` hairline below, so the horizontal rules cross the whole window while the vertical rails stop at the column. Between sections sits a 40px band of striker grit. Over the rails runs a ruler (`.ruler`): 4px ticks every 8px and 8px ticks every 64px, hidden below 640px.

The page reads top to bottom: sticky 48px header; the stage (320px, 340px from 640px) with the button on its grit patch; the intro (a mono kicker and the live status pill, a 36–44px name, one sentence of what it is, then the install pill, Try it and Source); four stat cells (size, burn time, reset time, and your strikes with the match tally); then Install, Playground, How it works, API and Good to know, each a 48px section head followed by bordered cells; then the colophon footer and the wordmark.

Cells: two columns from 640px (`sm`), one below; inner borders are drawn per cell so the grid reads as ruled paper. Gutters are 20px, 24px from 640px. Fixed rows are 48px (header, section heads, fact cells, playground controls, footer bar), the API column-head row 36px. The footer follows the Bubble Wrap page, in ruled rows: the author (Made by, the GitHub avatar, the name, which falls apart letter by letter when touched and hops back, a one-line bio, round X/GitHub/LinkedIn buttons with playful tooltips, and a faint Caveat signature that writes itself again in ember on hover); a More from me head and three link cards to the other projects, each with its link-preview image; then Built with, Works with and Say hello; then the wordmark and the © bar. No licence, typeface or build details. `scroll-padding-top` is 48px so anchored sections land under the header; smooth scrolling only without reduced motion.

Breakpoints in use: 480px (playground offers the 384px width), 640px (two-column cells, header nav shown, wider gutters), 768px (margin notes shown).

## Elevation & Depth

Flat. Surfaces sit on the sheet separated by hairlines, not shadows; the header separates by an 86% background with `backdrop-blur-md` and its bottom hairline. Depth on the stage comes from light: the pool of light by day or the grit patch by night, and the radial fire glow that rises in 600ms and fades over 1600ms.

### Shadow Vocabulary
- **Segment lift** (`box-shadow: 0 1px 2px rgb(0 0 0 / 0.08), 0 0 0 0.5px rgb(0 0 0 / 0.06)`): the active option of a segmented control.
- **Switch knob** (`box-shadow: 0 1px 2px rgb(0 0 0 / 0.18)`): the knob of a switch.
- **Field halo** (`box-shadow: 0 0 0 3px var(--well)`): a focused text field.
- **Ember pulse** (animated `0 0 0 0 → 0 0 0 4px`, ember at 45%, 1.4s): the live status dot while lit.

### Named Rules
**The Light Not Shadow Rule.** Only controls that are physically pressed or slid (segment, knob) get a shadow, and it stays under 2px. Containers never cast one.

## Shapes

Rectangular cells with square corners make the frame; rounding lives only on controls inside it. Focus outlines round to 4px, buttons, inputs and the copy target to 6px, icon boxes to 7px, the segmented track and command box to 8px, and the status pill, switch and status dot are fully round. Borders are always 1px `line`. Lines in the illustrations (dimension marks, ruler ticks, note arrows at 1.2px) are drawn in `currentColor` so they follow the grey they sit in.

## Components

### Header and navigation
A floating bar the width of the column, 52px tall with a 16px radius, sticky 16px below the top edge. At rest it is a faint glass panel; scrolled, it firms up (86% field, a stronger border and a soft long shadow). The logo is the app icon at 32px, and its match catches (flame in, ember glow around the tile) while the match on the box above burns; on hover it tips 4° and grows a touch. Section links share one highlight that slides (300ms) to the section in view or the link under the pointer, and the section in view carries a 4px ember dot; the links hide below 768px. On the right, Star on GitHub (with the live star count once there is one) and the theme toggle. Along the bar's foot a fuse burns as you scroll, an ember line with a glowing spark at its tip.

### Section head
48px row: headline at left with a 13px link icon that fades in on hover or focus; an optional control at right (segmented, Reset, a mono type name).

### Buttons
- **Icon button:** 36px (header) or 28px (copy), subtle icon; hover fills ink at 6–7% and steps to ink; presses to 90% and copy swaps to an ember check for 1.6s. The theme icon turns a little toward its next state on hover.
- **Text button (Reset, Back to top):** 12.5px medium subtle, 6px radius, same hover, presses to 96–97%; Reset dims to 40% when nothing changed, its icon leans back 45° on hover and spins a full turn when used.
- **Quiet links (Try it, Source):** the icon leans where the link goes: down for on the page, up and right for off the site.
- **Hover rule:** everything pressable points, fills a little ink and gives a little on press. Read-only rows (API, notes) only brighten: the API row raises a 2px ember marker at its left edge, a note lifts its icon box and warms it to ember.
- **Tooltips:** an inverted label (ink on background, 12px medium, 7px radius) that rises 3px in 160ms. It waits 450ms on hover, opens at once on keyboard focus, and the next one opens instantly for half a second after one closes. Never on touch, and only where the control doesn't say it in words: icon buttons, the logo, the install chip (which copies more than it shows), Reset and the tally.
- **Focus:** 1.5px ink outline, 2px offset, 4px radius, everywhere.

### Segmented control and tabs
Track in `well`, 8px radius, 2px inset; options 24px tall, 12.5px medium; the active option is lifted on `segment` with the segment shadow. The package-manager tabs are mono 12px over a hairline, with a 1px ink underline that fades in under the active one, and half-grows in at 25% under the one you're over.

### Switch
30 x 18px, fully round; off is ink at 14%, on is ink; a 14px knob in the background colour slides in 200ms and stretches to 17px while held. Its whole row's label toggles it.

### Inputs / Fields
28px, `field` background, 1px `line`, 6px radius, 13px text. Focus darkens the border to ink at 40% and adds the 3px `well` halo; no outline ring. The burn slider is drawn: a 3px track filled in ink to the value, a 16px knob on `segment` that grows slightly with a `well` halo on hover and gives on press.

### Command
A `field` box, 8px radius, 1px `line`: a faint `$`, the command in mono 12px muted, truncated, and a copy button at the right.

### Status pill
28px, fully round, `field` with a `line` border, 12.5px medium. A 7px dot: faint at rest, ember pulsing while lit, ink once fired; the text is a polite live region.

### Facts grid and icon box
Two-column 48px cells in mono 12.5px, each led by a 28px icon box (`field`, `line` border, 7px radius, 14px subtle icon). The fire fact turns ember while a match burns and shows the tally of spent matches in fives.

### Margin note
Caveat 18px in subtle with a hand-drawn 1.2px arrow to what it describes, rotated a few degrees, hidden from assistive tech and below 768px.

### Colophon and wordmark
A grid of cells, each a mono label over mono values: crafted by, build (short commit hash linking to the commit), date, license, stack (package@version for react, tailwindcss, motion, vite), typeface, icons, also by me, elsewhere, and the signature. Build, date and stack are injected at build time from `vite.config.ts`. Links underline in `line` and darken to the current colour on hover. Below, the wordmark: ink at 6%, with an ember copy revealed through a 110px circle at the pointer (500ms fade), then a 48px bar with the copyright and Back to top.

## Do's and Don'ts

### Do:
- **Do** put every new section in the frame: a 48px section head, bordered cells inside the 768px rails, and a 40px grit band before the next section. Section heads are 56px; cells pad 32px from the rails. How it works is four cards, each with a small animated drawing of its step: left alone they play through in turn with a progress bar, strike the hero and they follow it. The API is one compact row per prop.
- **Do** keep body text at 14px/22px Instrument Sans and set hierarchy with weight 600 and the subtle/muted greys.
- **Do** set values, commands, props, measurements and build facts in Fragment Mono.
- **Do** use Pikaicons at a 1.75 stroke, 12–15px, in `subtle`, stepping to ink on hover.
- **Do** keep motion on `cubic-bezier(0.16, 1, 0.3, 1)` and stop every looping animation under `prefers-reduced-motion`.
- **Do** derive any build detail shown on the page from `vite.config.ts` rather than hand-typing it.

### Don't:
- **Don't** use ember for anything at rest: not buttons, links, borders, headings or the focus ring.
- **Don't** use Caveat beyond the two margin notes and the signature.
- **Don't** add mono uppercase labels above section heads or titles; the label style is for table column heads and colophon fields only.
- **Don't** give cells, the stage or the header a drop shadow, radius or tinted panel; the frame is hairlines on the sheet.
- **Don't** set anything that must be read in `faint`.
- **Don't** add a second icon set or emoji and glyph stand-ins for icons.
