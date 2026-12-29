---
version: "DESIGN.md Pro — Scientific Research Edition"
name: "Lab Notebook Editorial Research System"
inspiredBy: "voltagent/awesome-design-md (Anthropic + Perplexity + Claude + v0 specifications)"
analyzedBy: "getdesign.md / VoltAgent Awesome DESIGN.md standard"
license: "MIT / getdesign.md attribution preserved"
# Synthesized from voltagent/awesome-design-md for an Agent-First Electronic Lab Notebook (ELN).
description: "An archival research-journal design language built for daily wet-bench and spectroscopy workflows — warm ivory paper (#faf9f5) and crisp elevated sheets (#ffffff) in daylight paired with a zero-glare warm obsidian dark-room mode (#141413) for laser/optics labs. UI chrome recedes into tactile oat pills (#f5f4ed / #e8e6dc), 1px warm hairlines (#dedcd1), and decisive charcoal ink commits (#141413), reserving chromatic color strictly for scientific signal: warm copper (#c6613f) for physical curve fits & AI synthesis, deep spectroscopy teal (#0d6e6e) for cross-project Obsidian [[wiki-links]], and emerald (#1f7a4c) for cryptographic SHA-256 verification."

colors:
  # Light Mode — Archival Ivory & Oat Research Journal (Anthropic / Claude foundation)
  canvas: "#faf9f5"
  sheet: "#ffffff"
  surface-oat: "#f5f4ed"
  surface-oat-strong: "#e8e6dc"
  surface-elevated: "#fcfbf8"
  hairline: "#dedcd1"
  hairline-soft: "#eae8df"
  hairline-strong: "#c2c0b6"
  ink: "#141413"
  ink-charcoal: "#30302e"
  ink-muted: "#5e5d59"
  ink-subtle: "#87867f"
  primary: "#141413"
  primary-hover: "#2a2a28"
  on-primary: "#faf9f5"

  # Scientific Signal & Semantic Accents (Claude Copper + Perplexity Teal, zero purple)
  accent-copper: "#c6613f"
  accent-copper-soft: "#fbf1ec"
  accent-copper-border: "#ebcfc2"
  accent-teal: "#0d6e6e"
  accent-teal-soft: "#eaf4f4"
  accent-teal-border: "#bddada"
  success: "#1f7a4c"
  success-soft: "#edf7f1"
  success-border: "#bce0cb"
  warning: "#a85d08"
  warning-soft: "#fdf5ea"
  warning-border: "#ebd0a7"
  danger: "#b43c3c"

  # Dark Mode — Zero-Glare Optics / Laser Dark-Room Palette (Zero blue/purple cast)
  dark-canvas: "#141413"
  dark-sheet: "#1b1a18"
  dark-oat: "#242320"
  dark-oat-strong: "#302f2b"
  dark-hairline: "#33322e"
  dark-hairline-soft: "#272623"
  dark-ink: "#faf9f5"
  dark-ink-muted: "#a3a199"
  dark-primary: "#faf9f5"
  dark-on-primary: "#141413"
  dark-copper: "#e08464"
  dark-teal: "#4bc0c0"

typography:
  font-serif: '"Newsreader", "Iowan Old Style", "Palatino Linotype", Georgia, serif'
  font-sans: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  font-mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace'

  note-title:
    fontFamily: "{typography.font-serif}"
    fontSize: 25px
    fontWeight: 500
    lineHeight: 1.24
    letterSpacing: -0.018em
  section-heading:
    fontFamily: "{typography.font-serif}"
    fontSize: 19px
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: -0.012em
  modal-title:
    fontFamily: "{typography.font-serif}"
    fontSize: 18px
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: -0.01em
  body-prose:
    fontFamily: "{typography.font-sans}"
    fontSize: 14.5px
    fontWeight: 400
    lineHeight: 1.66
    letterSpacing: -0.004em
  ui-control:
    fontFamily: "{typography.font-sans}"
    fontSize: 12.5px
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: -0.003em
  caption:
    fontFamily: "{typography.font-sans}"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: 0
  eyebrow-mono:
    fontFamily: "{typography.font-mono}"
    fontSize: 10.5px
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: 0.06em
    textTransform: uppercase
  data-mono:
    fontFamily: "{typography.font-mono}"
    fontSize: 11.8px
    fontWeight: 400
    lineHeight: 1.5
    fontVariantNumeric: tabular-nums

rounded:
  xs: 4px
  sm: 7px
  md: 9px
  lg: 12px
  xl: 16px
  composer: 20px
  full: 9999px

spacing:
  xxs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
---

# Lab Notebook — `DESIGN.md` Specification

> Selected & synthesized from [`voltagent/awesome-design-md`](https://github.com/voltagent/awesome-design-md) after benchmarking 130+ design systems against six scientific ELN criteria: 6-hour reading comfort, dark-room laser/optics safety, 3-voice scientific typography, workspace rail + sheet ergonomics, chromatic restraint around plotted data, and mobile wet-bench usability.
>
> **Primary DNA:** **Anthropic** (archival ivory `#faf9f5`, tactile oat pills `#f5f4ed`, `1px` warm hairlines `#dedcd1`, editorial serif + mono eyebrows) × **Perplexity** (quiet left rail, elevated reading sheet, floating `20px` prompt composer capsule, deep spectroscopy teal `#0d6e6e`) × **Claude** (warm copper `#c6613f` regression & synthesis accent + warm obsidian `#141413` dark-room surface) × **v0** (`tabular-nums` monospace equations & tight micro-controls).

---

## 1. Visual Theme & Atmosphere

Lab Notebook reads like a **bound physical research journal paired with a precision scientific instrument** — never like a noisy SaaS analytics dashboard or a neon "AI" landing page.

- **Daylight Bench Mode:** Warm archival ivory (`#faf9f5`) frames a crisp elevated paper sheet (`#ffffff`). Controls sit quietly in oat tones (`#f5f4ed` and `#e8e6dc`), while committed primary actions use solid charcoal ink (`#141413`).
- **Optics / Laser Dark-Room Mode:** Warm obsidian (`#141413` canvas, `#1b1a18` paper sheet, `#242320` oat controls, `#faf9f5` bone ink) eliminates harsh blue and violet wavelengths so opening the notebook beside a transient-absorption or photoluminescence setup preserves dark adaptation.
- **Chrome Recedes so Data Speaks:** Interface chrome is 95% warm achromatic paper and ink. Color appears **only** when carrying scientific or semantic meaning (fitted physical curves, cross-project `[[wiki-links]]`, verified SHA-256 checksums, or failed-experiment pivots).

---

## 2. Color Palette & Roles

| Token | Light Hex | Dark Hex | Functional Role |
|---|---|---|---|
| `canvas` | `#faf9f5` | `#141413` | Outer desk background & quiet left navigation rail |
| `sheet` | `#ffffff` | `#1b1a18` | Primary lab note paper, plot stage & modal surface |
| `surface-oat` | `#f5f4ed` | `#242320` | Secondary pills, inactive tabs, figure plate frame & sidebar hover |
| `surface-oat-strong` | `#e8e6dc` | `#302f2b` | Active folder pills, pressed oat buttons & segmented tracks |
| `hairline` | `#dedcd1` | `#33322e` | `1px` structural dividers, card edges & input borders |
| `hairline-soft` | `#eae8df` | `#272623` | Subtle internal row rules & dashed connection bars |
| `ink` | `#141413` | `#faf9f5` | Titles, note prose, primary data scatter points |
| `ink-muted` | `#5e5d59` | `#a3a199` | Timestamps, secondary metadata, axis titles |
| `primary` | `#141413` | `#faf9f5` | Primary commit buttons (`+ New Note`, `Ask`, `Confirm Booking`) |
| `accent-copper` | `#c6613f` | `#e08464` | Physical curve-fit regression line & Co-Researcher AI active badge |
| `accent-teal` | `#0d6e6e` | `#4bc0c0` | Cross-project Obsidian `[[wiki-links]]`, `#Concept` graph bridges & links |
| `success` | `#1f7a4c` | `#52c484` | `Saved ✓`, `🔒 Raw SHA-256` checksum badge & `Online` instruments |
| `warning` | `#a85d08` | `#eab308` | `⚠ Failed (Pivot)` experiment flags & Calendar slot conflict alerts |

---

## 3. Typography Rules

Three distinct typographic voices prevent prose, UI controls, and numerical data from blurring together:

1. **Editorial Serif (`Newsreader` / `Georgia`):**
   - Used for **Experiment Note Titles** (`25px`, weight `500`, `-0.018em` tracking), **Section Headings** (`19px`), **PI Milestone Headlines** (`17px`), and **Modal Titles** (`18px`).
   - Gives every bench note the calm permanence of a printed journal article.
2. **Humanist Interface Sans (`Inter` / `-apple-system`):**
   - Used for **Note Prose** (`14.5px`, `1.66` line-height), **Navigation & Buttons** (`12.5px`, weight `500`), and **Sidebar Titles** (`13px`).
3. **Tabular Technical Monospace (`JetBrains Mono`, `font-variant-numeric: tabular-nums`):**
   - Used for **Uppercase Section Eyebrows** (`10.5px`, `0.06em` letter-spacing — e.g., `EXPERIMENT LOG`, `FIGURE 1 · CURVE FIT`, `PROJECT BRAIN`), **Timestamps & Slot Times** (`14:45`), **SHA-256 Checksums**, **$R^2$ / $\tau$ / FWHM Equations**, and **File Tags**.

---

## 4. Component Stylings

- **Top Editorial Header (`52px`):** Translucent ivory/obsidian bar (`backdrop-filter: blur(10px)`) with a `1px` bottom hairline (`hairline`). Brand mark (`26px` rounded-`7px` ink square with serif `L`), serif wordmark `Lab Notebook`, oat workspace switch (`Sample Lab | Start Empty`), monospace `Saved ✓` status pill, centered capsule view tabs (`Notes | Graph | Calendar`), and quiet right-hand utilities.
- **Buttons & Pills:**
  - *Primary Commit (`.btn-primary`):* Solid charcoal ink (`#141413`, bone `#faf9f5` on dark), `9px` radius (`9999px` inside the prompt composer), `12.5px` weight `500`, subtle `-0.5px` press feedback.
  - *Tactile Oat Secondary (`.btn`, `.chip`):* `#f5f4ed` fill (or `#ffffff` on oat surfaces) with `1px solid #dedcd1`, warming to `#e8e6dc` on hover. Active `.chip[aria-pressed="true"]` flips cleanly to charcoal ink (`primary`) or soft teal/copper tint depending on context.
- **Scientific Figure Plate (`.figure-box`):** Framed in `surface-oat` (`12px` radius, `1px solid hairline`) with a journal-style monospace eyebrow (`FIGURE · 6-MODEL PHYSICAL REGRESSION`), emerald `SHA-256` pill, crisp white/dark-sheet SVG canvas with copper fitted curve (`#c6613f`) over charcoal data markers, and a collapsible `JetBrains Mono` equation verification tray.
- **Floating Co-Researcher Composer Capsule (`.dock` / `.composer-shell`):** Inspired by Perplexity & Claude — a `20px`-radius floating surface (`sheet` background, `1px solid hairline`, subtle warm ambient shadow) resting inside the bottom of the paper sheet, housing quick-action oat chips, the `+` attachment trigger, plain-language prompt input, and the charcoal `Ask` pill.

---

## 5. Layout Principles

- **Max Container Width:** `1140px` centered workspace with `20px` outer padding (`12px` on mobile) so lines of scientific prose remain within an optimal `65–78ch` reading measure.
- **Two-Pane Researcher Architecture:** `268px` quiet left project/notes rail (`canvas` / `surface-oat` tone) separated by a single `1px` vertical hairline from the elevated `#ffffff` (`#1b1a18` dark) paper writing sheet (`28px–34px` horizontal reading padding on desktop).
- **Hairlines Over Nested Boxes:** Separate sibling sections with `1px solid var(--line)` rules rather than wrapping cards inside cards inside cards.

---

## 6. Depth & Elevation

- **Level 0 (Desk Canvas):** `--bg` (`#faf9f5` / `#141413`), flat.
- **Level 1 (Primary Sheet):** `--card` (`#ffffff` / `#1b1a18`), `1px solid var(--border)` + whisper-light warm shadow (`0 1px 2px rgba(20, 20, 19, 0.04)`).
- **Level 2 (Floating Composer Capsule):** `0 6px 20px rgba(20, 20, 19, 0.06)` on light / `0 8px 24px rgba(0, 0, 0, 0.35)` on dark.
- **Level 3 (Popovers & Modals):** `0 20px 44px rgba(20, 20, 19, 0.16)` with a warm `rgba(20, 20, 19, 0.42)` backdrop scrim.

---

## 7. Do's and Don'ts

- **DO** keep primary UI chrome in warm ivory, oat, and charcoal so experimental plots, copper curve fits, and teal cross-brain links stand out effortlessly.
- **DO** set experiment titles and milestone headlines in `Newsreader` serif and all numbers, times, equations, and SHA-256 digests in `JetBrains Mono` (`tabular-nums`).
- **DON'T** use purple, violet, or neon indigo anywhere in light or dark mode (preserves dark-room optics comfort and avoids generic AI clichés).
- **DON'T** use decorative grid-line backgrounds, glowing colored borders, CSS gradient headline text, or 3+ levels of nested bordered cards.
- **DON'T** auto-assume unasked scientific setups or auto-book hardcoded calendar slots without user selection.

---

## 8. Responsive Behavior

- **Desktop (`≥ 820px`):** Two-column `268px 1fr` Notes layout; 5-column Week Calendar grid; 3-column visual PI Team Map with live SVG Bézier wires.
- **Tablet & Mobile Bench (`< 820px`):** Collapses cleanly to single-column stacked rail + paper sheet (`16px` padding), horizontally scrollable 5-day calendar and folder pill strip, and thumb-friendly `38px–42px` touch targets on `/qr/[instrumentId]` mobile bench capture.

---

## 9. Agent Prompt Guide

When extending or adding screens to **Lab Notebook**, always read [`DESIGN.md`](DESIGN.md) first:
- Use semantic CSS custom properties from `src/app/globals.css` (`--bg`, `--card`, `--soft`, `--soft-strong`, `--border`, `--line`, `--fg`, `--muted`, `--primary`, `--accent-copper`, `--accent-teal`, `--success`, `--warning`, `--font-serif`, `--font-sans`, `--font-mono`).
- Pair uppercase `.eyebrow-mono` labels above `.serif-title` headings.
- Keep every view calm, distraction-free, and 100% functional offline and with user-owned BYOK Gemini keys.
