// Tokens compartidos de una paleta índigo suave con acentos por categoría.
export const T1 = 'text-slate-950 dark:text-violet-50';
export const T2 = 'text-indigo-950/90 dark:text-indigo-100/85';
export const T3 = 'text-slate-600 dark:text-indigo-100/75';
export const INSET = 'bg-indigo-100/70 dark:bg-indigo-950/35';
export const HAIR = 'border-indigo-200/70 dark:border-indigo-200/15';
export const HOVER = 'hover:bg-indigo-100/70 dark:hover:bg-indigo-300/10';
export const PRESSED = 'bg-indigo-200/70 dark:bg-indigo-300/15';
export const RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent focus-visible:ring-indigo-600 dark:focus-visible:ring-violet-300';

export const SECTION_LABEL = `text-[10px] font-bold uppercase tracking-[0.15em] ${T3}`;
export const METRIC_LABEL = `text-[11px] font-semibold uppercase tracking-[0.12em] ${T3}`;

export const PRIMARY_BTN = `h-12 inline-flex items-center justify-center gap-2 rounded-full px-5 bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-400 dark:text-indigo-950 dark:hover:bg-indigo-300 text-xs font-semibold uppercase tracking-wider active:scale-[0.98] transition-all duration-150 disabled:opacity-40 disabled:pointer-events-none ${RING}`;
export const SECONDARY_BTN = `h-12 inline-flex items-center justify-center gap-2 rounded-full px-5 ${INSET} border ${HAIR} ${T2} ${HOVER} text-xs font-semibold uppercase tracking-wider active:scale-[0.98] transition-all duration-150 disabled:opacity-40 disabled:pointer-events-none ${RING}`;
export const INPUT = `h-12 w-full rounded-full px-5 text-[15px] ${INSET} border border-indigo-200/80 dark:border-indigo-200/20 hover:border-indigo-400/80 dark:hover:border-violet-300/40 ${T1} placeholder:text-slate-500 dark:placeholder:text-indigo-100/60 transition-colors ${RING}`;
export const BADGE = `inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-indigo-100/80 dark:bg-indigo-300/10 ${T2}`;
export const STATUS_BADGE = `inline-flex items-center gap-1.5 rounded-full border ${HAIR} bg-indigo-100/65 dark:bg-indigo-300/10 px-3 py-1 text-[11px] font-semibold`;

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
  danger: 'text-rose-900 dark:text-rose-100'
};
export const CLOSE_BTN = `size-8 shrink-0 inline-flex items-center justify-center rounded-full ${T3} hover:text-indigo-950 dark:hover:text-white ${HOVER} transition-colors ${RING}`;
