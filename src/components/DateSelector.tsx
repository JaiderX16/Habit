// src/components/DateSelector.tsx

import React from 'react';
import { getDayCompletion } from '../utils/utils';

interface DateSelectorProps {
  last7Days: { key: string; dayNameShort: string; dayNumber: number; monthShort: string; fullLabel: string }[];
  onSelectDate: (dateKey: string) => void;
  selectedDateKey: string;
  onDayClick: (dateKey: string) => void;
}

const DateSelector: React.FC<DateSelectorProps> = ({
  last7Days,
  onSelectDate,
  selectedDateKey,
  onDayClick,
}) => {
  return (
    <div className="p-[12px] rounded-[16px] bg-white/[0.02] border border-white/5">
      <div className="flex items-center justify-between mb-2 px-1">
        <span className="text-[11px] text-neutral-400 font-medium">
          Selecciona un día para marcar o corregir
        </span>
        {/* Botón de volver a hoy */}
        <button
          onClick={() => onSelectDate('today')}
          className="px-2.5 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[10px] text-white transition-all"
        >
          Volver a Hoy
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {last7Days.map((d) => {
          // Nota: El cálculo de stats debe pasar desde el componente padre
          const stat = getDayCompletion(d.key, null, 'all'); 
          const isSelected = d.key === selectedDateKey;
          return (
            <button
              key={d.key}
              onClick={() => onDayClick(d.key)}
              className={`py-2.5 px-1 rounded-full flex flex-col items-center justify-center transition-all border ${
                isSelected ? 'bg-white text-black border-white shadow-[0_0_20px_rgba(255,255,255,0.25)] scale-[1.02]' : 'bg-white/[0.04] hover:bg-white/[0.09] text-neutral-300 border-white/5'
              }`}
            >
              <span className={`text-[10px] uppercase font-medium ${isSelected ? 'text-neutral-700' : 'text-neutral-500'}`}>
                {d.dayNameShort.slice(0, 2)}
              </span>
              <span className="text-xs font-bold mt-0.5">{d.dayNumber}</span>
              <span
                className={`w-1.5 h-1.5 rounded-full mt-1 ${
                  stat.pct === 100
                    ? isSelected
                    ? 'bg-black'
                    : 'bg-white'
                    : stat.pct > 0
                    ? isSelected
                    ? 'bg-neutral-500'
                    : 'bg-white/40'
                    : 'bg-transparent'
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default DateSelector;