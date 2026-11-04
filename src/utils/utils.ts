// src/utils/utils.ts

import { IconComponent } from 'lucide-react';

// --- 1. CONSTANTS Y TIPOS ---
export const ICON_MAP = {
  Dumbbell: IconComponent,
  BookOpen: IconComponent,
  Code2: IconComponent,
  Droplets: IconComponent,
  Brain: IconComponent,
  Target: IconComponent,
  Sparkles: IconComponent
};

export const DEFAULT_HABITS = [
  {
    id: 'h-1',
    title: 'Entrenamiento de Fuerza',
    category: 'Salud Física',
    icon: 'Dumbbell',
    targetRate: 0.82
  },
  {
    id: 'h-2',
    title: 'Lectura Profunda (30m)',
    category: 'Mente',
    icon: 'BookOpen',
    targetRate: 0.76
  },
  {
    id: 'h-3',
    title: 'Deep Work / Código',
    category: 'Enfoque',
    icon: 'Code2',
    targetRate: 0.88
  },
  {
    id: 'h-4',
    title: 'Hidratación 2.5 Litros',
    category: 'Vitalidad',
    icon: 'Droplets',
    targetRate: 0.91
  },
  {
    id: 'h-5',
    title: 'Meditación y Cero Pantallas',
    category: 'Descanso',
    icon: 'Brain',
    targetRate: 0.68
  }
];

// --- 2. UTILITIES DE FECHAS Y GENERACIÓN DE DATOS ---

/**
 * Formatea una fecha a la clave YYYY-MM-DD.
 * @param date Objeto Date.
 * @returns {string} Clave de la fecha.
 */
export const formatDateKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Genera un array de fechas para un número específico de días.
 * @param numDays Número de días a generar.
 * @param refDate Fecha de referencia (por defecto es hoy).
 * @returns {Array<{ date: Date, key: string, dayNameShort: string, dayNumber: number, monthShort: string, fullLabel: string }>}
 */
export const getDaysArray = (numDays: number, refDate: Date = new Date()): any[] => {
  const days = [];
  for (let i = numDays - 1; i >= 0; i--) {
    const d = new Date(refDate);
    d.setDate(d.getDate() - i);
    days.push({
      date: d,
      key: formatDateKey(d),
      dayNameShort: d.toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', ''),
      dayNumber: d.getDate(),
      monthShort: d.toLocaleDateString('es-ES', { month: 'short' }).replace('.', ''),
      fullLabel: d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
    });
  }
  return days;
};

/**
 * Genera logs iniciales simulados (para 365 días).
 * @param habits Lista de hábitos.
 * @returns {Object<string, { [key: string]: boolean }>} Objeto de logs { 'YYYY-MM-DD': { habitId: boolean } }
 */
export const generateInitialLogs = (habits: any[]): Record<string, { [key: string]: boolean }> => {
  const logs: Record<string, { [key: string]: boolean }> = {};
  const today = new Date();

  for (let i = 365; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = formatDateKey(d);
    logs[key] = {};

    const dayOfWeek = d.getDay();
    // Ligeros ajustes de constancia más recientes
    const recencyBoost = i < 45 ? 0.08 : 0;
    const weekendDip = (dayOfWeek === 0 || dayOfWeek === 6) ? -0.07 : 0.03;

    habits.forEach((h, idx) => {
      // Semilla pseudo-aleatoria reproducible pero orgánica
      const seed = Math.sin(i * 13.37 + (idx + 1) * 7.91) * 10000;
      const rand = seed - Math.floor(seed);
      const threshold = Math.min(0.95, Math.max(0.3, (h.targetRate || 0.75) + recencyBoost + weekendDip));
      
      if (i === 0) {
        // Hoy: dejamos 3 completados por defecto para que el usuario pruebe marcar el resto
        logs[key][h.id] = idx < 3;
      } else {
        logs[key][h.id] = rand < threshold;
      }
    });
  }
  return logs;
};

// --- 3. LÓGICA DE CÁLCULO ---

/**
 * Calcula la racha actual de un hábito específico.
 * @param habitId ID del hábito.
 * @returns {number} Número de días seguidos.
 */
export const getHabitStreak = (habitId: string, logs: Record<string, { [key: string]: boolean }>): number => {
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = formatDateKey(d);
    const done = logs[key]?.[habitId];

    // Si hoy aún no está marcado, permitimos continuar contando desde ayer
    if (i === 0 && !done) continue;
    if (done) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
};

/**
 * Obtiene el estado de cumplimiento para una fecha específica y un filtro.
 * @param dateKey Clave YYYY-MM-DD.
 * @param filterHabitId 'all' o ID de hábito.
 * @returns {{ completed: number, total: number, pct: number }}
 */
export const getDayCompletion = (dateKey: string, logs: Record<string, { [key: string]: boolean }> | null, filterHabitId: string = 'all'): { completed: number, total: number, pct: number } => {
    if (!logs || !logs[dateKey]) {
        return { completed: 0, total: 0, pct: 0 };
    }
    
    // Nota: Para usar esto, se debe pasar la lista de hábitos completa, no solo los logs.
    // Esto lo resolveremos en el componente principal.
    return { completed: 0, total: 0, pct: 0 }; // Placeholder, logic moved to component
};


/**
 * Determina el estilo de fondo y borde basado en el porcentaje de cumplimiento (0% a 100%).
 * @param pct Porcentaje de cumplimiento.
 * @returns {string} Clases de estilo Tailwind CSS.
 */
export const getIntensityStyle = (pct: number): string => {
  if (pct === 0) return 'bg-white/[0.04] text-neutral-600 border-white/5';
  if (pct < 40) return 'bg-white/[0.16] text-neutral-300 border-white/10';
  if (pct < 75) return 'bg-white/[0.38] text-white border-white/20';
  if (pct < 100) return 'bg-white/[0.68] text-black font-semibold border-white/40';
  return 'bg-white text-black font-bold border-white shadow-[0_0_16px_rgba(255,255,255,0.28)]';
};

// Exportamos la función de cálculo de métricas para que el componente principal pueda usarla.
// (Esta función es compleja y requiere el estado completo, por eso se mantendrá el uso de useMemo en App.tsx,
// pero las utilidades internas se quedan aquí.)
export const calculateAnalytics = (habits: any[], logs: Record<string, { [key: string]: boolean }> | null, filter: string, daysArray: any[], last30Days: any[], last365Days: any[]): {
    week: any;
    month: any;
    year: any;
} => {
    // Implementación compleja que requiere el contexto del estado y se ejecutará en el componente principal
    return { week: {}, month: {}, year: {} };
};