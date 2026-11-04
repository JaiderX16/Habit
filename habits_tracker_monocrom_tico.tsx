import React, { useState, useEffect, useMemo } from 'react';
import {
  Check,
  Plus,
  Flame,
  Calendar,
  BarChart3,
  Trash2,
  Database,
  RotateCcw,
  Sparkles,
  Dumbbell,
  BookOpen,
  Code2,
  Droplets,
  Brain,
  Target,
  ChevronRight,
  ChevronLeft,
  Award,
  TrendingUp,
  AlertCircle,
  Copy,
  X,
  CheckCircle2,
  Circle,
  Layers,
  Info
} from 'lucide-react';

// ============================================================================
// UTILIDADES DE FECHAS Y GENERACIÓN DE DATOS HISTÓRICOS (365 DÍAS)
// ============================================================================

const formatDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getDaysArray = (numDays, refDate = new Date()) => {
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

const ICON_MAP = {
  Dumbbell,
  BookOpen,
  Code2,
  Droplets,
  Brain,
  Target,
  Sparkles
};

const DEFAULT_HABITS = [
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

// Generador determinista para poblar los últimos 365 días de forma realista
const generateInitialLogs = (habits) => {
  const logs = {};
  const today = new Date();

  for (let i = 365; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = formatDateKey(d);
    logs[key] = {};

    const dayOfWeek = d.getDay();
    // Ligero aumento de constancia en los últimos 45 días para mostrar progreso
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

const SUPABASE_SCHEMA_SQL = `-- 1. Tabla de Hábitos
create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  category text default 'General',
  icon text default 'Target',
  created_at timestamptz default now()
);

-- 2. Tabla de Registros Diarios (Check-ins)
create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid references public.habits(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  completed_date date not null,
  created_at timestamptz default now(),
  unique(habit_id, completed_date)
);

-- 3. Row Level Security (RLS)
alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;

create policy "Usuarios gestionan sus propios hábitos"
  on public.habits for all using (auth.uid() = user_id);

create policy "Usuarios gestionan sus propios registros"
  on public.habit_logs for all using (auth.uid() = user_id);`;

// ============================================================================
// COMPONENTE PRINCIPAL
// ============================================================================

export default function App() {
  // Estado de Hábitos
  const [habits, setHabits] = useState(() => {
    try {
      const saved = localStorage.getItem('mono_habits_v1');
      return saved ? JSON.parse(saved) : DEFAULT_HABITS;
    } catch {
      return DEFAULT_HABITS;
    }
  });

  // Estado de Registros (Logs por fecha YYYY-MM-DD -> { habitId: boolean })
  const [logs, setLogs] = useState(() => {
    try {
      const saved = localStorage.getItem('mono_habit_logs_v1');
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return generateInitialLogs(DEFAULT_HABITS);
  });

  // Fecha seleccionada para el registro diario
  const todayKey = useMemo(() => formatDateKey(new Date()), []);
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  // Período de análisis activo: 'week' | 'month' | 'year'
  const [period, setPeriod] = useState('week');

  // Filtro de hábito específico en analíticas ('all' o habit.id)
  const [analyticsHabitFilter, setAnalyticsHabitFilter] = useState('all');

  // Modales y UI interactiva
  const [showNewHabitModal, setShowNewHabitModal] = useState(false);
  const [showSupabaseModal, setShowSupabaseModal] = useState(false);
  const [showGeometryGuide, setShowGeometryGuide] = useState(false);
  const [newHabitTitle, setNewHabitTitle] = useState('');
  const [newHabitCategory, setNewHabitCategory] = useState('Enfoque');
  const [newHabitIcon, setNewHabitIcon] = useState('Target');
  const [copiedSql, setCopiedSql] = useState(false);
  const [hoveredDayInfo, setHoveredDayInfo] = useState(null);

  // Persistencia en LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem('mono_habits_v1', JSON.stringify(habits));
    } catch (e) {
      console.error(e);
    }
  }, [habits]);

  useEffect(() => {
    try {
      localStorage.setItem('mono_habit_logs_v1', JSON.stringify(logs));
    } catch (e) {
      console.error(e);
    }
  }, [logs]);

  // Listas de días precalculadas
  const last7Days = useMemo(() => getDaysArray(7), []);
  const last30Days = useMemo(() => getDaysArray(30), []);
  const last365Days = useMemo(() => getDaysArray(365), []);

  // Alternar estado de un hábito en una fecha específica
  const toggleHabit = (habitId, dateKey = selectedDateKey) => {
    setLogs((prev) => {
      const dayRecord = prev[dateKey] || {};
      return {
        ...prev,
        [dateKey]: {
          ...dayRecord,
          [habitId]: !dayRecord[habitId]
        }
      };
    });
  };

  // Marcar todos los hábitos del día seleccionado
  const markAllForSelectedDate = () => {
    if (habits.length === 0) return;
    const dayRecord = logs[selectedDateKey] || {};
    const allCompleted = habits.every((h) => dayRecord[h.id]);

    const updatedDay = {};
    habits.forEach((h) => {
      updatedDay[h.id] = !allCompleted;
    });

    setLogs((prev) => ({
      ...prev,
      [selectedDateKey]: updatedDay
    }));
  };

  // Crear nuevo hábito
  const handleAddHabit = (e) => {
    e.preventDefault();
    if (!newHabitTitle.trim()) return;

    const newHabit = {
      id: `h-${Date.now()}`,
      title: newHabitTitle.trim(),
      category: newHabitCategory.trim() || 'General',
      icon: newHabitIcon,
      targetRate: 0.8
    };

    setHabits((prev) => [...prev, newHabit]);
    setNewHabitTitle('');
    setShowNewHabitModal(false);
  };

  // Eliminar hábito
  const handleDeleteHabit = (id) => {
    setHabits((prev) => prev.filter((h) => h.id !== id));
    if (analyticsHabitFilter === id) {
      setAnalyticsHabitFilter('all');
    }
  };

  // Restaurar datos de demostración
  const handleResetDemo = () => {
    const freshLogs = generateInitialLogs(DEFAULT_HABITS);
    setHabits(DEFAULT_HABITS);
    setLogs(freshLogs);
    setSelectedDateKey(todayKey);
    setAnalyticsHabitFilter('all');
  };

  // Calcular racha actual de un hábito individual
  const getHabitStreak = (habitId) => {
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

  // Calcular porcentaje de cumplimiento para una fecha dada (considerando filtro o todos)
  const getDayCompletion = (dateKey, filterHabitId = 'all') => {
    const targetHabits =
      filterHabitId === 'all' ? habits : habits.filter((h) => h.id === filterHabitId);

    if (targetHabits.length === 0) return { completed: 0, total: 0, pct: 0 };

    const dayRecord = logs[dateKey] || {};
    let completed = 0;
    targetHabits.forEach((h) => {
      if (dayRecord[h.id]) completed++;
    });

    return {
      completed,
      total: targetHabits.length,
      pct: Math.round((completed / targetHabits.length) * 100)
    };
  };

  // ============================================================================
  // MOTOR DE MÉTRICAS Y RETROALIMENTACIÓN (SEMANA / MES / AÑO)
  // ============================================================================

  const analytics = useMemo(() => {
    const computeRangeStats = (daysArray) => {
      let totalPossible = 0;
      let totalCompleted = 0;
      let perfectDays = 0;

      const dailySeries = daysArray.map((d) => {
        const stat = getDayCompletion(d.key, analyticsHabitFilter);
        totalPossible += stat.total;
        totalCompleted += stat.completed;
        if (stat.pct === 100 && stat.total > 0) perfectDays++;
        return {
          ...d,
          ...stat
        };
      });

      const overallPct =
        totalPossible > 0 ? Math.round((totalCompleted / totalPossible) * 100) : 0;

      // Desempeño por hábito en este periodo
      const habitBreakdown = habits
        .map((h) => {
          let doneCount = 0;
          daysArray.forEach((d) => {
            if (logs[d.key]?.[h.id]) doneCount++;
          });
          const pct = Math.round((doneCount / daysArray.length) * 100);
          return {
            ...h,
            doneCount,
            totalDays: daysArray.length,
            pct
          };
        })
        .sort((a, b) => b.pct - a.pct);

      return {
        dailySeries,
        totalPossible,
        totalCompleted,
        overallPct,
        perfectDays,
        habitBreakdown,
        bestHabit: habitBreakdown[0] || null,
        weakestHabit: habitBreakdown[habitBreakdown.length - 1] || null
      };
    };

    const weekStats = computeRangeStats(last7Days);
    const monthStats = computeRangeStats(last30Days);
    const yearStats = computeRangeStats(last365Days);

    // Comparativa con los 7 días previos a la última semana
    const prev7Days = getDaysArray(14).slice(0, 7);
    const prevWeekStats = computeRangeStats(prev7Days);
    const weekDelta = weekStats.overallPct - prevWeekStats.overallPct;

    // Desglose de los 12 meses del último año
    const monthlyMap = {};
    last365Days.forEach((d) => {
      const mKey = `${d.date.getFullYear()}-${String(d.date.getMonth() + 1).padStart(2, '0')}`;
      if (!monthlyMap[mKey]) {
        monthlyMap[mKey] = {
          key: mKey,
          label: d.date.toLocaleDateString('es-ES', { month: 'short' }).replace('.', ''),
          completed: 0,
          total: 0
        };
      }
      const stat = getDayCompletion(d.key, analyticsHabitFilter);
      monthlyMap[mKey].completed += stat.completed;
      monthlyMap[mKey].total += stat.total;
    });

    const monthlyBars = Object.values(monthlyMap)
      .slice(-12)
      .map((m) => ({
        ...m,
        pct: m.total > 0 ? Math.round((m.completed / m.total) * 100) : 0
      }));

    // Racha perfecta de días (al menos 80% de hábitos cumplidos)
    let currentGlobalStreak = 0;
    let bestGlobalStreak = 0;
    let tempStreak = 0;

    last365Days.forEach((d, idx) => {
      const stat = getDayCompletion(d.key, analyticsHabitFilter);
      if (stat.pct >= 80 && stat.total > 0) {
        tempStreak++;
        if (tempStreak > bestGlobalStreak) bestGlobalStreak = tempStreak;
      } else if (idx !== last365Days.length - 1) {
        tempStreak = 0;
      }
    });
    currentGlobalStreak = tempStreak;

    return {
      week: { ...weekStats, delta: weekDelta },
      month: monthStats,
      year: {
        ...yearStats,
        monthlyBars,
        currentGlobalStreak,
        bestGlobalStreak
      }
    };
  }, [habits, logs, last7Days, last30Days, last365Days, analyticsHabitFilter]);

  const selectedDayInfo = useMemo(() => {
    const found =
      last30Days.find((d) => d.key === selectedDateKey) ||
      last365Days.find((d) => d.key === selectedDateKey);
    const stat = getDayCompletion(selectedDateKey, 'all');
    return {
      ...(found || {
        key: selectedDateKey,
        fullLabel: selectedDateKey
      }),
      ...stat
    };
  }, [selectedDateKey, last30Days, last365Days, logs, habits]);

  // Generador de feedback inteligente en español según el periodo activo
  const activeFeedback = useMemo(() => {
    const currentData = analytics[period];
    const pct = currentData.overallPct;
    const periodName =
      period === 'week'
        ? 'esta última semana'
        : period === 'month'
        ? 'los últimos 30 días'
        : 'los últimos 365 días';

    let headline = '';
    let summary = '';
    let tone = 'high';

    if (pct >= 85) {
      headline = 'Disciplina Sobresaliente';
      summary = `Has mantenido un ${pct}% de cumplimiento durante ${periodName}. Tu sistema de hábitos está completamente consolidado y operando en piloto automático.`;
      tone = 'high';
    } else if (pct >= 70) {
      headline = 'Ritmo Sólido y Constante';
      summary = `Alcanzaste un ${pct}% de efectividad en ${periodName}. Estás en la zona de crecimiento óptimo; pequeños ajustes en tus días más bajos te llevarán a la excelencia.`;
      tone = 'medium';
    } else if (pct >= 50) {
      headline = 'Progreso Moderado con Fricción';
      summary = `Completaste el ${pct}% de tus hábitos en ${periodName}. Hay tracción positiva, pero conviene reducir la dificultad de tu hábito menos frecuente para no romper la cadena.`;
      tone = 'low';
    } else {
      headline = 'Momento de Reinicio Estratégico';
      summary = `Tu tasa es del ${pct}% en ${periodName}. Enfócate en completar únicamente 1 o 2 hábitos clave al día para reconstruir inercia sin saturarte.`;
      tone = 'low';
    }

    return {
      headline,
      summary,
      tone,
      best: currentData.bestHabit,
      weakest: currentData.weakestHabit
    };
  }, [analytics, period]);

  // Función auxiliar para clases monocromáticas de intensidad (0% a 100%)
  const getIntensityStyle = (pct) => {
    if (pct === 0) return 'bg-white/[0.04] text-neutral-600 border-white/5';
    if (pct < 40) return 'bg-white/[0.16] text-neutral-300 border-white/10';
    if (pct < 75) return 'bg-white/[0.38] text-white border-white/20';
    if (pct < 100) return 'bg-white/[0.68] text-black font-semibold border-white/40';
    return 'bg-white text-black font-bold border-white shadow-[0_0_16px_rgba(255,255,255,0.28)]';
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white selection:bg-white selection:text-black font-sans antialiased pb-16">
      {/* Iluminación ambiental monocromática sutil */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[780px] h-[360px] bg-white/[0.04] blur-[130px] rounded-full" />
        <div className="absolute bottom-0 right-10 w-[420px] h-[420px] bg-white/[0.025] blur-[140px] rounded-full" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 space-y-6">
        {/* =====================================================================
            HEADER SUPERIOR CON CONTROLES PILL (rounded-full)
            ===================================================================== */}
        <header className="p-[20px] rounded-[36px] bg-white/[0.03] backdrop-blur-2xl border border-white/10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-[16px] bg-white text-black flex items-center justify-center shadow-[0_0_25px_rgba(255,255,255,0.2)] shrink-0">
              <Layers className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <span className="text-[11px] uppercase tracking-[0.24em] text-neutral-400 font-semibold">
                  HABITS // OS
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-white/10 text-neutral-200 border border-white/10">
                  Outer R = Inner R + 20px
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-white mt-0.5">
                Arquitectura de Hábitos & Feedback
              </h1>
            </div>
          </div>

          {/* Botonera superior - Todos los botones son PILLS (rounded-full) */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setShowGeometryGuide((prev) => !prev)}
              className={`px-4 py-2.5 rounded-full text-xs font-medium transition-all flex items-center gap-2 border ${
                showGeometryGuide
                  ? 'bg-white text-black border-white'
                  : 'bg-white/[0.05] hover:bg-white/[0.1] text-neutral-300 border-white/10'
              }`}
            >
              <Info className="w-3.5 h-3.5" />
              <span>Geometría Concéntrica</span>
            </button>

            <button
              onClick={() => setShowSupabaseModal(true)}
              className="px-4 py-2.5 rounded-full text-xs font-medium bg-white/[0.05] hover:bg-white/[0.1] text-neutral-200 border border-white/10 transition-all flex items-center gap-2"
            >
              <Database className="w-3.5 h-3.5 text-neutral-400" />
              <span>SQL Supabase</span>
            </button>

            <button
              onClick={handleResetDemo}
              title="Regenerar 365 días de datos demo"
              className="px-4 py-2.5 rounded-full text-xs font-medium bg-white/[0.05] hover:bg-white/[0.1] text-neutral-300 border border-white/10 transition-all flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5 text-neutral-400" />
              <span className="hidden sm:inline">Demo 365D</span>
            </button>

            <button
              onClick={() => setShowNewHabitModal(true)}
              className="px-5 py-2.5 rounded-full text-xs font-semibold bg-white text-black hover:bg-neutral-200 transition-all flex items-center gap-2 shadow-[0_0_20px_rgba(255,255,255,0.2)]"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Nuevo Hábito</span>
            </button>
          </div>
        </header>

        {/* Banner opcional que explica la regla geométrica de la imagen del usuario */}
        {showGeometryGuide && (
          <div className="p-[20px] rounded-[36px] bg-white/[0.04] backdrop-blur-xl border border-white/15 animate-fadeIn">
            <div className="p-[16px] rounded-[16px] bg-black/60 border border-white/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white">
                  <span>Sistema de Radios Concéntricos Activo</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white text-black text-[10px] font-bold">
                    outer r = inner r + padding
                  </span>
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed max-w-3xl">
                  Cada tarjeta principal aplica un padding estricto de{' '}
                  <code className="text-white font-mono">20px</code> (
                  <code className="text-white font-mono">p-[20px]</code>) y esquinas de{' '}
                  <code className="text-white font-mono">36px</code> (
                  <code className="text-white font-mono">rounded-[36px]</code>), mientras que las
                  tarjetas internas tienen un radio de{' '}
                  <code className="text-white font-mono">16px</code> (
                  <code className="text-white font-mono">16px + 20px = 36px</code>). Todos los
                  botones interactivos usan formato píldora (
                  <code className="text-white font-mono">rounded-full</code>).
                </p>
              </div>
              <button
                onClick={() => setShowGeometryGuide(false)}
                className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium text-white shrink-0"
              >
                Entendido
              </button>
            </div>
          </div>
        )}

        {/* =====================================================================
            GRID PRINCIPAL: IZQUIERDA (CHECK-IN DIARIO) / DERECHA (FEEDBACK SEMANA-MES-AÑO)
            ===================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* COLUMNA IZQUIERDA: REGISTRO DIARIO (5 COLUMNAS EN DESKTOP) */}
          <section className="lg:col-span-5 p-[20px] rounded-[36px] bg-white/[0.03] backdrop-blur-2xl border border-white/10 space-y-4">
            {/* Encabezado de tarjeta interna (rounded-[16px]) */}
            <div className="p-[16px] rounded-[16px] bg-white/[0.04] border border-white/10 flex items-center justify-between">
              <div>
                <span className="text-[11px] uppercase tracking-widest text-neutral-400 block">
                  Registro Diario
                </span>
                <h2 className="text-lg font-semibold capitalize text-white mt-0.5">
                  {selectedDateKey === todayKey ? 'Hoy · ' : ''}
                  {selectedDayInfo.fullLabel}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <div className="px-3.5 py-1.5 rounded-full bg-white text-black text-xs font-bold tracking-tight">
                  {selectedDayInfo.completed}/{selectedDayInfo.total} · {selectedDayInfo.pct}%
                </div>
              </div>
            </div>

            {/* Selector rápido de los últimos 7 días (Botones Pill rounded-full) */}
            <div className="p-[12px] rounded-[16px] bg-white/[0.02] border border-white/5">
              <div className="flex items-center justify-between mb-2 px-1">
                <span className="text-[11px] text-neutral-400 font-medium">
                  Selecciona un día para marcar o corregir
                </span>
                {selectedDateKey !== todayKey && (
                  <button
                    onClick={() => setSelectedDateKey(todayKey)}
                    className="px-2.5 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[10px] text-white transition-all"
                  >
                    Volver a Hoy
                  </button>
                )}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {last7Days.map((d) => {
                  const isSelected = d.key === selectedDateKey;
                  const stat = getDayCompletion(d.key, 'all');
                  return (
                    <button
                      key={d.key}
                      onClick={() => setSelectedDateKey(d.key)}
                      className={`py-2.5 px-1 rounded-full flex flex-col items-center justify-center transition-all border ${
                        isSelected
                          ? 'bg-white text-black border-white shadow-[0_0_20px_rgba(255,255,255,0.25)] scale-[1.02]'
                          : 'bg-white/[0.04] hover:bg-white/[0.09] text-neutral-300 border-white/5'
                      }`}
                    >
                      <span
                        className={`text-[10px] uppercase font-medium ${
                          isSelected ? 'text-neutral-700' : 'text-neutral-500'
                        }`}
                      >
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

            {/* Lista de Hábitos (Cada tarjeta hija tiene rounded-[16px] para cumplir 16px + 20px = 36px) */}
            <div className="space-y-3">
              {habits.length === 0 ? (
                <div className="p-[24px] rounded-[16px] bg-white/[0.02] border border-white/5 text-center space-y-3">
                  <p className="text-sm text-neutral-400">
                    No tienes hábitos activos configurados.
                  </p>
                  <button
                    onClick={() => setShowNewHabitModal(true)}
                    className="px-4 py-2 rounded-full bg-white text-black text-xs font-semibold"
                  >
                    + Crear primer hábito
                  </button>
                </div>
              ) : (
                habits.map((habit) => {
                  const IconComponent = ICON_MAP[habit.icon] || Target;
                  const isDone = Boolean(logs[selectedDateKey]?.[habit.id]);
                  const streak = getHabitStreak(habit.id);

                  return (
                    <div
                      key={habit.id}
                      className={`p-[16px] rounded-[16px] transition-all border ${
                        isDone
                          ? 'bg-white/[0.08] border-white/25 shadow-[0_4px_24px_rgba(255,255,255,0.04)]'
                          : 'bg-white/[0.03] hover:bg-white/[0.05] border-white/5'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0 transition-all ${
                              isDone
                                ? 'bg-white text-black'
                                : 'bg-white/[0.06] text-neutral-300 border border-white/10'
                            }`}
                          >
                            <IconComponent className="w-5 h-5" />
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <h3
                                className={`text-sm font-semibold truncate transition-all ${
                                  isDone ? 'text-white' : 'text-neutral-200'
                                }`}
                              >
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

                        {/* Botón Píldora Principal (rounded-full) para marcar Hecho / Pendiente */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => toggleHabit(habit.id, selectedDateKey)}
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
                            onClick={() => handleDeleteHabit(habit.id)}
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
                          {last7Days.map((d) => {
                            const doneOnDay = Boolean(logs[d.key]?.[habit.id]);
                            const isCurrentDay = d.key === selectedDateKey;
                            return (
                              <button
                                key={d.key}
                                onClick={() => toggleHabit(habit.id, d.key)}
                                title={`${d.dayNameShort} ${d.dayNumber}: ${
                                  doneOnDay ? 'Completado' : 'No completado'
                                }`}
                                className={`h-5 px-2 rounded-full text-[10px] font-medium transition-all flex items-center gap-1 ${
                                  doneOnDay
                                    ? 'bg-white text-black font-bold'
                                    : 'bg-white/[0.05] text-neutral-500 hover:bg-white/10'
                                } ${isCurrentDay ? 'ring-1 ring-white/60' : ''}`}
                              >
                                {d.dayNameShort.slice(0, 1).toUpperCase()}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Pie de tarjeta de check-in: Marcar todos / Añadir hábito (rounded-[16px] contenedor, botones rounded-full) */}
            <div className="p-[14px] rounded-[16px] bg-white/[0.02] border border-white/5 flex items-center justify-between gap-2">
              <button
                onClick={markAllForSelectedDate}
                className="px-4 py-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-neutral-200 border border-white/10 transition-all flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {selectedDayInfo.pct === 100 ? 'Desmarcar día' : 'Marcar todos hoy'}
                </span>
              </button>

              <button
                onClick={() => setShowNewHabitModal(true)}
                className="px-4 py-2 rounded-full bg-white text-black hover:bg-neutral-200 text-xs font-semibold transition-all flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Añadir hábito</span>
              </button>
            </div>
          </section>

          {/* =====================================================================
              COLUMNA DERECHA: ANALÍTICAS Y FEEDBACK (SEMANA / MES / AÑO)
              ===================================================================== */}
          <section className="lg:col-span-7 space-y-6">
            {/* Tarjeta Principal de Analíticas: p-[20px] rounded-[36px] */}
            <div className="p-[20px] rounded-[36px] bg-white/[0.03] backdrop-blur-2xl border border-white/10 space-y-4">
              {/* Barra superior: Selector Segmentado Semana / Mes / Año (rounded-full) */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] uppercase tracking-widest text-neutral-400 block">
                    Diagnóstico de Constancia
                  </span>
                  <h2 className="text-lg font-semibold text-white">
                    Rendimiento y Retroalimentación
                  </h2>
                </div>

                {/* Segmented Pill Control (rounded-full con p-[4px]) */}
                <div className="p-[4px] rounded-full bg-black/60 border border-white/10 inline-flex items-center self-start sm:self-auto">
                  {[
                    { id: 'week', label: 'Semana (7D)' },
                    { id: 'month', label: 'Mes (30D)' },
                    { id: 'year', label: 'Año (365D)' }
                  ].map((tab) => {
                    const active = period === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setPeriod(tab.id)}
                        className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                          active
                            ? 'bg-white text-black shadow-[0_0_16px_rgba(255,255,255,0.25)]'
                            : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Filtro por hábito específico en formato Píldora (rounded-full) */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                <button
                  onClick={() => setAnalyticsHabitFilter('all')}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-medium shrink-0 transition-all border ${
                    analyticsHabitFilter === 'all'
                      ? 'bg-white text-black border-white font-semibold'
                      : 'bg-white/[0.04] text-neutral-400 hover:text-white border-white/5'
                  }`}
                >
                  Todos los hábitos ({habits.length})
                </button>
                {habits.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => setAnalyticsHabitFilter(h.id)}
                    className={`px-3.5 py-1.5 rounded-full text-[11px] font-medium shrink-0 transition-all border ${
                      analyticsHabitFilter === h.id
                        ? 'bg-white text-black border-white font-semibold'
                        : 'bg-white/[0.04] text-neutral-400 hover:text-white border-white/5'
                    }`}
                  >
                    {h.title}
                  </button>
                ))}
              </div>

              {/* Tarjeta de Feedback Inteligente (Inner card rounded-[16px]) */}
              <div className="p-[16px] rounded-[16px] bg-white/[0.05] border border-white/10 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center shrink-0">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">
                        Feedback Automático ·{' '}
                        {period === 'week'
                          ? 'Últimos 7 días'
                          : period === 'month'
                          ? 'Últimos 30 días'
                          : 'Últimos 365 días'}
                      </span>
                      <h3 className="text-sm font-bold text-white">{activeFeedback.headline}</h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    {period === 'week' && (
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-white border border-white/10">
                        {analytics.week.delta >= 0
                          ? `+${analytics.week.delta}% vs. sem. previa`
                          : `${analytics.week.delta}% vs. sem. previa`}
                      </span>
                    )}
                    <span className="px-3.5 py-1 rounded-full text-xs font-bold bg-white text-black">
                      {analytics[period].overallPct}% global
                    </span>
                  </div>
                </div>

                <p className="text-xs text-neutral-300 leading-relaxed">
                  {activeFeedback.summary}
                </p>

                {/* Mejor hábito vs Hábito a reforzar */}
                {activeFeedback.best && activeFeedback.weakest && habits.length > 1 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <div className="p-[12px] rounded-[12px] bg-black/40 border border-white/5 flex items-center justify-between">
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase tracking-wider text-neutral-400 flex items-center gap-1">
                          <Award className="w-3 h-3 text-white" /> Hábito más fuerte
                        </span>
                        <p className="text-xs font-semibold text-white truncate mt-0.5">
                          {activeFeedback.best.title}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-white text-black text-[11px] font-bold shrink-0">
                        {activeFeedback.best.pct}%
                      </span>
                    </div>

                    <div className="p-[12px] rounded-[12px] bg-black/40 border border-white/5 flex items-center justify-between">
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase tracking-wider text-neutral-400 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 text-neutral-400" /> Requiere atención
                        </span>
                        <p className="text-xs font-semibold text-neutral-200 truncate mt-0.5">
                          {activeFeedback.weakest.title}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-white/10 text-neutral-200 text-[11px] font-bold shrink-0 border border-white/10">
                        {activeFeedback.weakest.pct}%
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* ===============================================================
                  VISTA 1: ÚLTIMA SEMANA (7 DÍAS)
                  =============================================================== */}
              {period === 'week' && (
                <div className="space-y-4">
                  {/* Gráfico de barras de los últimos 7 días (rounded-[16px]) */}
                  <div className="p-[16px] rounded-[16px] bg-white/[0.03] border border-white/10">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
                          Evolución Diaria (Últimos 7 Días)
                        </h4>
                        <p className="text-[11px] text-neutral-500">
                          Haz clic en cualquier barra para inspeccionar o editar ese día
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-white/[0.06] text-[11px] text-neutral-300 border border-white/10">
                        {analytics.week.perfectDays} de 7 días al 100%
                      </span>
                    </div>

                    <div className="grid grid-cols-7 gap-2.5 items-end h-44 pt-4">
                      {analytics.week.dailySeries.map((day) => {
                        const isSelected = day.key === selectedDateKey;
                        const heightPct = Math.max(day.pct, 8);
                        return (
                          <button
                            key={day.key}
                            onClick={() => setSelectedDateKey(day.key)}
                            className="group h-full flex flex-col items-center justify-end gap-2 focus:outline-none"
                          >
                            <span className="text-[10px] font-mono text-neutral-400 group-hover:text-white transition-colors">
                              {day.pct}%
                            </span>

                            <div className="w-full h-28 bg-white/[0.04] rounded-full p-1 flex items-end border border-white/5">
                              <div
                                style={{ height: `${heightPct}%` }}
                                className={`w-full rounded-full transition-all duration-500 ${
                                  day.pct === 100
                                    ? 'bg-white shadow-[0_0_15px_rgba(255,255,255,0.35)]'
                                    : day.pct >= 60
                                    ? 'bg-neutral-300'
                                    : day.pct > 0
                                    ? 'bg-neutral-600'
                                    : 'bg-white/10'
                                }`}
                              />
                            </div>

                            <div
                              className={`px-2.5 py-1 rounded-full text-[10px] font-semibold transition-all ${
                                isSelected
                                  ? 'bg-white text-black'
                                  : 'text-neutral-400 group-hover:text-white'
                              }`}
                            >
                              {day.dayNameShort.slice(0, 2).toUpperCase()} {day.dayNumber}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Desglose por hábito en la semana */}
                  <div className="p-[16px] rounded-[16px] bg-white/[0.03] border border-white/10 space-y-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
                      Cumplimiento Semanal por Hábito
                    </h4>
                    <div className="space-y-2.5">
                      {analytics.week.habitBreakdown.map((h) => (
                        <div key={h.id} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-neutral-200">{h.title}</span>
                            <span className="font-mono text-neutral-400">
                              {h.doneCount}/7 días · <strong className="text-white">{h.pct}%</strong>
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-white/[0.06] overflow-hidden">
                            <div
                              style={{ width: `${h.pct}%` }}
                              className="h-full rounded-full bg-white transition-all duration-500"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ===============================================================
                  VISTA 2: ÚLTIMO MES (30 DÍAS)
                  =============================================================== */}
              {period === 'month' && (
                <div className="space-y-4">
                  {/* Mapa de intensidad de 30 días (rounded-[16px]) */}
                  <div className="p-[16px] rounded-[16px] bg-white/[0.03] border border-white/10 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
                          Matriz de Intensidad Mensual (Últimos 30 Días)
                        </h4>
                        <p className="text-[11px] text-neutral-500">
                          Selecciona cualquier casilla para editar los hábitos de esa fecha
                        </p>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-neutral-400">
                        <span>0%</span>
                        <span className="w-3 h-3 rounded-full bg-white/[0.05] border border-white/10" />
                        <span className="w-3 h-3 rounded-full bg-white/[0.25]" />
                        <span className="w-3 h-3 rounded-full bg-white/[0.6]" />
                        <span className="w-3 h-3 rounded-full bg-white" />
                        <span>100%</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-6 sm:grid-cols-10 gap-2">
                      {analytics.month.dailySeries.map((day) => {
                        const isSelected = day.key === selectedDateKey;
                        return (
                          <button
                            key={day.key}
                            onClick={() => setSelectedDateKey(day.key)}
                            title={`${day.fullLabel}: ${day.completed}/${day.total} (${day.pct}%)`}
                            className={`p-2.5 rounded-[12px] border transition-all flex flex-col items-center justify-center ${getIntensityStyle(
                              day.pct
                            )} ${isSelected ? 'ring-2 ring-white scale-105' : 'hover:scale-105'}`}
                          >
                            <span className="text-[9px] uppercase opacity-75">
                              {day.monthShort}
                            </span>
                            <span className="text-xs font-bold leading-tight mt-0.5">
                              {day.dayNumber}
                            </span>
                            <span className="text-[9px] font-mono mt-0.5 opacity-80">
                              {day.pct}%
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Resumen de métricas de 30 días */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-[16px] rounded-[16px] bg-white/[0.03] border border-white/10">
                      <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">
                        Check-ins en 30D
                      </span>
                      <p className="text-2xl font-bold text-white mt-1">
                        {analytics.month.totalCompleted}
                        <span className="text-xs font-normal text-neutral-500">
                          /{analytics.month.totalPossible}
                        </span>
                      </p>
                    </div>

                    <div className="p-[16px] rounded-[16px] bg-white/[0.03] border border-white/10">
                      <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">
                        Días Perfectos (100%)
                      </span>
                      <p className="text-2xl font-bold text-white mt-1">
                        {analytics.month.perfectDays}{' '}
                        <span className="text-xs font-normal text-neutral-500">días</span>
                      </p>
                    </div>

                    <div className="p-[16px] rounded-[16px] bg-white/[0.03] border border-white/10">
                      <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">
                        Promedio Mensual
                      </span>
                      <p className="text-2xl font-bold text-white mt-1">
                        {analytics.month.overallPct}%
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* ===============================================================
                  VISTA 3: ÚLTIMO AÑO (365 DÍAS - HEATMAP + 12 MESES)
                  =============================================================== */}
              {period === 'year' && (
                <div className="space-y-4">
                  {/* Heatmap Anual de 365 días estilo Apple Health / GitHub en monocromo */}
                  <div className="p-[16px] rounded-[16px] bg-white/[0.03] border border-white/10 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
                          Mapa Anual de Consistencia (365 Días)
                        </h4>
                        <p className="text-[11px] text-neutral-500">
                          Pasa el cursor o toca cualquier día del año para ver su detalle
                        </p>
                      </div>

                      {hoveredDayInfo ? (
                        <div className="px-3 py-1 rounded-full bg-white text-black text-[11px] font-semibold">
                          {hoveredDayInfo.fullLabel}: {hoveredDayInfo.completed}/
                          {hoveredDayInfo.total} ({hoveredDayInfo.pct}%)
                        </div>
                      ) : (
                        <div className="px-3 py-1 rounded-full bg-white/[0.06] text-neutral-300 text-[11px] border border-white/10">
                          {analytics.year.totalCompleted} hábitos completados este año
                        </div>
                      )}
                    </div>

                    {/* Cuadrícula de 53 semanas x 7 días */}
                    <div className="overflow-x-auto pb-2">
                      <div className="grid grid-rows-7 grid-flow-col gap-1 min-w-[640px]">
                        {analytics.year.dailySeries.map((day) => {
                          const isSelected = day.key === selectedDateKey;
                          return (
                            <button
                              key={day.key}
                              onClick={() => setSelectedDateKey(day.key)}
                              onMouseEnter={() => setHoveredDayInfo(day)}
                              onMouseLeave={() => setHoveredDayInfo(null)}
                              className={`w-3 h-3 rounded-[3px] transition-all ${
                                day.pct === 0
                                  ? 'bg-white/[0.05]'
                                  : day.pct < 40
                                  ? 'bg-white/[0.22]'
                                  : day.pct < 75
                                  ? 'bg-white/[0.48]'
                                  : day.pct < 100
                                  ? 'bg-white/[0.75]'
                                  : 'bg-white shadow-[0_0_6px_rgba(255,255,255,0.5)]'
                              } ${isSelected ? 'ring-1 ring-white scale-125' : 'hover:scale-125'}`}
                            />
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Gráfico de Barras Mes a Mes (12 meses) */}
                  <div className="p-[16px] rounded-[16px] bg-white/[0.03] border border-white/10 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
                        Rendimiento Mes a Mes (Últimos 12 Meses)
                      </h4>
                      <span className="text-[11px] text-neutral-400">
                        Mejor racha anual: <strong className="text-white">{analytics.year.bestGlobalStreak} días</strong>
                      </span>
                    </div>

                    <div className="grid grid-cols-12 gap-1.5 items-end h-36 pt-3">
                      {analytics.year.monthlyBars.map((m) => (
                        <div
                          key={m.key}
                          className="h-full flex flex-col items-center justify-end gap-1.5"
                        >
                          <span className="text-[9px] font-mono text-neutral-400">{m.pct}%</span>
                          <div className="w-full h-24 bg-white/[0.04] rounded-full p-0.5 flex items-end border border-white/5">
                            <div
                              style={{ height: `${Math.max(m.pct, 8)}%` }}
                              className={`w-full rounded-full transition-all duration-500 ${
                                m.pct >= 80
                                  ? 'bg-white'
                                  : m.pct >= 65
                                  ? 'bg-neutral-300'
                                  : 'bg-neutral-500'
                              }`}
                            />
                          </div>
                          <span className="text-[10px] uppercase text-neutral-400 font-medium">
                            {m.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Tarjetas resumen del año */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-[16px] rounded-[16px] bg-white/[0.03] border border-white/10">
                      <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">
                        Total Anual
                      </span>
                      <p className="text-xl sm:text-2xl font-bold text-white mt-1">
                        {analytics.year.totalCompleted}
                      </p>
                      <span className="text-[11px] text-neutral-500">hábitos cumplidos</span>
                    </div>

                    <div className="p-[16px] rounded-[16px] bg-white/[0.03] border border-white/10">
                      <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">
                        Mejor Racha (≥80%)
                      </span>
                      <p className="text-xl sm:text-2xl font-bold text-white mt-1">
                        {analytics.year.bestGlobalStreak}d
                      </p>
                      <span className="text-[11px] text-neutral-500">días consecutivos</span>
                    </div>

                    <div className="p-[16px] rounded-[16px] bg-white/[0.03] border border-white/10">
                      <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">
                        Días 100% Perfectos
                      </span>
                      <p className="text-xl sm:text-2xl font-bold text-white mt-1">
                        {analytics.year.perfectDays}
                      </p>
                      <span className="text-[11px] text-neutral-500">de los últimos 365</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* =======================================================================
          MODAL 1: CREAR NUEVO HÁBITO (Cumple p-[20px] rounded-[36px] + inner rounded-[16px])
          ======================================================================= */}
      {showNewHabitModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md p-[20px] rounded-[36px] bg-[#0c0c0c] border border-white/15 shadow-2xl space-y-4">
            <div className="p-[16px] rounded-[16px] bg-white/[0.04] border border-white/10 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase tracking-widest text-neutral-400 block">
                  Configuración
                </span>
                <h3 className="text-base font-semibold text-white">Añadir Nuevo Hábito</h3>
              </div>
              <button
                onClick={() => setShowNewHabitModal(false)}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddHabit} className="p-[16px] rounded-[16px] bg-white/[0.02] border border-white/5 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs text-neutral-300 font-medium block px-1">
                  Nombre del hábito
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Estiramiento matutino 15 min"
                  value={newHabitTitle}
                  onChange={(e) => setNewHabitTitle(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-full bg-white/[0.06] border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-neutral-300 font-medium block px-1">
                  Categoría
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {['Salud Física', 'Mente', 'Enfoque', 'Vitalidad', 'Descanso'].map((cat) => (
                    <button
                      type="button"
                      key={cat}
                      onClick={() => setNewHabitCategory(cat)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
                        newHabitCategory === cat
                          ? 'bg-white text-black font-semibold'
                          : 'bg-white/[0.05] text-neutral-400 hover:text-white border border-white/10'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-neutral-300 font-medium block px-1">
                  Icono
                </label>
                <div className="flex items-center gap-2">
                  {Object.keys(ICON_MAP).map((iconKey) => {
                    const IconComp = ICON_MAP[iconKey];
                    const selected = newHabitIcon === iconKey;
                    return (
                      <button
                        type="button"
                        key={iconKey}
                        onClick={() => setNewHabitIcon(iconKey)}
                        className={`w-10 h-10 rounded-full flex items-center justify-center transition-all border ${
                          selected
                            ? 'bg-white text-black border-white'
                            : 'bg-white/[0.05] text-neutral-400 border-white/10 hover:text-white'
                        }`}
                      >
                        <IconComp className="w-4 h-4" />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewHabitModal(false)}
                  className="px-4 py-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-neutral-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-white text-black hover:bg-neutral-200 text-xs font-semibold"
                >
                  Guardar Hábito
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =======================================================================
          MODAL 2: ESQUEMA SQL PARA SUPABASE (Para cuando el usuario desee conectarlo)
          ======================================================================= */}
      {showSupabaseModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-2xl p-[20px] rounded-[36px] bg-[#0c0c0c] border border-white/15 shadow-2xl space-y-4">
            <div className="p-[16px] rounded-[16px] bg-white/[0.04] border border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center">
                  <Database className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white">
                    Esquema SQL Listo para Supabase
                  </h3>
                  <p className="text-xs text-neutral-400">
                    Copia y pega este script en el SQL Editor de tu proyecto Supabase
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowSupabaseModal(false)}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-[16px] rounded-[16px] bg-black border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-neutral-400">
                  supabase_habits_schema.sql
                </span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
                    setCopiedSql(true);
                    setTimeout(() => setCopiedSql(false), 2000);
                  }}
                  className="px-4 py-1.5 rounded-full bg-white text-black text-xs font-semibold flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedSql ? '¡Copiado!' : 'Copiar SQL'}</span>
                </button>
              </div>
              <pre className="text-xs font-mono text-neutral-300 overflow-x-auto leading-relaxed max-h-72 p-3 rounded-[12px] bg-white/[0.03] border border-white/5">
                {SUPABASE_SCHEMA_SQL}
              </pre>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setShowSupabaseModal(false)}
                className="px-5 py-2 rounded-full bg-white text-black text-xs font-semibold"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}