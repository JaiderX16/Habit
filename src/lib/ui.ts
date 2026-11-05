// Memoria Spot UI — tokens de texto/superficie compartidos (ver .agent/skill/memoria-spot-ui).
export const T1 = 'text-neutral-900 dark:text-white';
export const T2 = 'text-neutral-800 dark:text-white/85';
export const T3 = 'text-[#46464b] dark:text-white/85';
export const INSET = 'bg-black/[0.04] dark:bg-black/[0.20]';
export const HAIR = 'border-black/[0.06] dark:border-white/[0.14]';
export const HOVER = 'hover:bg-black/[0.06] dark:hover:bg-black/[0.14]';
export const PRESSED = 'bg-black/[0.08] dark:bg-white/[0.10]';
export const RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent focus-visible:ring-sky-700 dark:focus-visible:ring-sky-200';

export const SECTION_LABEL = `text-[10px] font-bold uppercase tracking-[0.15em] ${T3}`;
export const METRIC_LABEL = `text-[11px] font-semibold uppercase tracking-[0.12em] ${T3}`;

export const PRIMARY_BTN = `h-12 inline-flex items-center justify-center gap-2 rounded-full px-5 bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-black/85 dark:hover:bg-white/90 text-xs font-semibold uppercase tracking-wider active:scale-[0.98] transition-all duration-150 disabled:opacity-40 disabled:pointer-events-none ${RING}`;
export const SECONDARY_BTN = `h-12 inline-flex items-center justify-center gap-2 rounded-full px-5 ${INSET} border ${HAIR} ${T3} hover:text-neutral-900 dark:hover:text-white ${HOVER} hover:border-black/[0.10] dark:hover:border-white/[0.28] text-xs font-semibold uppercase tracking-wider active:scale-[0.98] transition-all duration-150 disabled:opacity-40 disabled:pointer-events-none ${RING}`;
export const INPUT = `h-12 w-full rounded-full px-5 text-[15px] ${INSET} border border-black/[0.10] dark:border-white/[0.18] hover:border-black/[0.16] dark:hover:border-white/[0.28] ${T1} placeholder:text-[#46464b] dark:placeholder:text-white/70 transition-colors ${RING}`;
export const BADGE = `inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-black/[0.05] dark:bg-black/[0.20] ${T2}`;
export const STATUS_BADGE = `inline-flex items-center gap-1.5 rounded-full border ${HAIR} bg-black/[0.05] dark:bg-black/[0.20] px-3 py-1 text-[11px] font-semibold`;

// Señales: texto 900 / 100–200, puntos 700–800 / 200–300.
export const DOT = {
  ok: 'bg-sky-700 dark:bg-sky-300',
  success: 'bg-emerald-700 dark:bg-emerald-300',
  ideal:
    'bg-emerald-700 shadow-[0_0_0_3px_rgba(16,185,129,0.18)] dark:bg-emerald-300 dark:shadow-[0_0_10px_rgba(110,231,183,0.55)]',
  warn: 'bg-amber-800 dark:bg-amber-300',
  danger: 'bg-red-700 dark:bg-red-200',
  idle: 'bg-neutral-400 dark:bg-white/40'
};
export const SIGNAL_TEXT = {
  ok: 'text-sky-900 dark:text-sky-100',
  success: 'text-emerald-900 dark:text-emerald-100',
  warn: 'text-amber-900 dark:text-amber-200',
  danger: 'text-red-900 dark:text-red-100'
};
export const CLOSE_BTN = `size-8 shrink-0 inline-flex items-center justify-center rounded-full ${T3} hover:text-neutral-900 dark:hover:text-white ${HOVER} transition-colors ${RING}`;
