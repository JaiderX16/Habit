# Memoria Spot UI — Palette reference (pearl frost + smoke glass)

The canonical tokens of both modes, in every form you might need. SKILL.md holds the short paired table; this file adds CSS variable names (as defined in `assets/memoria-ui.css`), raw values, contrast on each surface, renderer floats, and how the palette was tuned. Source of truth: the reference app (MemorIA Splat Viewer, `src/index.css`).

Both glasses are translucent, so contrast depends on the backdrop. Numbers below are WCAG 2.x, measured on the hardest realistic backdrop for each mode:
- **Light — pearl frost:** `rgba(198,198,204,.50)` over its own field `#c8c8cd` → about `#c7c7cc`.
- **Dark — smoke glass:** `rgba(30,30,32,.66)` over a bright backdrop `#f4f4f6` → about `#676769`. Over a black scene the same glass is `#141415` and every text token clears 12:1.

## Contents

1. Surfaces
2. Text and glyphs
3. Signal accents
4. Rendering (WebGPU / WebGL / canvas)
5. How the palette was tuned

---

## 1. Surfaces

| Token | CSS variable | Light (pearl frost) | Dark (smoke glass) | Use |
| --- | --- | --- | --- | --- |
| field | `--ui-field` | `#c8c8cd` | `#0a0a0c` | Page background; also `meta theme-color`. Over a 3D scene: the scene's clear color (`#c8c8cd` / black). |
| glass | `--glass-bg` | `rgba(198,198,204,0.50)` | `rgba(30,30,32,0.66)` | Cards, panels, docks, navbars, toasts. |
| glass-strong | `--glass-bg-strong` | `rgba(198,198,204,0.72)` | `rgba(30,30,32,0.78)` | Modals, sheets, dropdown menus. |
| inset | — | `rgba(0,0,0,0.04)` | `rgba(0,0,0,0.20)` | Fields, chips, inset groups, tracks. |
| hover | `--ui-hover` | `rgba(0,0,0,0.06)` | `rgba(0,0,0,0.14)` | Hover on ghost/inset controls (darkens in both). |
| pressed | `--ui-pressed` | `rgba(0,0,0,0.08)` | `rgba(255,255,255,0.10)` | `aria-pressed` toggles in docks, bars, segmented tracks (lightens in dark). |
| current row | — | `rgba(0,0,0,0.05)` + hairline `rgba(0,0,0,0.06)` | `rgba(0,0,0,0.20)` + hairline `rgba(255,255,255,0.14)` | `aria-current` item in a list: an outlined well, calmer than a pressed toggle. |
| glass border | `--glass-border` | `rgba(0,0,0,0.07)` | `rgba(255,255,255,0.14)` | 1px border of every glass surface. |
| hairline | — | `rgba(0,0,0,0.06)` | `rgba(255,255,255,0.14)` | Row, badge, and chip borders; in-panel separators. |
| field-outline | — | `rgba(0,0,0,0.10)` | `rgba(255,255,255,0.18)` | Inputs, dashed drop zones; hover `0.16` / `0.28`. |
| divider | `--ui-divider` | `rgba(0,0,0,0.08)` | `rgba(255,255,255,0.14)` | 1px separators. |
| highlight | `--glass-highlight` | `rgba(255,255,255,0.40)` | `rgba(255,255,255,0.18)` | 1px inset top edge (raised-sheet read). |
| depth | `--glass-depth` | `0 10px 40px -12px rgba(0,0,0,0.18)` | `0 10px 40px -12px rgba(0,0,0,0.35)` | Soft drop shadow. |
| blur | `--glass-blur` | `40px` + `saturate(140%)` | `32px` + `saturate(140%)` | Light blurs harder because it is more transparent. |
| orb | — | `bg-white/30 blur-3xl` | `bg-white/5 blur-3xl` | Soft field orbs behind glass you own. |

Combined glass shadows (Tailwind):
- Light: `shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_10px_40px_-12px_rgba(0,0,0,0.18)]`
- Dark: `shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_10px_40px_-12px_rgba(0,0,0,0.35)]`

## 2. Text and glyphs

Contrast per surface (glass / inset / hover / pressed):

| Tier | Light | L contrast | Dark | D contrast |
| --- | --- | --- | --- | --- |
| primary (`--ui-ink`) | `text-neutral-900` `#171717` | 10.6 / 9.8 / 9.4 / 9.0 | `text-white` | 5.7 / 7.8 / 6.7 / 4.5 |
| secondary (`--ui-ink-2`) | `text-neutral-800` `#262626` | 9.0 / 8.3 / 7.9 / 7.6 | `text-white/85` | 4.6 / 6.2 / 5.4 / — |
| tertiary, floor (`--ui-ink-3`) | `text-[#46464b]` | 5.6 / 5.1 / 4.9 / 4.7 | `text-white/85` | same as secondary |
| placeholder | `text-[#46464b]` | as tertiary | `text-white/70` on an inset field | 4.6 |
| decor (never words) | `bg-neutral-400` | — | `bg-white/40` | — |
| on-primary | `text-white` on `bg-neutral-900` | 17.9 | `text-black/85` on `bg-white` | 15.1 |

Dark mode has only two text tiers. On smoke over a bright scene, `white/85` is already at the floor; there is no room for a third opacity step, so hierarchy comes from size and weight. Keep secondary text off the pressed state in dark (put it on glass or an inset).

## 3. Signal accents

Text needs ≥ 4.5:1; dots, rings, and lines need ≥ 3:1. Light numbers on glass / pressed; dark numbers on glass over a bright backdrop.

| Signal | Light text / icon | Light dot / line / ring | Dark text / icon | Dark dot / line / ring |
| --- | --- | --- | --- | --- |
| focus | — | `ring-sky-700` `#0369a1` (3.5) | — | `ring-sky-200` `#bae6fd` (4.0) |
| info / brand | `text-sky-900` `#0c4a6e` (5.6 / 4.7) | `bg-sky-700` | `text-sky-100` `#e0f2fe` (4.7) | `bg-sky-300` `#7dd3fc` |
| signature line (2px) | — | `from-sky-600 via-indigo-500 to-fuchsia-600` | — | `from-sky-400 via-indigo-400 to-fuchsia-400` |
| brand dot | — | `from-sky-500 to-fuchsia-500` | — | `from-sky-300 to-fuchsia-300` |
| progress glow | — | `0 0 8px rgba(2,132,199,0.35)` | — | `0 0 10px rgba(56,189,248,0.6)` |
| tool / inspect | `text-cyan-900` `#164e63` (5.4) | `border-cyan-700` `#0e7490` (3.2) | `text-cyan-200` `#a5f3fc` | `border-cyan-300/60` |
| success | `text-emerald-900` `#064e3b` (5.8 / 4.9) | `bg-emerald-700` `#047857` (3.3) | `text-emerald-100` `#d1fae5` (4.7) | `bg-emerald-300` `#6ee7b7` (3.5) |
| ideal | `text-emerald-900` | `bg-emerald-700` + halo `0 0 0 3px rgba(16,185,129,0.18)` | `text-emerald-100` | `bg-emerald-300` + glow `0 0 10px rgba(110,231,183,0.55)` |
| warning | `text-amber-900` `#78350f` (5.4 / 4.5) | `bg-amber-800` `#92400e` (4.2) | `text-amber-200` `#fde68a` | `bg-amber-300` `#fcd34d` (3.7) |
| danger | `text-red-900` `#7f1d1d` (6.0 / 5.0) | `bg-red-700` `#b91c1c` (3.8) | `text-red-100` `#fee2e2` | `bg-red-200` `#fecaca` (3.7) |
| destructive hover | `bg-red-500/[0.10] text-red-900` | — | `bg-red-500/[0.22] text-red-100` | — |
| unknown | `text-[#46464b]` | `bg-neutral-400` | `text-white/85` | `bg-white/40` |
| 3D highlight | — | `#facc15` inside rendered scenes only | — | same |

Shade rule of thumb: **light text 900, light dots 700–800; dark text 100–200, dark dots 200–300.** Rejected while tuning: light `cyan-600` lines (2.2:1 on pearl), light `neutral-400` dots (1.5:1), dark `sky-300` / `red-300` text (3.4 / 3.0 on smoke).

## 4. Rendering (WebGPU / WebGL / canvas)

When a renderer draws UI-adjacent pixels, use the same tokens as 0–1 floats so canvas and DOM match. Premultiply if the pipeline blends premultiplied.

| Token | Light | Dark |
| --- | --- | --- |
| scene clear (default) | `[0.784, 0.784, 0.804, 1]` (`#c8c8cd`) | `[0, 0, 0, 1]` |
| overlay background (picture-in-picture) | `[0.745, 0.745, 0.765, 1]` (`#bebec3`) | `[0.4, 0.4, 0.41, 1]` (`#666669`) |
| tool cyan line | `[0.055, 0.455, 0.565, 1]` (`#0e7490`) | `[0.4, 0.91, 0.976, 1]` (`#67e8f9`) |
| gizmo yellow | `[0.98, 0.80, 0.08, 1]` | same |
| grid line / center line on a light ground | `[0, 0, 0, 0.10]` / `[0, 0, 0, 0.28]` | — |
| grid line / center line on a dark ground | — | `[0.16, 0.16, 0.18, 0.55]` / `[0.53, 0.53, 0.56, 0.7]` |

Pick grid colors from the luminance of what is behind them (the scene clear or overlay background), not from the UI theme.

## 5. How the palette was tuned

Both modes were tuned by eye on a live 3D splat viewer, then checked numerically:
- **Smoke glass** started from a reference chat modal (translucent graphite, white text). The reference's own panel was too light for white text (≈ 4:1, bubble ≈ 2.7:1), so the tint was deepened just until white reached 5.7:1 over a light backdrop.
- **Pearl frost** started from white glass and was stepped down four times toward gray (`#f4f4f6` → `#e9e9ec` → `#dedee2` → `#c8c8cd` field) and then made more transparent (72% → 50%). Each step re-checked the text floor and pushed text and dots one shade deeper; 50% opacity is the lowest at which primary text stays ≥ 4.6:1 over dark scene areas.
- **Same restraint in both.** Accents stay signals in both modes; nothing that is neutral in one mode becomes colored in the other.
