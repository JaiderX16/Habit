// src/utils/types.ts
// Tipos centrales del tracker de hábitos.

export interface Habit {
  id: string;
  title: string;
  category: string;
  icon: string;
  targetRate: number; // 0.0 – 1.0
}

export type Logs = Record<string, Record<string, boolean>>;
// Clave: 'YYYY-MM-DD'. Valor: { [habitId]: completed }

export interface DayInfo {
  date: Date;
  key: string;
  dayNameShort: string;
  dayNumber: number;
  monthShort: string;
  fullLabel: string;
}

export type Signal = 'success' | 'ok' | 'warn' | 'idle';
