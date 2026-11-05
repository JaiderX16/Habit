# Memoria Spot UI — Recipes

Copy-ready composites. Recipes 1–10 are taken from the reference app (MemorIA Splat Viewer) and are the standard — keep their numbers. Recipes 11–14 are derived with the same arithmetic for pieces the reference doesn't have.

All recipes assume `assets/memoria-ui.css` is loaded (classes `glass`, `glass-strong`, `dock`, `pill-btn`, `pill`, `panel`, `panel-inner`, `panel-chip`, `dock-divider`, `nav-ripple`) and lucide icons. Shorthands used below:

```ts
// Text tiers (light + dark, always together)
const T1 = 'text-neutral-900 dark:text-white';        // primary
const T2 = 'text-neutral-800 dark:text-white/85';     // secondary, idle icons
const T3 = 'text-[#46464b] dark:text-white/85';       // tertiary = the floor
const INSET = 'bg-black/[0.04] dark:bg-black/[0.20]';
const HAIR = 'border-black/[0.06] dark:border-white/[0.14]';
const RING = 'outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent focus-visible:ring-sky-700 dark:focus-visible:ring-sky-200';
```

## Contents

1. App shell (floating HUD over full-bleed content)
2. Icon dock
3. Sidebar (header card, section label, list, footer)
4. Metric panel (stats / benchmark)
5. Info panel (key–value list)
6. Option bar (expanded settings)
7. Contextual control dock (slider)
8. Status toast and progress line
9. Mobile bottom sheet
10. Inspector frame and click ripple
11. Form card (derived)
12. Modal (derived)
13. Drop zone (derived)
14. Segmented control (derived)

---

## 1. App shell

Content fills the screen; every UI piece floats on glass in a fixed zone (see the zone table in SKILL.md). The background follows the theme.

```tsx
const { theme, toggleTheme } = useTheme();                 // assets/use-theme.ts
const [bgOverride, setBgOverride] = useState<'light' | 'dark' | null>(null);
const sceneLight = (bgOverride ?? theme) === 'light';
const sceneBackground = sceneLight ? '#c8c8cd' : '#000000'; // pass to the canvas / map

return (
  <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#c8c8cd] dark:bg-black">
    {loading && <ProgressLine percent={p} />}               {/* recipe 8, top edge */}
    {isMobile ? <BottomSheet /> : sidebarOpen && <Sidebar />} {/* recipes 3 / 9 */}
    <main className="absolute inset-0">
      <Content background={sceneBackground} />               {/* canvas, map, video */}
      <Toast />                                              {/* recipe 8 */}
      {panel === 'stats' && <MetricPanel />}                 {/* recipe 4, one panel at a time */}
      {panel === 'info' && <InfoPanel />}                    {/* recipe 5 */}
      {!optionsOpen && <ContextDock />}                      {/* recipe 7 */}
    </main>
    <IconDock />                                             {/* recipe 2, right edge */}
    {optionsOpen && <OptionBar />}                           {/* recipe 6, bottom center */}
  </div>
);
```

When the sidebar is closed, a reopen button takes its corner: `<div className="absolute top-6 left-6 z-[300] glass dock"><button className="pill-btn" aria-label="Mostrar panel"><ChevronRight className="w-5 h-5" /></button></div>`.

For a scrolling document page instead of full-bleed content: `body` gets `bg-[#c8c8cd] dark:bg-[#0a0a0c]`, and one or two soft orbs (`bg-white/30 dark:bg-white/5 blur-3xl`, ~500px, fixed, `pointer-events-none`) give the glass something to frost.

## 2. Icon dock

```tsx
{/* pad 6 + 44px button r22 = 28 (.dock) */}
<nav aria-label="Herramientas" className="absolute top-4 right-4 md:top-6 md:right-6 z-[500] glass dock flex-col items-center">
  <button className="pill-btn" onClick={toggleTheme}
    aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
    title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}>
    {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
  </button>
  <button className="pill-btn" aria-label="Enfocar" title="Enfocar (0)"><Crosshair className="w-4 h-4" /></button>
  <button className="pill-btn" aria-label="Modo puntos" aria-pressed={points}><EyeOff className="w-4 h-4" /></button>

  <div className="dock-divider my-1" />

  {/* Panel toggles are mutually exclusive: opening one closes the other. */}
  <button className="pill-btn" aria-label="Estadísticas" aria-pressed={panel === 'stats'}><Activity className="w-4 h-4" /></button>
  <button className="pill-btn" aria-label="Información" aria-pressed={panel === 'info'}><Info className="w-4 h-4" /></button>

  <div className="dock-divider my-1" />
  <button className="pill-btn pill-btn--danger" aria-label="Eliminar"><Trash2 className="w-4 h-4" /></button>
</nav>
```

A horizontal dock is the same with `flex-row` and `dock-divider dock-divider--vertical mx-1`.

## 3. Sidebar

```tsx
{/* pad 12 + header card r30 = 42 */}
<aside aria-label="Panel lateral"
  className="absolute top-4 left-4 bottom-4 w-[320px] z-[300] flex flex-col gap-2 p-3 rounded-[42px] glass overflow-hidden">

  {/* pad 8 + 44px circle r22 = 30 */}
  <div className={`flex items-center justify-between rounded-[30px] ${INSET} p-2`}>
    <div className="flex items-center gap-3">
      <div className="w-11 h-11 rounded-full bg-black/[0.06] dark:bg-black/[0.20] flex items-center justify-center">
        <div className="w-2.5 h-2.5 rounded-full bg-gradient-to-br from-sky-500 to-fuchsia-500" />  {/* brand dot */}
      </div>
      <div>
        <h1 className={`${T1} font-semibold text-sm tracking-wider uppercase`}>Splat Viewer</h1>
        <div className="flex items-center gap-1.5 mt-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-700 dark:bg-emerald-300" />
          <span className={`${T3} text-xs font-mono`}>{time}</span>
          <span className="ml-1 rounded-full bg-black/[0.05] dark:bg-black/[0.20] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-800 dark:text-white/85">WebGPU</span>
        </div>
      </div>
    </div>
    <button className="pill-btn" aria-label="Cerrar panel"><X className="w-4 h-4" /></button>
  </div>

  <div className="flex-1 overflow-y-auto py-2">
    <div className="mb-3 px-3">
      <span className={`text-[10px] font-bold tracking-[0.15em] uppercase ${T3}`}>Biblioteca</span>
    </div>
    <div className="space-y-1">
      {items.map((item, i) => {
        const active = item.id === activeId;
        return (
          // pad 8 + 40px circle r20 = 28
          <button key={item.id} aria-current={active}
            className={`w-full flex items-center gap-3 p-2 pr-4 rounded-[28px] transition-colors duration-150 text-left border ${
              active ? `bg-black/[0.05] dark:bg-black/[0.20] ${HAIR}`
                     : 'border-transparent hover:bg-black/[0.04] dark:hover:bg-black/[0.14]'}`}>
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-[10px] font-bold tabular-nums ${
              active ? `bg-black/[0.06] dark:bg-black/[0.20] ${T1}` : `${INSET} ${T3}`}`}>
              {String(i + 1).padStart(2, '0')}
            </div>
            <div className="flex-1 min-w-0">
              <div className={`text-sm font-medium truncate ${active ? T1 : T2}`}>{item.name}</div>
              <div className={`text-[10px] font-medium uppercase tracking-wider mt-0.5 ${T3}`}>{item.kind}</div>
            </div>
            <div className={`w-1.5 h-1.5 rounded-full ${
              active ? 'bg-neutral-900 dark:bg-white dark:shadow-[0_0_6px_rgba(255,255,255,0.5)]' : 'bg-black/[0.06] dark:bg-black/[0.20]'}`} />
          </button>
        );
      })}
    </div>
  </div>

  {/* Primary extended button: the one filled action in the view */}
  <button className="w-full flex items-center justify-center gap-2 h-12 rounded-full bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-black/85 dark:hover:bg-white/90 active:scale-[0.98] transition-all duration-150">
    <Upload className="w-4 h-4" />
    <span className="text-xs font-semibold tracking-wider uppercase">Cargar escena</span>
  </button>
</aside>
```

Controls that sit at the bottom-left move right of the open sidebar: `left-[352px]` (16 + 320 + 16).

## 4. Metric panel

```tsx
const DOT = {
  ideal: 'bg-emerald-700 shadow-[0_0_0_3px_rgba(16,185,129,0.18)] dark:bg-emerald-300 dark:shadow-[0_0_10px_rgba(110,231,183,0.55)]',
  ok: 'bg-sky-700 dark:bg-sky-300',
  safe: 'bg-emerald-700 dark:bg-emerald-300',
  warn: 'bg-amber-800 dark:bg-amber-300',
  danger: 'bg-red-700 dark:bg-red-200',
  unknown: 'bg-neutral-400 dark:bg-white/40',
};
const TEXT = {
  ideal: 'text-emerald-900 dark:text-emerald-100', safe: 'text-emerald-900 dark:text-emerald-100',
  ok: 'text-sky-900 dark:text-sky-100', warn: 'text-amber-900 dark:text-amber-200',
  danger: 'text-red-900 dark:text-red-100', unknown: T3,
};

{/* .panel: pad 12 + inset group r16 = 28 */}
<section aria-label="Rendimiento"
  className="absolute left-3 right-[5.5rem] top-4 z-[240] glass panel md:left-auto md:top-6 md:right-[6.5rem] md:w-[360px]">
  <div className="mb-3 flex items-start justify-between gap-3 px-2 pt-1">
    <div className="min-w-0">
      <div className="flex items-center gap-2">
        <Activity className="h-4 w-4 text-sky-900 dark:text-sky-100" />
        <h2 className={`truncate text-sm font-semibold ${T1}`}>Rendimiento</h2>
      </div>
      <p className={`mt-0.5 truncate text-[11px] ${T3}`}>Objetivo móvil 2026</p>
    </div>
    <span className={`shrink-0 rounded-full border ${HAIR} bg-black/[0.05] dark:bg-black/[0.20] px-3 py-1 text-[11px] font-semibold ${TEXT[overall]}`}>
      {overallLabel}
    </span>
  </div>

  {/* .panel-inner: pad 8 + chip r8 = 16 */}
  <div className={`panel-inner ${INSET} p-2 space-y-2.5`}>
    {metrics.map((m) => (
      <div key={m.label} className="grid grid-cols-[1fr_auto] items-center gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/[0.05] dark:bg-black/[0.20] ${T2}`}>
            <m.Icon className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <div className={`truncate text-[11px] font-semibold uppercase tracking-[0.12em] ${T3}`}>{m.label}</div>
            <div className={`truncate text-xs ${TEXT[m.status]}`}>{m.detail}</div>
          </div>
        </div>
        <div className={`flex items-center gap-2 font-mono text-sm tabular-nums ${T1}`}>
          <span className={`h-2 w-2 rounded-full ${DOT[m.status]}`} />{m.value}
        </div>
      </div>
    ))}

    <div className={`grid grid-cols-3 gap-2 border-t ${HAIR} pt-2 text-[11px]`}>
      {chips.map((c) => (
        <div key={c.label} className={`panel-chip ${INSET} px-2 py-1.5`}>
          <div className={T3}>{c.label}</div>
          <div className="font-mono tabular-nums text-neutral-800 dark:text-white">{c.value}</div>
        </div>
      ))}
    </div>
  </div>
</section>
```

Empty state: `<div className={`panel-inner flex items-center gap-2 ${INSET} px-3 py-3 text-sm ${T2}`}><Gauge className={`h-4 w-4 ${T3}`} />Carga una escena para medir.</div>`.

## 5. Info panel

Same zone and panel as recipe 4; text-only inset group, so its padding is 12 (`p-3`). The header has a 32px close circle.

```tsx
<div className="absolute top-4 right-[5.5rem] md:top-6 md:right-[6.5rem] z-40 glass panel text-sm min-w-[280px]">
  <div className="flex items-center justify-between mb-2 pl-2">
    <span className={`font-semibold flex items-center gap-2 ${T1}`}>
      <Grid3X3 className="w-4 h-4 text-sky-900 dark:text-sky-100" /> Escena
      <span className="rounded-full bg-black/[0.05] dark:bg-black/[0.20] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-800 dark:text-white/85">WebGPU</span>
    </span>
    <button aria-label="Cerrar" className={`h-8 w-8 inline-flex items-center justify-center rounded-full ${T3} hover:text-neutral-900 dark:hover:text-white hover:bg-black/[0.06] dark:hover:bg-black/[0.14] ${RING}`}>
      <X className="w-4 h-4" />
    </button>
  </div>
  {/* .panel-inner, text-only: pad 12 */}
  <div className={`panel-inner ${INSET} p-3 space-y-2.5`}>
    <div className="flex items-center justify-between">
      <span className={`flex items-center gap-1.5 ${T3}`}><Camera className="w-3.5 h-3.5" /> Posición</span>
      <span className={`font-mono text-xs tabular-nums ${T2}`}>0.00, -2.40, 4.40</span>
    </div>
    <div className={`border-t ${HAIR} my-2`} />
    {/* …more rows */}
  </div>
</div>
```

## 6. Option bar

The expanded-settings strip: groups of 32px text pills separated by thin dividers, centered at the bottom. While it's open, the contextual dock (recipe 7) is hidden so they never stack.

```tsx
<div role="region" aria-label="Controles avanzados" className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[400] w-max max-w-[calc(100vw-2rem)]">
  {/* pad 6 + 32px pill r16 = 22 */}
  <div className={`glass flex flex-wrap items-center justify-center gap-x-1 gap-y-1 rounded-[22px] p-1.5 ${T1}`}>
    <div className="flex items-center gap-1">
      {views.map((v) => <button key={v} className="pill" onClick={() => apply(v)}>{v}</button>)}
    </div>
    <div className="w-px h-5 bg-black/[0.08] dark:bg-white/[0.14]" />
    <button className="pill" aria-pressed={ortho}><Box className="w-3.5 h-3.5" />Orto</button>
    <div className="flex items-center gap-2 px-2">
      <span className={`text-[11px] font-mono ${T3}`}>FOV</span>
      <Slider className="w-28" /* recipe 7 slider */ />
      <span className={`text-[11px] font-mono tabular-nums w-8 text-right ${T2}`}>{fov}°</span>
    </div>
    <div className="w-px h-5 bg-black/[0.08] dark:bg-white/[0.14]" />
    <div className="flex items-center gap-1" role="group" aria-label="Calidad">
      <span className={`text-[11px] mx-1 ${T3}`}>LOD</span>
      {['Alta', 'Media', 'Rápida'].map((q) => <button key={q} className="pill" aria-pressed={lod === q}>{q}</button>)}
    </div>
    <button className="pill !w-8 !px-0" aria-label="Cerrar"><X className="w-4 h-4" /></button>
  </div>
</div>
```

## 7. Contextual control dock

A dock holding a slider and steppers, bottom-left (beside the sidebar when it's open).

```tsx
{/* .dock: pad 6 + 44px r22 = 28 */}
<div role="group" aria-label="Escala"
  className={`absolute z-40 glass dock items-center ${isMobile ? 'left-4 bottom-24' : sidebarOpen ? 'left-[352px] bottom-4' : 'left-4 bottom-4'}`}>
  <span className="pill-btn pointer-events-none !text-[#46464b] dark:!text-white/85" aria-hidden><Settings2 className="w-4 h-4" /></span>
  <button className="pill-btn" aria-label="Reducir"><Minus className="w-3.5 h-3.5" /></button>
  <SliderPrimitive.Root className="relative flex w-28 sm:w-40 mx-1 touch-none items-center select-none" /* radix */>
    <SliderPrimitive.Track className="relative grow h-1.5 overflow-hidden rounded-full bg-black/[0.10] dark:bg-white/[0.20]">
      <SliderPrimitive.Range className="absolute h-full bg-neutral-900 dark:bg-white" />
    </SliderPrimitive.Track>
    <SliderPrimitive.Thumb className="block size-5 rounded-full bg-white border border-black/[0.10] shadow-[0_1px_3px_rgba(0,0,0,0.2)] dark:border-white/[0.18] dark:shadow-[0_0_10px_rgba(255,255,255,0.25)] transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 dark:focus-visible:ring-sky-200" />
  </SliderPrimitive.Root>
  <button className="pill-btn" aria-label="Aumentar"><Plus className="w-3.5 h-3.5" /></button>
  <span className={`text-xs font-mono w-10 pr-3 text-right tabular-nums ${T2}`}>{value.toFixed(2)}</span>
</div>
```

## 8. Status toast and progress line

A toast is one 48px pill (no shell math). It sits above the bottom controls: `bottom-44` on mobile, `bottom-24` from `md`.

```tsx
<div role="status" aria-live="polite" className="absolute inset-x-0 bottom-44 md:bottom-24 z-50 flex justify-center pointer-events-none">
  <div className="glass flex items-center gap-3 h-12 pl-4 pr-5 rounded-full pointer-events-auto min-w-[300px] max-w-[90vw]">
    {/* icon in the status signal color: sky (busy), amber (processing, animate-spin), emerald (done), red (error) */}
    <Download className="w-4 h-4 shrink-0 text-sky-900 dark:text-sky-100" />
    <span className={`text-sm font-medium truncate ${T1}`}>Descargando…</span>
    <div className="flex-1 min-w-[80px] max-w-[140px] h-1 rounded-full bg-black/[0.06] dark:bg-black/[0.20] overflow-hidden">
      <div className="h-full rounded-full bg-neutral-900 dark:bg-white" style={{ width: `${p}%` }} />
    </div>
    <span className={`text-xs font-mono w-14 text-right tabular-nums ${T2}`}>{p}%</span>
  </div>
</div>
```

Done/error toasts swap the icon and message color to the success/danger text pair and auto-dismiss after ~2s.

Progress line, top edge — the only place the signature gradient fills anything:

```tsx
<div className="absolute top-0 left-0 right-0 z-[100] pointer-events-none">
  <div className="h-[2px] bg-gradient-to-r from-sky-600 via-indigo-500 to-fuchsia-600 shadow-[0_0_8px_rgba(2,132,199,0.35)]
                  dark:from-sky-400 dark:via-indigo-400 dark:to-fuchsia-400 dark:shadow-[0_0_10px_rgba(56,189,248,0.6)]
                  transition-[width] duration-300 ease-out" style={{ width: `${Math.max(2, p)}%` }} />
</div>
```

## 9. Mobile bottom sheet ("island")

Below 768px the sidebar becomes a floating island that morphs, as in the reference: collapsed it is a 56px search capsule floating above the bottom edge; dragged or tapped, it grows into a sheet (94% then 100% width, up to 90% of the screen height). Every corner stays rounded (r48) in all states — it reads as one object changing shape, not a drawer bolted to the edge. Animate size, radius, and position together (`transition-all duration-700`).

| State | Width | Height | Bottom | Radius |
| --- | --- | --- | --- | --- |
| idle | `min(320, screen − 48)` | 56 | 22 | 48 |
| half | 94% | 60% of screen | centered gap | 48 |
| full | 100% | 90% of screen | 0 | 48 |

```tsx
<div role="dialog" aria-modal="true" aria-label="Biblioteca"
  className="absolute left-1/2 z-[900] -translate-x-1/2 overflow-hidden flex flex-col transition-all duration-700
             bg-[#c6c6cc]/[0.72] dark:bg-[#1e1e20]/[0.78] backdrop-blur-[28px] border border-black/[0.06] dark:border-white/[0.14]
             shadow-[0_-10px_50px_rgba(0,0,0,0.5)]"
  style={{ bottom, width, height, borderRadius: 48 }}>
  {expanded && <div className="mx-auto mt-2 w-12 h-[5px] rounded-full bg-black/[0.10] dark:bg-white/[0.20]" />}  {/* drag handle */}

  {/* Search: the whole island when idle; a 56px well (r28) inset 24px when expanded */}
  <div className={expanded ? 'px-6' : ''}>
    <label className={`flex items-center h-14 rounded-full transition-all duration-700 ${expanded ? `px-4 bg-black/[0.06] dark:bg-black/[0.20]` : 'px-6'}`}>
      {expanded ? <ArrowLeft size={20} className={T2} /> : <Search size={22} className={T2} />}
      <input type="search" className={`w-full ml-2 bg-transparent outline-none text-[16px] h-full ${T1} placeholder:text-[#46464b] dark:placeholder:text-white/70`} placeholder="Buscar…" />
    </label>
  </div>

  {expanded && (
    <div className="flex-1 overflow-y-auto mt-2 px-4">
      <span className={`block mb-3 px-1 text-[10px] font-bold tracking-[0.15em] uppercase ${T3}`}>Biblioteca</span>
      <div className="space-y-1.5">{/* list rows from recipe 3 (rounded-[28px] p-2) */}</div>
      {/* Secondary extended button: the sheet's action */}
      <button className={`my-4 w-full flex items-center justify-center gap-2 h-12 rounded-full ${INSET} border ${HAIR} ${T3} hover:text-neutral-900 dark:hover:text-white hover:bg-black/[0.06] dark:hover:bg-black/[0.14] hover:border-black/[0.10] dark:hover:border-white/[0.28] transition-all duration-150`}>
        <Upload className="w-4 h-4" /><span className="text-xs font-semibold tracking-wider uppercase">Cargar escena</span>
      </button>
    </div>
  )}
</div>
```

On mobile the other HUD pieces shift up to clear the island: the contextual dock sits at `bottom-24`, the toast at `bottom-44`.

## 10. Inspector frame and click ripple

For picture-in-picture views drawn by a renderer: a 1px tool-signal frame with a small radius (GPU scissor rects are square, so a large CSS radius would show corners), and a glass label above it.

```tsx
<div className="absolute bottom-3 right-3 w-[30%] h-[30%] min-w-[120px] min-h-[120px] pointer-events-none rounded-[4px] border border-cyan-700 dark:border-cyan-300/60 z-[200]">
  <span className="absolute -top-8 right-0 glass rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap text-cyan-900 dark:text-cyan-200">
    Vista editor · clic para navegar
  </span>
</div>
```

Click/tap feedback over content: render `<span className="nav-ripple" style={{ left: x, top: y }} />` (or `nav-ripple nav-ripple--map` for map-style navigation) and remove it after 700ms.

---

## 11. Form card (derived)

A standalone card that holds 48px fields directly: pad 12 + field r24 = 36. Labels sit above fields, outside the pill.

```tsx
{/* pad 12 + 48px field r24 = 36 */}
<form className="glass rounded-[36px] p-3 flex flex-col gap-2 w-full max-w-sm">
  <h2 className={`px-2 pt-1 text-sm font-semibold ${T1}`}>Cuenta</h2>
  <label className={`px-2 text-[11px] font-semibold uppercase tracking-[0.12em] ${T3}`} htmlFor="email">Email</label>
  <input id="email" className={`h-12 w-full rounded-full px-5 text-[15px] ${INSET} border border-black/[0.10] dark:border-white/[0.18] ${T1} placeholder:text-[#46464b] dark:placeholder:text-white/70 ${RING}`} />
  <button className="mt-2 w-full h-12 rounded-full bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-black/85 dark:hover:bg-white/90 active:scale-[0.98] transition-all duration-150 text-xs font-semibold uppercase tracking-wider">Guardar</button>
</form>
```

Keep 48px fields directly in the card (r36): a `.panel-inner` group (r16) can't hold r24 pills concentrically. Separate groups with a section label or a hairline divider instead.

## 12. Modal (derived)

Glass strong, centered, scrim behind. The panel chain applies: `.panel` (28/12) with `.panel-inner` content (16), actions as 48px pills in a row.

```tsx
<div className="fixed inset-0 z-[1000] grid place-items-center p-4">
  <button aria-label="Cerrar" className="absolute inset-0 bg-black/40 dark:bg-black/60" onClick={close} />  {/* shapeless scrim */}
  <div role="dialog" aria-modal="true" className="relative w-full max-w-md glass glass-strong panel">
    <h2 className={`px-2 pt-1 text-sm font-semibold ${T1}`}>¿Eliminar escena?</h2>
    <p className={`px-2 mt-1 text-xs ${T3}`}>Se quitará del visor.</p>
    <div className="mt-3 flex gap-2">
      <button className={`flex-1 h-12 rounded-full ${INSET} border ${HAIR} ${T2} hover:bg-black/[0.06] dark:hover:bg-black/[0.14] text-xs font-semibold uppercase tracking-wider`}>Cancelar</button>
      <button className="flex-1 h-12 rounded-full bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-black/85 dark:hover:bg-white/90 text-xs font-semibold uppercase tracking-wider">Eliminar</button>
    </div>
  </div>
</div>
```

With a shadcn/Radix `DialogContent`, put `glass glass-strong panel` on it and override its preset radius to the panel token (`!rounded-[var(--ui-panel-radius)]`); don't add extra padding on top of `.panel`.

## 13. Drop zone (derived)

Inside a panel (28/12), a dashed well takes the inset radius 16.

```tsx
<div className={`panel-inner relative border-2 border-dashed border-black/[0.10] dark:border-white/[0.18] ${INSET} p-5 text-center transition-colors
  hover:border-black/[0.16] dark:hover:border-white/[0.28] ${dragOver ? 'border-sky-700 dark:border-sky-200' : ''}`}>
  <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" />
  <FileUp className={`w-6 h-6 mx-auto mb-2 ${T2}`} />
  <p className={`text-sm font-medium ${T1}`}>Suelta un archivo aquí</p>
  <p className={`text-xs ${T3}`}>o haz clic para elegirlo</p>
</div>
```

Drag-over is a signal on the border only — never a colored fill.

## 14. Segmented control (derived)

Text pills inside an inset track: pad 6 + 32px pill r16 = 22. Selected uses the pressed token (lightens in dark).

```tsx
{/* pad 6 + 32px pill r16 = 22 */}
<div role="radiogroup" aria-label="Velocidad" className={`inline-flex gap-1 rounded-[22px] ${INSET} p-1.5`}>
  {['0.5x', '1x', '1.5x', '2x'].map((s) => (
    <button key={s} role="radio" aria-checked={s === speed} aria-pressed={s === speed} className="pill">{s}</button>
  ))}
</div>
```
