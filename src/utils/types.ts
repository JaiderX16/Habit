// src/utils/types.ts

/**
 * Definiciones de tipos para el rastreador de hábitos.
 * Usados para mantener la estructura de datos consistente entre componentes.
 */

// Tipo para un único hábito (definición estática)
export interface Habit {
  id: string;
  title: string;
  category: string;
  icon: string;
  targetRate: number; // Tasa objetivo (0.0 a 1.0)
}

// Tipo para un registro de check-in (log)
export interface LogEntry {
  habitId: string;
  completedDate: string; // YYYY-MM-DD
  isCompleted: boolean;
}

// Tipo para el estado de logs: { 'YYYY-MM-DD': { habitId: boolean } }
export type LogsState = Record<string, { [key: string]: boolean }>;

// Tipo de la estructura de datos de las fechas generadas
export interface DayInfo {
    date: Date;
    key: string; // YYYY-MM-DD
    dayNameShort: string;
    dayNumber: number;
    monthShort: string;
    fullLabel: string;
}

// Exportación de la lista de hábitos por defecto (redundante, pero ayuda a la coherencia de tipos)
export const DEFAULT_HABITS: Habit[] = [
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