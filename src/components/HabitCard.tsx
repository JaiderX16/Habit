// src/components/HabitCard.tsx

import React from 'react';
import { IconComponent } from 'lucide-react';
import { Habit, LogEntry } from '../utils/types';

interface HabitCardProps {
  habit: Habit;
  selectedDateKey: string;
  logs: Record<string, { [key: string]: boolean }>;
  onToggleHabit: (habitId: string, dateKey: string) => void;
  streak: number;
  onDeleteHabit: (id: string) => void;
  isCurrentDay: boolean;
}

const HabitCard: React.FC<HabitCardProps> = ({
  habit,
  selectedDateKey,
  logs,
  onToggleHabit,
  streak,
  onDeleteHabit,
  isCurrentDay,
}) => {
  const isDone = Boolean(logs[selectedDateKey]?.[habit.id]);

  return (
    <div
      className={`p-[16px] rounded-[16px] transition-all border flex flex-col gap-3 ${
        isDone
          ? 'bg-white/[0.08] border-white/25 shadow-[0_4px_24px_rgba(255,255,255,0.04)]'
          : 'bg-white/[0.03] hover:bg-white/[0.05] border-white/5'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0 transition-all ${
              isDone ? 'bg-white text-black' : 'bg-white/[0.06] text-neutral-300 border border-white/10'
            }`}
          >
            <IconComponent className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className={`text-sm font-semibold truncate transition-all ${isDone ? 'text-white' : 'text-neutral-200'}`}>
                {habit.title}
              </h3>
            </div>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-white/[0.06] text-neutral-300 border border-white/5">
                {habit.category}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-neutral-400">
                <Flame className="w-3 h-3 text-white fill-white" />
                <span>{streak}d racha</span>
              </span>
            </div>
          </div>
        </div>

        {/* Botón Píldora Principal para marcar Hecho / Pendiente */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => onToggleHabit(habit.id, selectedDateKey)}
            className={`px-4 py-2 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
              isDone
                ? 'bg-white text-black shadow-[0_0_16px_rgba(255,255,255,0.3)]'
                : 'bg-white/[0.06] hover:bg-white/[0.14] text-neutral-200 border border-white/10'
            }`}
          >
            {isDone ? (
              <>
                <Check className="w-3.5 h-3.5 stroke-[3]" />
                <span>Hecho</span>
              </>
            ) : (
              <>
                <Circle className="w-3.5 h-3.5 text-neutral-400" />
                <span>Marcar</span>
              </>
            )}
          </button>

          <button
            onClick={() => onDeleteHabit(habit.id)}
            title="Eliminar hábito"
            className="p-2 rounded-full text-neutral-500 hover:text-white hover:bg-white/10 transition-all"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Mini historial de los últimos 7 días dentro de la tarjeta del hábito */}
      <div className="mt-3 pt-2.5 border-t border-white/5 flex items-center justify-between">
        <span className="text-[10px] text-neutral-500 uppercase tracking-wider">
          Últimos 7 días
        </span>
        <div className="flex items-center gap-1.5">
          {/* Nota: Los días deben ser pasados por props en la implementación real */}
          {/* Aquí se deja el placeholder para la iteración */}
          <div className="text-neutral-400">Días de historial aquí</div>
        </div>
      </div>
    </div>
  );
};

export default HabitCard;