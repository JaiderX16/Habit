---
name: memoria-spot-ui
description: >
  Memoria Spot UI, the user's standard visual system for every interface:
  floating frosted-glass HUD pieces (sidebar, icon dock, panels, option bars,
  toasts) over full-bleed content, concentric corner radii (outer = inner +
  padding), pill controls, a pearl-gray "frost" light mode and a graphite
  "smoke" dark mode, and contrast-checked signal accents. Ships a drop-in CSS
  layer and theme hook. Use it whenever you build, restyle, or theme anything
  visual — app, page, screen, component, card, form, modal, navbar, toolbar,
  dock, panel, HUD, overlay, viewer, map or video UI, dashboard, button, input
  — even if the user only says "make it look good", "UI", "design",
  "interfaz", "diseña", "componente", "botón", "formulario", "tarjeta",
  "panel", "modo claro", "modo oscuro", "tema", "glass" or "Apple". Skip it
  only when the user explicitly asks for another style, or for non-visual work.
---

# Memoria Spot UI

This is the user's house style, extracted from a shipped reference app (the MemorIA Splat Viewer, a 3D viewer whose UI floats over a full-screen canvas). The user called that result exactly what they want, so treat its numbers as the standard: when in doubt, do what the reference does, and use the arithmetic below to extend it to pieces it doesn't have.

The system is small and strict on purpose. Every floating surface is the same glass, every radius comes from the same subtraction, every control is a pill, and color only ever means something. That consistency is what makes screens built months apart look like one product.

Read on demand:
- [references/recipes.md](references/recipes.md) — copy-ready code for every composite in the reference: app shell/HUD layout, icon dock, sidebar, metric panel, info panel, option bar, contextual control dock, toast + progress line, mobile bottom sheet, inspector frame, plus derived recipes (form card, modal, drop zone, segmented control). Read it before building any of these.
- [references/palette.md](references/palette.md) — every token for both modes with measured contrast per surface, renderer (WebGPU/canvas) floats, and how the palette was tuned. Read it when you need a token not listed here or the reasoning behind one.
- [assets/memoria-ui.css](assets/memoria-ui.css) — the reference app's CSS layer: tokens for both modes plus the component classes `.glass .glass-strong .dock .pill-btn .pill .panel .panel-inner .panel-chip .dock-divider .nav-ripple`.
- [assets/theme-prepaint.html](assets/theme-prepaint.html) and [assets/use-theme.ts](assets/use-theme.ts) — flash-free theme bootstrap and the React toggle hook.

## Start a project

1. Append `assets/memoria-ui.css` to the main stylesheet, after the `@tailwind` directives (Tailwind v3 rejects `@layer` in a separately imported file). Prefer these classes over re-typing their values: one source of truth is what keeps the two modes and every component in sync.
2. Tailwind v3: `darkMode: ["class"]`. Tailwind v4: `@custom-variant dark (&:where(.dark, .dark *));`. If the host already toggles `.dark` on `<html>`, reuse it — never add a second toggle.
3. Paste `assets/theme-prepaint.html` into `<head>` and use `assets/use-theme.ts` for the toggle (storage key `memoria-theme`; follows the OS until the user chooses).
4. Font: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`; `font-mono` for numbers and raw values.

Without React or Tailwind, the CSS layer alone is enough: its variables (`--glass-bg`, `--ui-ink`, …) and classes carry the whole look.

## Geometry

### The concentric rule

A nested rounded surface keeps its curve parallel to its parent: **outer radius = inner radius + the padding between them.** Pills are fully round (radius = half the height). Write the arithmetic next to every rounded container — `{/* pad 8 + 44px circle r22 = 30 */}` — so anyone can check it at a glance.

One driver per shell: the driver is the direct child with the largest radius at that inset. Borders, sibling gaps, and horizontal padding inside a pill don't change the math. Floating pieces keep every corner rounded — even the mobile sheet at full width stays an island (r48) rather than a drawer bolted to the edge.

### The reference scale

These are the reference app's real pieces. Reuse them as-is; for anything new, pick a child and a padding from this table and add.

| Piece | Padding | Driver inside | Radius | How |
| --- | --- | --- | --- | --- |
| Icon dock | 6 | 44px `.pill-btn` (r22) | **28** | `.glass .dock` |
| Option bar (text pills) | 6 | 32px `.pill` (r16) | **22** | `glass rounded-[22px] p-1.5` |
| Panel | 12 | inset group (r16) | **28** | `.glass .panel` |
| Inset group | 8 (or 12 if text-only) | chip (r8) | **16** | `.panel-inner p-2` |
| Chip | 6–8 inline | text | **8** | `.panel-chip` |
| Sidebar | 12 | header card (r30) | **42** | `glass p-3 rounded-[42px]` |
| Sidebar header card | 8 | 44px circle (r22) | **30** | `rounded-[30px] p-2` |
| List row | 8 | 40px circle (r20) | **28** | `rounded-[28px] p-2` |
| Pills: buttons, fields, toasts, badges | — | — | full | `rounded-full` |
| GPU-drawn frame (picture-in-picture) | — | — | **4** | matches a square scissor rect |

The panel chain is the signature: **28 → 16 → 8**, each step minus its padding. If a panel holds 48px pills directly instead of an inset group, it becomes 24 + 12 = 36 — compute, don't reuse 28 by habit.

### Sizes

| Element | Size |
| --- | --- |
| Icon button (`.pill-btn`) | 44 × 44, 16px icon |
| Text pill (`.pill`) | 32 high, `px-3`, 11px label, 14px icon |
| Primary / extended button, search field, toast | 48 high (`h-12`) |
| Mobile search pill | 56 high (`h-14`), 16px text to avoid iOS zoom |
| List avatar / number circle | 40 (`size-10`); brand avatar 44 (`size-11`) |
| Metric icon circle | 28 (`size-7`) |
| Panel close button | 32 circle (`size-8`) |
| Slider | 6px track, 20px thumb |
| Status dot / tiny dot | 8px / 6px |
| Progress line / toast track | 2px / 4px |

Touch targets stay ≥ 44px; 32px pills live only in dense desktop bars and panel headers.

### Spacing

Gaps are small and consistent: `gap-1` (4) between sibling pills in a dock or bar, `gap-2` (8) between stacked blocks, `gap-3` (12) between an avatar/icon and its text, `space-y-2.5` between metric rows. Floating pieces keep **16px from the viewport edge on mobile and 24px from `md` up**, and 16px from each other.

## Layout: the floating HUD

The reference distributes everything around full-bleed content (canvas, map, video, or a page field). Reuse this map; it is what the user means by "la distribución":

| Zone | Piece | Placement |
| --- | --- | --- |
| Behind everything | Content / field | `absolute inset-0` |
| Left (desktop) | Sidebar, 320px wide | `top-4 left-4 bottom-4` |
| Left (mobile < 768px) | Floating island: 56px search capsule that morphs into a sheet (r48) | replaces the sidebar |
| Right edge | Vertical icon dock | `top-4 right-4 md:top-6 md:right-6`, `flex-col` |
| Top right, beside the dock | One panel at a time (stats / info) | `right-[5.5rem] md:right-[6.5rem]`, 280–360px wide |
| Bottom left | Contextual control dock (e.g. a slider) | beside the sidebar: `left-[352px] bottom-4` |
| Bottom center | Option bar (expanded settings) | `bottom-4 left-1/2 -translate-x-1/2`; hides the bottom-left dock while open |
| Above the bottom controls | Status toast | `bottom-44 md:bottom-24`, centered — never overlapping controls |
| Top edge | 2px progress line | full width |
| Bottom right | Inspector / picture-in-picture | 30% × 30%, min 120px, 12px margin |

Dock order, top to bottom: theme toggle and view actions, a `.dock-divider`, panel toggles (mutually exclusive — opening one closes the other), a divider, and the destructive action last. Every dock button has `aria-label`, a `title`, and `aria-pressed` when it toggles.

## Color

### Principle: monochrome surfaces, colored signals

Surfaces, fills, borders, and body text are neutral. Color appears only as a **signal** — icons, status dots, focus rings, the progress line, tool frames — so that colored always means something. An accent never fills a button or a panel. Status always pairs hue with words ("Dentro del rango", "Error de red").

### The two materials

- **Light — "pearl frost":** pale-gray glass at 50% over a pearl field `#c8c8cd`, dark ink, 40px blur. Deliberately not white: white glares over photos and scenes; pearl lets the content tint the glass.
- **Dark — "smoke glass":** graphite at 66%, white ink, 32px blur. Hover **darkens**, the pressed state **lightens** (like an iOS tab bar), text fields are near-black wells.

Both are translucent, so contrast depends on the backdrop; every value was measured on the hardest realistic one (see palette.md).

### Tokens (write the light and `dark:` value on the same element)

| Role | Light | Dark (`dark:`) | CSS var |
| --- | --- | --- | --- |
| Page field / full-bleed scene background | `bg-[#c8c8cd]` | `bg-[#0a0a0c]` page, `bg-black` scene | `--ui-field` |
| Glass | `bg-[#c6c6cc]/50` | `bg-[#1e1e20]/[0.66]` | `--glass-bg` |
| Glass strong (modal, sheet, menu) | `bg-[#c6c6cc]/[0.72]` | `bg-[#1e1e20]/[0.78]` | `--glass-bg-strong` |
| Glass border | `border-black/[0.07]` | `border-white/[0.14]` | `--glass-border` |
| Field / dashed outline | `border-black/[0.10]` (hover `0.16`) | `border-white/[0.18]` (hover `0.28`) | — |
| Glass depth | `shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_10px_40px_-12px_rgba(0,0,0,0.18)]` | `shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_10px_40px_-12px_rgba(0,0,0,0.35)]` | `--glass-highlight`, `--glass-depth` |
| Inset (groups, chips, fields, idle circles) | `bg-black/[0.04]` | `bg-black/[0.20]` | — |
| Hover | `hover:bg-black/[0.06]` | `hover:bg-black/[0.14]` (darkens) | `--ui-hover` |
| Pressed toggle (`aria-pressed`) | `bg-black/[0.08]` | `bg-white/[0.10]` (lightens) | `--ui-pressed` |
| Current row (`aria-current`) | `bg-black/[0.05] border border-black/[0.06]` | `bg-black/[0.20] border border-white/[0.14]` | — |
| Divider | `bg-black/[0.08]` | `bg-white/[0.14]` | `--ui-divider` |
| Text primary | `text-neutral-900` | `text-white` | `--ui-ink` |
| Text secondary, idle icons | `text-neutral-800` | `text-white/85` | `--ui-ink-2` |
| Text tertiary: captions, labels, placeholders | `text-[#46464b]` | `text-white/85` (placeholders in a well: `white/70`) | `--ui-ink-3` |
| Decorative only (idle dot) | `bg-neutral-400` | `bg-white/40` | — |
| Primary fill | `bg-neutral-900 text-white hover:bg-neutral-800` | `bg-white text-black/85 hover:bg-white/90` | — |

Two selection styles, on purpose: a **pressed toggle** (dock, option bar) lightens in dark mode so it pops; the **current row** of a list is an outlined well, because a list needs to show "where you are" without shouting.

**Text floor.** `#46464b` is the lightest gray any word may use in light mode (neutral-500/600 fall below 4.5:1 on a pressed row). Smoke glass leaves room for only two text tiers — `white` and `white/85` — so dark hierarchy comes from size, weight, and case, never from lower opacity.

### Signal accents

Light needs deep shades, dark needs pale ones. Rule of thumb: **light text 900, dots 700–800; dark text 100–200, dots 200–300.**

| Signal | Use | Light | Dark (`dark:`) |
| --- | --- | --- | --- |
| Focus | Ring on every control | `ring-sky-700` | `ring-sky-200` |
| Info / title icon | Panel title icon, download glyph | `text-sky-900` | `text-sky-100` |
| OK / info dot | Neutral-good status | `bg-sky-700` | `bg-sky-300` |
| Success | Dot + label | `bg-emerald-700` / `text-emerald-900` | `bg-emerald-300` / `text-emerald-100` |
| Ideal | Dot with halo / glow | `bg-emerald-700 shadow-[0_0_0_3px_rgba(16,185,129,0.18)]` | `bg-emerald-300 shadow-[0_0_10px_rgba(110,231,183,0.55)]` |
| Warning | Dot + label, busy spinner | `bg-amber-800` / `text-amber-900` | `bg-amber-300` / `text-amber-200` |
| Danger | Dot + label, destructive hover | `bg-red-700` / `text-red-900`, hover `bg-red-500/[0.10]` | `bg-red-200` / `text-red-100`, hover `bg-red-500/[0.22]` |
| Tool / inspect | 1px frame + its label | `border-cyan-700` / `text-cyan-900` | `border-cyan-300/60` / `text-cyan-200` |
| Signature | 2px progress line | `from-sky-600 via-indigo-500 to-fuchsia-600` + `shadow-[0_0_8px_rgba(2,132,199,0.35)]` | `from-sky-400 via-indigo-400 to-fuchsia-400` + `shadow-[0_0_10px_rgba(56,189,248,0.6)]` |
| Brand dot | 10px logo mark in a 44px circle | `from-sky-500 to-fuchsia-500` | same |

Accents stay signals: icons ≤ 20px, dots 6–8px, 1–2px lines and rings, short labels. One signal per element. The gradient appears at most twice per view (progress line, brand dot) and never as a background or button.

**Full-bleed content follows the theme.** The scene/canvas/map background is `#c8c8cd` in light and black in dark, unless the user overrides it — then it stays as chosen. Anything a renderer draws next to the UI (grid lines, overlays, gizmos) picks colors from the luminance of what's behind it; renderer floats are in palette.md.

## Typography

A compact HUD scale. Small sizes are always paired with weight, case, or tracking so they stay legible.

| Use | Classes |
| --- | --- |
| Section label ("Biblioteca de escenas") | `text-[10px] font-bold uppercase tracking-[0.15em]` + tertiary |
| Meta / badge / tag ("Splat", "WebGPU") | `text-[10px] font-semibold uppercase tracking-wider` |
| Metric label ("FPS", "VRAM EST.") | `text-[11px] font-semibold uppercase tracking-[0.12em]` + tertiary |
| Pill label, panel subtitle, status badge | `text-[11px]` (`font-medium` / `font-semibold`) |
| Caption, detail line, status text | `text-xs` |
| Primary button label | `text-xs font-semibold uppercase tracking-wider` |
| Panel title, list item name, body in panels | `text-sm` (`font-semibold` titles, `font-medium` names) |
| App title (sidebar header) | `text-sm font-semibold uppercase tracking-wider` |
| Values that change (FPS, time, %, counts) | `font-mono tabular-nums` |
| Inputs | `text-[15px]`; `text-[16px]` on mobile search |

## Icons and motion

- **Icons:** lucide, `currentColor`. 16px in 44px buttons and panel titles, 14px in 32px pills, metric circles, and +/− steppers, 20px for the sidebar reopen chevron, 18px in the mobile search pill.
- **Motion:** color/background `transition 150ms ease`; icon buttons press to `scale(0.94)`, wide buttons to `active:scale-[0.98]`; slider thumb `hover:scale-110`; no bounce. Respect `prefers-reduced-motion` (the CSS layer already does).
- **Focus:** `focus-visible` only — 2px ring/outline in the focus signal color with 2px offset.
- **Disabled:** `disabled:opacity-40 disabled:pointer-events-none`.

## Primitives

Prefer the CSS classes; the Tailwind strings are for one-off elements. Full components are in recipes.md.

- **Glass surface:** `glass` (+ `glass-strong` for modals/sheets/menus). Tailwind equivalent: `backdrop-blur-[40px] dark:backdrop-blur-[32px] backdrop-saturate-[1.4] bg-[#c6c6cc]/50 border border-black/[0.07] shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_10px_40px_-12px_rgba(0,0,0,0.18)] dark:bg-[#1e1e20]/[0.66] dark:border-white/[0.14] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_10px_40px_-12px_rgba(0,0,0,0.35)]`.
- **Icon button:** `pill-btn` (+ `aria-pressed`, or `pill-btn--danger`). Always `aria-label`.
- **Text pill:** `pill` (+ `aria-pressed`). Icon-only variant: `pill !w-8 !px-0`.
- **Primary extended button (one per view):** `w-full h-12 flex items-center justify-center gap-2 rounded-full bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-black/85 dark:hover:bg-white/90 active:scale-[0.98] transition-all duration-150` with a 16px icon and an uppercase `text-xs` label.
- **Secondary extended button:** `w-full h-12 rounded-full bg-black/[0.04] dark:bg-black/[0.20] border border-black/[0.06] dark:border-white/[0.14] text-[#46464b] dark:text-white/85 hover:text-neutral-900 dark:hover:text-white hover:bg-black/[0.06] dark:hover:bg-black/[0.14] hover:border-black/[0.10] dark:hover:border-white/[0.28]`.
- **Input (a well):** `h-12 w-full rounded-full px-5 text-[15px] bg-black/[0.04] dark:bg-black/[0.20] border border-black/[0.10] dark:border-white/[0.18] text-neutral-900 dark:text-white placeholder:text-[#46464b] dark:placeholder:text-white/70` + focus ring.
- **Badge:** `rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-black/[0.05] dark:bg-black/[0.20] text-neutral-800 dark:text-white/85`.
- **Status badge:** `rounded-full border border-black/[0.06] dark:border-white/[0.14] bg-black/[0.05] dark:bg-black/[0.20] px-3 py-1 text-[11px] font-semibold` + the signal's text pair.
- **Status dot:** `size-2 rounded-full` + the signal's dot pair, always next to words.
- **Divider:** `dock-divider` (horizontal) or `w-px h-5 bg-black/[0.08] dark:bg-white/[0.14]` between groups in a bar.
- **Slider:** track `h-1.5 rounded-full bg-black/[0.10] dark:bg-white/[0.20]`, range `bg-neutral-900 dark:bg-white`, thumb `size-5 rounded-full bg-white border border-black/[0.10] shadow-[0_1px_3px_rgba(0,0,0,0.2)] dark:border-white/[0.18] dark:shadow-[0_0_10px_rgba(255,255,255,0.25)] hover:scale-110`.
- **Click feedback over content:** `nav-ripple` (from the CSS layer).

## Before you finish

- [ ] Every floating surface is `glass` (or `glass-strong` for modals, sheets, menus).
- [ ] Every rounded container has a `pad + inner = outer` comment that matches its class; reused pieces keep the reference numbers (dock 28, bar 22, panel 28 → 16 → 8, sidebar 42 / 30 / 28).
- [ ] Buttons, fields, toasts, and badges are pills; icon buttons are 44px; dense 32px pills only in desktop bars.
- [ ] Light and `dark:` values sit on the same element; dark hover darkens (`black/[0.14]`), pressed lightens (`white/[0.10]`).
- [ ] No word below the floor (`#46464b` light, `white/85` dark; `white/70` only for placeholders in a well).
- [ ] Accents are signals in the mode-correct shade (light 900 text / 700–800 dots, dark 100–200 text / 200–300 dots), each status paired with words.
- [ ] HUD pieces sit in their zones with 16/24px edge margins and never overlap (toast above controls, one panel at a time).
- [ ] Theme: `.dark` on `<html>`, pre-paint script, `memoria-theme` key, full-bleed background following the theme.
