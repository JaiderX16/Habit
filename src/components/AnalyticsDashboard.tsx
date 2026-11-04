// src/components/AnalyticsDashboard.tsx

import React from 'react';
import { getIntensityStyle } from '../utils/utils';

interface AnalyticsDashboardProps {
  analytics: {
    week: { overallPct: number; totalPossible: number; totalCompleted: number; perfectDays: number; delta: number };
    month: { overallPct: number; totalPossible: number; totalCompleted: number; perfectDays: number; dailySeries: any[] };
    year: { overallPct: number; totalPossible: number; totalCompleted: number; perfectDays: number; dailySeries: any[]; monthlyBars: any[]; bestGlobalStreak: number; currentGlobalStreak: number; bestHabit: any; weakestHabit: any };
  };
  period: 'week' | 'month' | 'year';
  onSelectPeriod: (period: 'week' | 'month' | 'year') => void;
  selectedDateKey: string;
  onSelectDateKey: (dateKey: string) => void;
}

const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  analytics,
  period,
  onSelectPeriod,
  selectedDateKey,
  onSelectDateKey,
}) => {
  const getPeriodData = () => {
    switch (period) {
      case 'week':
        return {
          data: analytics.week,
          dailySeries: analytics.week.dailySeries,
          isWeek: true,
          getDailyData: (day: any) => ({
            ...day,
            pct: day.overallPct,
            total: day.totalPossible,
            completed: day.totalCompleted
          }),
        };
      case 'month':
        return {
          data: analytics.month,
          dailySeries: analytics.month.dailySeries,
          isWeek: false,
          getDailyData: (day: any) => ({
            ...day,
            pct: day.overallPct,
            total: day.totalPossible,
            completed: day.totalCompleted
          }),
        };
      case 'year':
        return {
          data: analytics.year,
          dailySeries: analytics.year.dailySeries,
          isWeek: false,
          getDailyData: (day: any) => ({
            ...day,
            pct: day.overallPct,
            total: day.totalPossible,
            completed: day.totalCompleted
          }),
        };
    }
  };

  const { data: currentData, dailySeries, isWeek, getDailyData } = getPeriodData();

  // Helper para el heatmap anual
  const renderYearHeatmap = () => (
    <div className="p-[16px] rounded-[16px] bg-white/[0.03] border border-white/10 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
          Mapa Anual de Consistencia (365 Días)
        </h4>
        <div className="px-3 py-1 rounded-full bg-white/[0.06] text-[11px] text-neutral-300 border border-white/10">
          {analytics.year.totalCompleted} hábitos completados este año
        </div>
      </div>
      <div className="overflow-x-auto pb-2">
        <div className="grid grid-rows-7 grid-flow-col gap-1 min-w-[640px]">
          {analytics.year.dailySeries.map((day) => {
            const isSelected = day.key === selectedDateKey;
            return (
              <button
                key={day.key}
                onClick={() => onSelectDateKey(day.key)}
                onMouseEnter={() => { /* Aquí debería ir lógica de hover */ }}
                onMouseLeave={() => { /* Aquí debería ir lógica de hover */ }}
                className={`w-3 h-3 rounded-[3px] transition-all ${
                  day.pct === 0 ? 'bg-white/[0.05]' : day.pct < 40 ? 'bg-white/[0.22]' : day.pct < 75 ? 'bg-white/[0.48]' : day.pct < 100 ? 'bg-white/[0.75]' : 'bg-white shadow-[0_0_6px_rgba(255,255,255,0.5)]'} ${isSelected ? 'ring-1 ring-white scale-125' : 'hover:scale-125'}`
                } />
            );
          })}
        </div>
      </div>
    </div>
  );

  // Renderizar el componente principal de analíticas
  return (
    <div className="space-y-6">
      {/* Tarjeta Principal de Analíticas: p-[20px] rounded-[36px] */}
      <div className="p-[20px] rounded-[36px] bg-white/[0.03] backdrop-blur-2xl border border-white/10 space-y-4">
        {/* Barra superior: Selector Segmentado */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="">
            <span className="text-[11px] uppercase tracking-widest text-neutral-400 block">
              Diagnóstico de Constancia
            </span>
            <h2 className="text-lg font-semibold text-white">
              Rendimiento y Retroalimentación
            </h2>
          </div>

          {/* Segmented Pill Control */}
          <div className="p-[4px] rounded-full bg-black/60 border border-white/10 inline-flex items-center self-start sm:self-auto">
            {[
              { id: 'week', label: 'Semana (7D)' },
              { id: 'month', label: 'Mes (30D)' },
              { id: 'year', label: 'Año (365D)' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => onSelectPeriod(tab.id)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  period === tab.id
                    ? 'bg-white text-black shadow-[0_0_16px_rgba(255,255,255,0.25)]'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Filtro por hábito específico en formato Píldora */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {/* Lógica de filtros omitida por brevedad, se debería usar un componente de Pills */}
        </div>

        {/* Tarjeta de Feedback Inteligente */}
        <div className="p-[16px] rounded-[16px] bg-white/[0.05] border border-white/10 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">
                  Feedback Automático · {period === 'week' ? 'Últimos 7 días' : period === 'month' ? 'Últimos 30 días' : 'Últimos 365 días'}
                </span>
                <h3 className="text-sm font-bold text-white">
                  {/* Aquí debería ir el Headline */}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              {/* Lógica de delta de semana */}
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-white border border-white/10">
                {/* Aquí debería ir el delta */}
              </span>
              <span className="px-3.5 py-1 rounded-full text-xs font-bold bg-white text-black">
                {currentData.overallPct}% global
              </span>
            </div>
          </div>

          <p className="text-xs text-neutral-300 leading-relaxed">
            {/* Aquí debería ir el resumen */}
          </p>

          {/* Mejor hábito vs Hábito a reforzar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {/* Lógica de mejor/peor hábito */}
          </div>
        </div>
      </div>

      {/* Vistas de Gráficos (Semana, Mes, Año) */}
      {period === 'week' && renderWeeklyGraph()}
      {period === 'month' && renderMonthlyGraph()}
      {period === 'year' && renderYearGraph()}
    </div>
  );
};

export default AnalyticsDashboard;

// Placeholder functions para mantener la estructura
const renderWeeklyGraph = () => (
    <div className="space-y-4">
        {/* Gráfico de barras de los últimos 7 días (rounded-[16px]) */}
        <div className="p-[16px] rounded-[16px] bg-white/[0.03] border border-white/10">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">Evolución Diaria (Últimos 7 Días)</h4>
            <div className="grid grid-cols-7 gap-2.5 items-end h-44 pt-4">
                {/* Lógica de 7 días */}
            </div>
        </div>
        {/* Desglose por hábito en la semana */}
        <div className="p-[16px] rounded-[16px] bg-white/[0.03] border border-white/10 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">Cumplimiento Semanal por Hábito</h4>
            {/* Lógica de hábitos */}
        </div>
    </div>
);

const renderMonthlyGraph = () => (
    <div className="space-y-4">
        {/* Mapa de intensidad de 30 días */}
        <div className="p-[16px] rounded-[16px] bg-white/[0.03] border border-white/10 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">Matriz de Intensidad Mensual (Últimos 30 Días)</h4>
                {/* Leyenda */}
            </div>
            <div className="grid grid-cols-6 sm:grid-cols-10 gap-2">
                {/* Lógica de 30 días */}
            </div>
        </div>
        {/* Resumen de métricas de 30 días */}
        <div className="grid grid-cols-3 gap-3">
            {/* Tarjeta 1 */}
            {/* Tarjeta 2 */}
            {/* Tarjeta 3 */}
        </div>
    </div>
);

const renderYearGraph = () => (
    <div className="space-y-4">
        {/* Heatmap Anual de 365 días */}
        {renderYearHeatmap()}
        {/* Gráfico de Barras Mes a Mes */}
        <div className="p-[16px] rounded-[16px] bg-white/[0.03] border border-white/10 space-y-3">
             <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">Rendimiento Mes a Mes (Últimos 12 Meses)</h4>
            <div className="grid grid-cols-12 gap-1.5 items-end h-36 pt-3">
                {/* Lógica de 12 meses */}
            </div>
        </div>
        {/* Tarjetas resumen del año */}
        <div className="grid grid-cols-3 gap-3">
            {/* Tarjeta 1 */}
            {/* Tarjeta 2 */}
            {/* Tarjeta 3 */}
        </div>
    </div>
);