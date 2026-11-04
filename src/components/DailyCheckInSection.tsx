// src/components/DailyCheckInSection.tsx

import React from 'react';
import { getDayCompletion } from '../utils/utils';
import DateSelector from './DateSelector';
import HabitCard from './HabitCard';
import { Habit, LogEntry } from '../utils/types';

interface DailyCheckInSectionProps {
  habits: Habit[];
  logs: Record<string, { [key: string]: boolean }> | null;
  selectedDateKey: string;
  onToggleHabit: (habitId: string, dateKey: string) => void;
  streak: number; // Se pasa por habit
  onDeleteHabit: (id: string) => void;
  onSelectDate: (dateKey: string) => void;
  last7Days: { key: string; dayNameShort: string; dayNumber: number; monthShort: string; fullLabel: string }[];
}

const DailyCheckInSection: React.FC<DailyCheckInSectionProps> = ({
  habits,
  logs,
  selectedDateKey,
  onToggleHabit,
  streak,
  onDeleteHabit,
  onSelectDate,
  last7Days,
}) => {
  // Nota: Se debería pasar el objeto de logs completo aquí para que HabitCard acceda al historial
  const dailyHabits = habits.map(habit => ({
    ...habit,
    streak: getHabitStreak(habit.id, logs),
  }));
  
  return (
    <section className="space-y-4">
      {/* Encabezado de tarjeta interna */}
      <div className="p-[16px] rounded-[16px] bg-white/[0.04] border border-white/10 flex items-center justify-between">
        <div>
          <span className="text-[11px] uppercase tracking-widest text-neutral-400 block">
            Registro Diario
          </span>
          <h2 className="text-lg font-semibold capitalize text-white mt-0.5">
            {selectedDateKey === 'today' ? 'Hoy · ' : ''}
            {/* Aquí debería ir la información de la fecha seleccionada */}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <div className="px-3.5 py-1.5 rounded-full bg-white text-black text-xs font-bold tracking-tight">
            {/* Stats del día */}
          </div>
        </div>
      </div>

      {/* Selector rápido de los últimos 7 días */}
      <DateSelector 
        last7Days={last7Days} 
        onSelectDate={onSelectDate} 
        selectedDateKey={selectedDateKey} 
        onDayClick={(key) => {
            onSelectDate(key);
            // Lógica de actualización de logs debe ocurrir en el componente padre
        }}
      />

      {/* Lista de Hábitos */}
      <div className="space-y-3">
        {habits.length === 0 ? (
          /* Mensaje vacío */
          <div className="p-[24px] rounded-[16px] bg-white/[0.02] border border-white/5 text-center space-y-3">
            <p className="text-sm text-neutral-400">
              No tienes hábitos activos configurados.
            </p>
            <button
              onClick={() => onSelectDate('add')}
              className="px-4 py-2 rounded-full bg-white text-black text-xs font-semibold"
            >
              + Crear primer hábito
            </button>
          </div>
        ) : (
          habits.map((habit) => (
            <HabitCard
              key={habit.id}
              habit={habit}
              selectedDateKey={selectedDateKey}
              logs={logs}
              onToggleHabit={onToggleHabit}
              streak={habit.id === 'h-1' ? 5 : 1} // Placeholder
              onDeleteHabit={onDeleteHabit}
              isCurrentDay={selectedDateKey === 'today'}
            />
          ))
        )}
      </div>

      {/* Footer de la sección */}
      <div className="p-[14px] rounded-[16px] bg-white/[0.02] border border-white/5 flex items-center justify-between gap-2">
        {/* Botón Marcar todos */}
        <button
          onClick={() => { /* Lógica */ }}
          className="px-4 py-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-neutral-200 border border-white/10 transition-all flex items-center gap-1.5"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Marcar todos hoy</span>
        </button>

        {/* Botón Añadir hábito */}
        <button
          onClick={() => { /* Abrir Modal */ }}
          className="px-4 py-2 rounded-full bg-white text-black hover:bg-neutral-200 text-xs font-semibold transition-all flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Añadir hábito</span>
        </button>
      </div>
    </section>
  );
};

export default DailyCheckInSection;