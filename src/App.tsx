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
  TrendingDown,
  Activity,
  AlertCircle,
  Copy,
  X,
  CheckCircle2,
  Circle,
  Layers,
  Info,
  Loader2,
  LogOut,
  User as UserIcon,
  Sun,
  Moon,
  Zap,
  ArrowUpRight,
  ArrowDownRight,
  Percent,
  CheckCheck
} from 'lucide-react';
import { supabase } from './lib/supabase';
import { AuthView } from './components/AuthView';
import { useTheme } from './lib/use-theme';

// ============================================================================
// UTILIDADES DE FECHAS
// ============================================================================

const formatDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getDaysArray = (numDays: number, refDate = new Date()) => {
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

const ICON_MAP: Record<string, any> = {
  Target,
  Sparkles,
  Dumbbell,
  BookOpen,
  Code2,
  Droplets,
  Brain,
  Activity,
  Zap
};

// Paleta de señales y acentos Memoria Spot UI por categoría
const CATEGORY_STYLES: Record<
  string,
  { bg: string; text: string; border: string; glow: string; dot: string; iconBg: string }
> = {
  'Salud Física': {
    bg: 'bg-emerald-500/10 dark:bg-emerald-500/15',
    text: 'text-emerald-700 dark:text-emerald-300',
    border: 'border-emerald-500/30',
    glow: 'rgba(16, 185, 129, 0.4)',
    dot: 'bg-emerald-500',
    iconBg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
  },
  Mente: {
    bg: 'bg-indigo-500/10 dark:bg-indigo-500/15',
    text: 'text-indigo-700 dark:text-indigo-300',
    border: 'border-indigo-500/30',
    glow: 'rgba(99, 102, 241, 0.4)',
    dot: 'bg-indigo-500',
    iconBg: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
  },
  Enfoque: {
    bg: 'bg-sky-500/10 dark:bg-sky-500/15',
    text: 'text-sky-700 dark:text-sky-300',
    border: 'border-sky-500/30',
    glow: 'rgba(14, 165, 233, 0.4)',
    dot: 'bg-sky-500',
    iconBg: 'bg-sky-500/15 text-sky-600 dark:text-sky-300'
  },
  Vitalidad: {
    bg: 'bg-amber-500/10 dark:bg-amber-500/15',
    text: 'text-amber-700 dark:text-amber-300',
    border: 'border-amber-500/30',
    glow: 'rgba(245, 158, 11, 0.4)',
    dot: 'bg-amber-500',
    iconBg: 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
  },
  Descanso: {
    bg: 'bg-purple-500/10 dark:bg-purple-500/15',
    text: 'text-purple-700 dark:text-purple-300',
    border: 'border-purple-500/30',
    glow: 'rgba(168, 85, 247, 0.4)',
    dot: 'bg-purple-500',
    iconBg: 'bg-purple-500/15 text-purple-600 dark:text-purple-300'
  },
  General: {
    bg: 'bg-slate-500/10 dark:bg-slate-500/15',
    text: 'text-slate-700 dark:text-slate-300',
    border: 'border-slate-500/30',
    glow: 'rgba(148, 163, 184, 0.4)',
    dot: 'bg-slate-500',
    iconBg: 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
  }
};

// ============================================================================
// HELPERS ROBUSTOS PARA SUPABASE (Compatible con o sin columna user_id en BD)
// ============================================================================

async function syncHabitToSupabase(habit: any, userId?: string): Promise<boolean> {
  const payload: any = {
    id: habit.id,
    title: habit.title,
    category: habit.category || 'General',
    icon: habit.icon || 'Target',
    target_rate: habit.targetRate || 0.8
  };

  if (userId) {
    const { error } = await supabase.from('habits').upsert({ ...payload, user_id: userId }, { onConflict: 'id' });
    if (!error) return true;
    if (error.message?.includes('user_id') || error.code === 'PGRST204') {
      const { error: err2 } = await supabase.from('habits').upsert(payload, { onConflict: 'id' });
      return !err2;
    }
    return false;
  } else {
    const { error } = await supabase.from('habits').upsert(payload, { onConflict: 'id' });
    return !error;
  }
}

async function syncLogToSupabase(habitId: string, dateKey: string, completed: boolean, userId?: string): Promise<boolean> {
  const payload: any = {
    habit_id: habitId,
    date_key: dateKey,
    completed
  };

  if (userId) {
    const { error } = await supabase.from('habit_logs').upsert({ ...payload, user_id: userId }, { onConflict: 'habit_id,date_key' });
    if (!error) return true;
    if (error.message?.includes('user_id') || error.code === 'PGRST204') {
      const { error: err2 } = await supabase.from('habit_logs').upsert(payload, { onConflict: 'habit_id,date_key' });
      return !err2;
    }
    return false;
  } else {
    const { error } = await supabase.from('habit_logs').upsert(payload, { onConflict: 'habit_id,date_key' });
    return !error;
  }
}

// ============================================================================
// COMPONENTE: INDICADOR CIRCULAR DE PROGRESO (Memoria Spot UI Ring Gauge)
// ============================================================================
function CircularProgressRing({
  pct,
  size = 110,
  strokeWidth = 10,
  color1 = '#6366f1',
  color2 = '#a855f7'
}: {
  pct: number;
  size?: number;
  strokeWidth?: number;
  color1?: string;
  color2?: string;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="rotate-[-90deg]">
        <defs>
          <linearGradient id="ringGaugeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={color1} />
            <stop offset="100%" stopColor={color2} />
          </linearGradient>
        </defs>
        {/* Track de fondo */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="transparent"
          className="text-black/5 dark:text-white/10"
        />
        {/* Anillo de progreso activo */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="url(#ringGaugeGrad)"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="transparent"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-xl font-black tracking-tight text-neutral-900 dark:text-white font-mono">
          {pct}%
        </span>
        <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          Tasa
        </span>
      </div>
    </div>
  );
}

// ============================================================================
// SCRIPT SQL DE SCHEMA PARA SUPABASE
// ============================================================================
const SUPABASE_SCHEMA_SQL = `-- 1. Tabla de Hábitos
create table if not exists public.habits (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade default auth.uid(),
  title text not null,
  category text default 'General',
  icon text default 'Target',
  target_rate numeric default 0.8,
  created_at timestamptz default now()
);

-- Asegurar columna user_id si la tabla ya existía
alter table public.habits add column if not exists user_id uuid references auth.users(id) on delete cascade default auth.uid();

-- 2. Tabla de Registros Diarios
create table if not exists public.habit_logs (
  id bigint generated by default as identity primary key,
  user_id uuid references auth.users(id) on delete cascade default auth.uid(),
  habit_id text references public.habits(id) on delete cascade,
  date_key text not null,
  completed boolean default false,
  created_at timestamptz default now(),
  unique(habit_id, date_key)
);

-- Asegurar columna user_id si la tabla ya existía
alter table public.habit_logs add column if not exists user_id uuid references auth.users(id) on delete cascade default auth.uid();

-- 3. Habilitar Seguridad por Filas (RLS)
alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;

-- 4. Políticas de acceso: cada usuario gestiona solo sus propios datos
drop policy if exists "Permitir acceso total a hábitos" on public.habits;
drop policy if exists "Permitir acceso total a registros" on public.habit_logs;
drop policy if exists "Usuarios gestionan sus propios hábitos" on public.habits;
drop policy if exists "Usuarios gestionan sus propios registros" on public.habit_logs;

create policy "Usuarios gestionan sus propios hábitos"
  on public.habits for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Usuarios gestionan sus propios registros"
  on public.habit_logs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);`;

// ============================================================================
// COMPONENTE PRINCIPAL
// ============================================================================

export default function App() {
  // Tema (Memoria Spot UI: Pearl Frost / Smoke Glass)
  const { theme, toggleTheme } = useTheme();

  // Estado de Autenticación
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Escuchar sesión de Supabase Auth
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setCurrentUser(session?.user ?? null);
      setAuthLoading(false);
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentUser(session?.user ?? null);
      setAuthLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Carga inmediata de estado desde localStorage (Local-First: nunca se borra al recargar)
  const [habits, setHabits] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('mono_habits_v2') || localStorage.getItem('mono_habits_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error('Error al precargar hábitos locales:', e);
    }
    return [];
  });

  const [logs, setLogs] = useState<Record<string, Record<string, boolean>>>(() => {
    try {
      const saved = localStorage.getItem('mono_habit_logs_v2') || localStorage.getItem('mono_habit_logs_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (e) {
      console.error('Error al precargar logs locales:', e);
    }
    return {};
  });

  // Bandera de sincronización inicial completa para no sobrescribir antes de tiempo
  const [isStorageReady, setIsStorageReady] = useState(false);

  // Fecha seleccionada para el registro diario
  const todayKey = useMemo(() => formatDateKey(new Date()), []);
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  // Período de análisis activo: 'week' | 'month' | 'year'
  const [period, setPeriod] = useState<'week' | 'month' | 'year'>('week');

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
  const [hoveredDayInfo, setHoveredDayInfo] = useState<any>(null);

  // Estado de conexión y sincronización con Supabase
  const [supabaseConnected, setSupabaseConnected] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  // Cargar caché específico del usuario cuando currentUser esté listo
  useEffect(() => {
    if (!currentUser) return;
    try {
      const userHabitsStr = localStorage.getItem(`mono_habits_${currentUser.id}`);
      const userLogsStr = localStorage.getItem(`mono_habit_logs_${currentUser.id}`);
      if (userHabitsStr) {
        const parsed = JSON.parse(userHabitsStr);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setHabits(parsed);
        }
      }
      if (userLogsStr) {
        const parsed = JSON.parse(userLogsStr);
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
          setLogs(parsed);
        }
      }
    } catch (e) {
      console.error('Error cargando caché de usuario:', e);
    } finally {
      setIsStorageReady(true);
    }
  }, [currentUser]);

  // Sincronización con Supabase para el usuario autenticado (Auto-heal bidireccional)
  useEffect(() => {
    if (!currentUser) return;

    let isMounted = true;
    async function syncWithSupabase() {
      setIsSyncing(true);
      try {
        // 1. Obtener hábitos remotos
        const { data: remoteHabits, error: hErr } = await supabase
          .from('habits')
          .select('*')
          .order('created_at', { ascending: true });

        if (hErr) {
          console.info('Aviso Supabase hábitos:', hErr.message);
          if (isMounted) setSupabaseConnected(false);
        } else {
          if (isMounted) setSupabaseConnected(true);
          if (remoteHabits && remoteHabits.length > 0) {
            const loadedHabits = remoteHabits.map((h: any) => ({
              id: h.id,
              title: h.title,
              category: h.category || 'General',
              icon: h.icon || 'Target',
              targetRate: Number(h.target_rate) || 0.8
            }));
            if (isMounted) {
              setHabits(loadedHabits);
              localStorage.setItem(`mono_habits_${currentUser.id}`, JSON.stringify(loadedHabits));
              localStorage.setItem('mono_habits_v2', JSON.stringify(loadedHabits));
            }
          } else {
            // Si la base de datos remota está vacía pero localmente hay hábitos, subirlos
            setHabits((currentLocal) => {
              if (currentLocal.length > 0) {
                currentLocal.forEach((h) => {
                  syncHabitToSupabase(h, currentUser.id);
                });
              }
              return currentLocal;
            });
          }
        }

        // 2. Obtener logs remotos
        const { data: remoteLogs, error: lErr } = await supabase
          .from('habit_logs')
          .select('habit_id, date_key, completed');

        if (!lErr && remoteLogs) {
          if (remoteLogs.length > 0) {
            const mappedLogs: Record<string, Record<string, boolean>> = {};
            remoteLogs.forEach((row: any) => {
              if (!mappedLogs[row.date_key]) {
                mappedLogs[row.date_key] = {};
              }
              mappedLogs[row.date_key][row.habit_id] = row.completed;
            });
            if (isMounted) {
              setLogs((prev) => {
                const merged = { ...prev, ...mappedLogs };
                localStorage.setItem(`mono_habit_logs_${currentUser.id}`, JSON.stringify(merged));
                localStorage.setItem('mono_habit_logs_v2', JSON.stringify(merged));
                return merged;
              });
            }
          } else {
            // Si en remoto no hay logs pero localmente sí, subirlos
            setLogs((currentLogs) => {
              Object.entries(currentLogs).forEach(([dateKey, habitMap]) => {
                Object.entries(habitMap).forEach(([habitId, completed]) => {
                  syncLogToSupabase(habitId, dateKey, completed, currentUser.id);
                });
              });
              return currentLogs;
            });
          }
        }
      } catch (err) {
        console.warn('Error al sincronizar con Supabase:', err);
      } finally {
        if (isMounted) {
          setIsSyncing(false);
          setIsStorageReady(true);
        }
      }
    }

    syncWithSupabase();
    return () => {
      isMounted = false;
    };
  }, [currentUser]);

  // Persistencia local protegida (solo guarda si ya cargó para evitar sobrescribir con vacío)
  useEffect(() => {
    if (!isStorageReady && habits.length === 0) return;
    try {
      if (currentUser?.id) {
        localStorage.setItem(`mono_habits_${currentUser.id}`, JSON.stringify(habits));
      }
      localStorage.setItem('mono_habits_v2', JSON.stringify(habits));
    } catch (e) {
      console.error(e);
    }
  }, [habits, currentUser, isStorageReady]);

  useEffect(() => {
    if (!isStorageReady && Object.keys(logs).length === 0) return;
    try {
      if (currentUser?.id) {
        localStorage.setItem(`mono_habit_logs_${currentUser.id}`, JSON.stringify(logs));
      }
      localStorage.setItem('mono_habit_logs_v2', JSON.stringify(logs));
    } catch (e) {
      console.error(e);
    }
  }, [logs, currentUser, isStorageReady]);

  // Listas de días precalculadas
  const last7Days = useMemo(() => getDaysArray(7), []);
  const last30Days = useMemo(() => getDaysArray(30), []);
  const last365Days = useMemo(() => getDaysArray(365), []);

  // Alternar estado de un hábito en una fecha específica (Persistencia inmediata local + nube)
  const toggleHabit = (habitId: string, dateKey = selectedDateKey) => {
    let nextVal = false;
    setLogs((prev) => {
      const dayRecord = prev[dateKey] || {};
      nextVal = !dayRecord[habitId];
      const updated = {
        ...prev,
        [dateKey]: {
          ...dayRecord,
          [habitId]: nextVal
        }
      };
      try {
        if (currentUser?.id) {
          localStorage.setItem(`mono_habit_logs_${currentUser.id}`, JSON.stringify(updated));
        }
        localStorage.setItem('mono_habit_logs_v2', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });

    syncLogToSupabase(habitId, dateKey, nextVal, currentUser?.id).then((ok) => {
      if (ok) setSupabaseConnected(true);
    });
  };

  // Marcar todos los hábitos del día seleccionado
  const markAllForSelectedDate = () => {
    if (habits.length === 0) return;
    const dayRecord = logs[selectedDateKey] || {};
    const allCompleted = habits.every((h) => dayRecord[h.id]);
    const nextVal = !allCompleted;

    const updatedDay: Record<string, boolean> = {};
    habits.forEach((h) => {
      updatedDay[h.id] = nextVal;
    });

    setLogs((prev) => {
      const updated = {
        ...prev,
        [selectedDateKey]: updatedDay
      };
      try {
        if (currentUser?.id) {
          localStorage.setItem(`mono_habit_logs_${currentUser.id}`, JSON.stringify(updated));
        }
        localStorage.setItem('mono_habit_logs_v2', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });

    habits.forEach((h) => {
      syncLogToSupabase(h.id, selectedDateKey, nextVal, currentUser?.id).then((ok) => {
        if (ok) setSupabaseConnected(true);
      });
    });
  };

  // Crear nuevo hábito (Guardado instantáneo en local + sincronización en segundo plano)
  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitTitle.trim()) return;

    const newHabit = {
      id: `h-${Date.now()}`,
      title: newHabitTitle.trim(),
      category: newHabitCategory.trim() || 'General',
      icon: newHabitIcon,
      targetRate: 0.8
    };

    setHabits((prev) => {
      const updated = [...prev, newHabit];
      try {
        if (currentUser?.id) {
          localStorage.setItem(`mono_habits_${currentUser.id}`, JSON.stringify(updated));
        }
        localStorage.setItem('mono_habits_v2', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });

    setNewHabitTitle('');
    setShowNewHabitModal(false);

    syncHabitToSupabase(newHabit, currentUser?.id).then((ok) => {
      if (ok) setSupabaseConnected(true);
    });
  };

  // Eliminar hábito
  const handleDeleteHabit = (id: string) => {
    setHabits((prev) => {
      const updated = prev.filter((h) => h.id !== id);
      try {
        if (currentUser?.id) {
          localStorage.setItem(`mono_habits_${currentUser.id}`, JSON.stringify(updated));
        }
        localStorage.setItem('mono_habits_v2', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });

    if (analyticsHabitFilter === id) {
      setAnalyticsHabitFilter('all');
    }

    supabase
      .from('habits')
      .delete()
      .eq('id', id)
      .then(({ error }) => {
        if (!error) setSupabaseConnected(true);
      });
  };

  // Calcular racha actual de un hábito individual
  const getHabitStreak = (habitId: string) => {
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 365; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = formatDateKey(d);
      const done = logs[key]?.[habitId];

      if (i === 0 && !done) continue;
      if (done) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  };

  // Calcular porcentaje de cumplimiento para una fecha dada
  const getDayCompletion = (dateKey: string, filterHabitId = 'all') => {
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
    const computeRangeStats = (daysArray: any[]) => {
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
    const monthlyMap: Record<string, any> = {};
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
      .map((m: any) => ({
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

  // Curva Spline suave para la semana (Memoria Spot UI Pure Line Chart)
  const weekSpline = useMemo(() => {
    const series = analytics.week.dailySeries;
    if (!series || series.length === 0) return { pathD: '', points: [] };
    const pts = series.map((d: any, i: number) => {
      const x = 50 + i * 100;
      const y = 145 - (d.pct / 100) * 110;
      return {
        x,
        y,
        pct: d.pct,
        key: d.key,
        dayNameShort: d.dayNameShort,
        dayNumber: d.dayNumber
      };
    });

    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const mx = (p0.x + p1.x) / 2;
      d += ` C ${mx} ${p0.y}, ${mx} ${p1.y}, ${p1.x} ${p1.y}`;
    }

    return { pathD: d, points: pts };
  }, [analytics.week.dailySeries]);

  // Feedback contextual inteligente
  const activeFeedback = useMemo(() => {
    if (habits.length === 0) {
      return {
        headline: 'Panel de Hábitos Listo',
        summary: 'Aún no tienes hábitos registrados. Pulsa en "+ Nuevo Hábito" para crear tu primer hábito y activar el análisis visual.',
        tone: 'neutral',
        best: null,
        weakest: null
      };
    }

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
      summary = `Has mantenido un ${pct}% de cumplimiento durante ${periodName}. Tu sistema de hábitos está consolidado y fluyendo en armonía.`;
      tone = 'high';
    } else if (pct >= 70) {
      headline = 'Ritmo Sólido y Constante';
      summary = `Alcanzaste un ${pct}% de efectividad en ${periodName}. Estás en la zona de crecimiento óptimo; mantén el enfoque diario.`;
      tone = 'medium';
    } else if (pct >= 50) {
      headline = 'Progreso Moderado con Fricción';
      summary = `Completaste el ${pct}% de tus hábitos en ${periodName}. Hay tracción positiva; refuerza tus días con mayor demanda de energía.`;
      tone = 'low';
    } else {
      headline = 'Momento de Inercia Gradual';
      summary = `Tu tasa es del ${pct}% en ${periodName}. Enfócate en completar 1 o 2 hábitos clave al día para consolidar consistencia sin sobrecarga.`;
      tone = 'low';
    }

    return {
      headline,
      summary,
      tone,
      best: currentData.bestHabit,
      weakest: currentData.weakestHabit
    };
  }, [analytics, period, habits.length]);

  // Función de estilo por intensidad con gradientes vibrantes
  const getIntensityStyle = (pct: number) => {
    if (pct === 0)
      return 'bg-black/[0.04] dark:bg-white/[0.04] text-neutral-400 dark:text-neutral-500 border border-black/5 dark:border-white/5';
    if (pct < 40)
      return 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25';
    if (pct < 75)
      return 'bg-indigo-500/35 text-indigo-900 dark:text-indigo-100 border border-indigo-500/40';
    if (pct < 100)
      return 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white font-semibold shadow-[0_0_12px_rgba(99,102,241,0.3)] border border-indigo-400';
    return 'bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 text-white font-bold border border-white/40 shadow-[0_0_18px_rgba(168,85,247,0.45)]';
  };

  // Pantalla de carga mientras se verifica la sesión
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#f1f3f9] dark:bg-[#070709] flex items-center justify-center text-neutral-900 dark:text-white font-sans">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  // Pantalla de Login / Registro si el usuario no ha iniciado sesión
  if (!currentUser) {
    return <AuthView onSuccess={() => {}} />;
  }

  return (
    <div className="min-h-screen bg-[#f1f3f9] dark:bg-[#070709] text-neutral-900 dark:text-white selection:bg-indigo-500 selection:text-white font-sans antialiased pb-20 transition-colors duration-200">
      {/* Iluminación ambiental con acentos sutiles (Memoria Spot UI / Glass) */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-32 left-1/3 -translate-x-1/2 w-[720px] h-[390px] bg-indigo-500/15 dark:bg-indigo-500/10 blur-[140px] rounded-full" />
        <div className="absolute top-1/2 right-10 w-[520px] h-[400px] bg-orange-400/10 dark:bg-orange-500/5 blur-[160px] rounded-full" />
        <div className="absolute bottom-10 left-10 w-[450px] h-[350px] bg-sky-400/10 dark:bg-sky-500/5 blur-[140px] rounded-full" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 space-y-6">
        {/* =====================================================================
            HEADER SUPERIOR CON CONTROLES PILL (rounded-full)
            ===================================================================== */}
        <header className="p-[20px] rounded-[36px] glass flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-[16px] bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 text-white flex items-center justify-center shadow-[0_0_25px_rgba(99,102,241,0.4)] shrink-0">
              <Layers className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <span className="text-[10px] uppercase tracking-[0.22em] text-indigo-600 dark:text-indigo-400 font-bold">
                  HABITS // OS
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20">
                  Memoria Spot UI
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-white mt-0.5">
                Arquitectura de Hábitos & Feedback
              </h1>
            </div>
          </div>

          {/* Botonera superior con Theme Toggle */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Theme Toggle (Light / Dark) */}
            <button
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Cambiar a modo claro (Pearl Frost)' : 'Cambiar a modo oscuro (Smoke Glass)'}
              className="px-3.5 py-2 rounded-full glass hover:bg-black/5 dark:hover:bg-white/10 transition-all flex items-center gap-2 text-xs font-semibold text-neutral-700 dark:text-neutral-200"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span className="hidden sm:inline">Modo Claro</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-indigo-600" />
                  <span className="hidden sm:inline">Modo Oscuro</span>
                </>
              )}
            </button>

            <button
              onClick={() => setShowGeometryGuide((prev) => !prev)}
              className={`px-4 py-2 rounded-full text-xs font-medium transition-all flex items-center gap-2 border ${
                showGeometryGuide
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-black border-transparent'
                  : 'glass text-neutral-700 dark:text-neutral-300'
              }`}
            >
              <Info className="w-3.5 h-3.5" />
              <span>Geometría</span>
            </button>

            <button
              onClick={() => setShowSupabaseModal(true)}
              className={`px-4 py-2 rounded-full text-xs font-medium border transition-all flex items-center gap-2 ${
                supabaseConnected
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                  : 'glass text-neutral-700 dark:text-neutral-300'
              }`}
            >
              {isSyncing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-neutral-400" />
              ) : supabaseConnected ? (
                <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
              ) : (
                <Database className="w-3.5 h-3.5 text-neutral-400" />
              )}
              <span>{supabaseConnected ? 'Supabase Conectado' : 'SQL Supabase'}</span>
            </button>

            {/* Usuario autenticado y Salir */}
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full glass text-xs text-neutral-700 dark:text-neutral-300">
              <UserIcon className="w-3.5 h-3.5 text-indigo-500" />
              <span className="font-mono text-[11px] max-w-[130px] truncate">{currentUser.email}</span>
            </div>

            <button
              onClick={async () => {
                await supabase.auth.signOut();
                setCurrentUser(null);
                setHabits([]);
                setLogs({});
              }}
              title="Cerrar sesión"
              className="px-3.5 py-2 rounded-full text-xs font-medium glass hover:bg-red-500/10 hover:border-red-500/30 text-neutral-600 dark:text-neutral-300 hover:text-red-600 dark:hover:text-red-400 transition-all flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Salir</span>
            </button>

            <button
              onClick={() => setShowNewHabitModal(true)}
              className="px-5 py-2 rounded-full text-xs font-semibold bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 text-white hover:brightness-110 transition-all flex items-center gap-2 shadow-[0_0_20px_rgba(99,102,241,0.35)] active:scale-95"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Nuevo Hábito</span>
            </button>
          </div>
        </header>

        {/* Banner de regla geométrica Memoria Spot UI */}
        {showGeometryGuide && (
          <div className="p-[20px] rounded-[36px] glass-strong border border-indigo-500/20 animate-fadeIn">
            <div className="p-[16px] rounded-[16px] glass border border-black/5 dark:border-white/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-900 dark:text-white">
                  <span>Sistema de Radios Concéntricos Activo</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-500 text-white text-[10px] font-bold">
                    outer r = inner r + padding
                  </span>
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed max-w-3xl">
                  Cada tarjeta principal aplica un padding estricto de <code className="font-mono font-bold text-indigo-600 dark:text-indigo-400">20px</code> (<code className="font-mono">p-[20px]</code>) y esquinas de <code className="font-mono font-bold text-indigo-600 dark:text-indigo-400">36px</code> (<code className="font-mono">rounded-[36px]</code>), mientras que las tarjetas internas usan <code className="font-mono">rounded-[16px]</code> (<code className="font-mono">16px + 20px = 36px</code>). Todos los botones interactivos usan formato píldora (<code className="font-mono">rounded-full</code>).
                </p>
              </div>
              <button
                onClick={() => setShowGeometryGuide(false)}
                className="px-4 py-2 rounded-full glass hover:bg-black/5 dark:hover:bg-white/10 text-xs font-semibold text-neutral-800 dark:text-neutral-200 shrink-0"
              >
                Entendido
              </button>
            </div>
          </div>
        )}

        {/* =====================================================================
            HERO KPI ROW: 3 TARJETAS INSPIRADAS EN LA IMAGEN DE REFERENCIA
            (Tendencia Semanal, Anillo Circular de Progreso 75%, y Racha Activa Naranja)
            ===================================================================== */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* TARJETA 1: RITMO Y TENDENCIA COMPARATIVA */}
          <div className="p-[20px] rounded-[36px] glass flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold tracking-widest text-neutral-500 dark:text-neutral-400">
                Ritmo Semanal
              </span>
              <div
                className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                  analytics.week.delta >= 0
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                    : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30'
                }`}
              >
                {analytics.week.delta >= 0 ? (
                  <>
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>+{analytics.week.delta}% vs sem. previa</span>
                  </>
                ) : (
                  <>
                    <TrendingDown className="w-3.5 h-3.5" />
                    <span>{analytics.week.delta}% vs sem. previa</span>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl sm:text-4xl font-extrabold tracking-tight text-neutral-900 dark:text-white font-mono">
                  {analytics.week.totalCompleted}
                </span>
                <span className="text-sm font-medium text-neutral-500 dark:text-neutral-400">
                  / {analytics.week.totalPossible} completados
                </span>
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-400">
                {analytics.week.perfectDays} de 7 días al 100% de cumplimiento
              </p>
            </div>

            <div className="p-[10px] rounded-[14px] bg-black/5 dark:bg-white/[0.04] border border-black/5 dark:border-white/5 flex items-center justify-between text-xs">
              <span className="text-neutral-500 dark:text-neutral-400 font-medium">Estado del ciclo</span>
              <span className="font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                <Activity className="w-3 h-3" />
                <span>{analytics.week.overallPct >= 70 ? 'Inercia Óptima' : 'En Consolidación'}</span>
              </span>
            </div>
          </div>

          {/* TARJETA 2: GAUGE CIRCULAR 75% ESTILO IMAGEN DE REFERENCIA */}
          <div className="p-[20px] rounded-[36px] glass flex items-center justify-between gap-4">
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold tracking-widest text-neutral-500 dark:text-neutral-400 block">
                Índice de Consistencia
              </span>
              <div>
                <h3 className="text-lg font-bold text-neutral-900 dark:text-white">
                  {analytics[period].overallPct >= 80
                    ? 'Nivel Óptimo'
                    : analytics[period].overallPct >= 50
                    ? 'Progreso Sólido'
                    : 'Construyendo Inercia'}
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Promedio en {period === 'week' ? '7 días' : period === 'month' ? '30 días' : '365 días'}
                </p>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20">
                <Zap className="w-3 h-3" />
                <span>{habits.length} hábitos en seguimiento</span>
              </div>
            </div>

            <CircularProgressRing
              pct={analytics[period].overallPct}
              size={104}
              strokeWidth={9}
              color1="#6366f1"
              color2="#a855f7"
            />
          </div>

          {/* TARJETA 3: RACHA ACTIVA & ENERGÍA (Acento Sunset Coral / Orange) */}
          <div className="p-[20px] rounded-[36px] glass border border-orange-500/25 relative overflow-hidden flex flex-col justify-between space-y-4">
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-orange-500/10 blur-2xl rounded-full pointer-events-none" />

            <div className="flex items-center justify-between relative z-10">
              <span className="text-[10px] uppercase font-bold tracking-widest text-orange-600 dark:text-orange-400">
                Energía & Racha
              </span>
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-[0_0_15px_rgba(249,115,22,0.4)]">
                <Flame className="w-4 h-4 fill-white" />
              </div>
            </div>

            <div className="space-y-1 relative z-10">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl sm:text-4xl font-extrabold tracking-tight text-neutral-900 dark:text-white font-mono">
                  {analytics.year.currentGlobalStreak}
                </span>
                <span className="text-sm font-medium text-neutral-500 dark:text-neutral-400">
                  días seguidos (≥80%)
                </span>
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-400">
                Récord anual histórico: <strong className="text-neutral-900 dark:text-white font-mono">{analytics.year.bestGlobalStreak} días</strong>
              </p>
            </div>

            <div className="p-[10px] rounded-[14px] bg-orange-500/10 border border-orange-500/20 flex items-center justify-between text-xs relative z-10">
              <span className="text-orange-700 dark:text-orange-300 font-medium">Cadena de disciplina</span>
              <span className="font-bold text-orange-600 dark:text-orange-400">
                {analytics.year.currentGlobalStreak > 0 ? '¡Cadena Activa!' : 'Lista para iniciar'}
              </span>
            </div>
          </div>
        </div>

        {/* =====================================================================
            GRID PRINCIPAL: IZQUIERDA (CHECK-IN DIARIO) / DERECHA (ANALYTICS & CHARTS)
            ===================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* COLUMNA IZQUIERDA: REGISTRO DIARIO (5 COLUMNAS EN DESKTOP) */}
          <section className="lg:col-span-5 p-[20px] rounded-[36px] glass space-y-4">
            {/* Encabezado de tarjeta interna (rounded-[16px]) */}
            <div className="p-[16px] rounded-[16px] panel-inner flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase tracking-widest text-neutral-500 dark:text-neutral-400 block font-semibold">
                  Registro Diario
                </span>
                <h2 className="text-lg font-bold capitalize text-neutral-900 dark:text-white mt-0.5">
                  {selectedDateKey === todayKey ? 'Hoy · ' : ''}
                  {selectedDayInfo.fullLabel}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <div className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-extrabold tracking-tight shadow-[0_0_15px_rgba(99,102,241,0.35)]">
                  {selectedDayInfo.completed}/{selectedDayInfo.total} · {selectedDayInfo.pct}%
                </div>
              </div>
            </div>

            {/* Selector rápido de los últimos 7 días (Botones Pill rounded-full) */}
            <div className="p-[12px] rounded-[16px] bg-black/5 dark:bg-white/[0.02] border border-black/5 dark:border-white/5">
              <div className="flex items-center justify-between mb-2 px-1">
                <span className="text-[11px] text-neutral-600 dark:text-neutral-400 font-medium">
                  Selecciona un día para marcar
                </span>
                {selectedDateKey !== todayKey && (
                  <button
                    onClick={() => setSelectedDateKey(todayKey)}
                    className="px-2.5 py-0.5 rounded-full glass hover:bg-black/5 dark:hover:bg-white/10 text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold transition-all"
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
                          ? 'bg-gradient-to-b from-indigo-600 to-violet-600 text-white border-transparent shadow-[0_0_15px_rgba(99,102,241,0.4)] scale-[1.03]'
                          : 'glass hover:bg-black/5 dark:hover:bg-white/10 text-neutral-700 dark:text-neutral-300'
                      }`}
                    >
                      <span
                        className={`text-[9px] uppercase font-bold ${
                          isSelected ? 'text-white/80' : 'text-neutral-500'
                        }`}
                      >
                        {d.dayNameShort.slice(0, 2)}
                      </span>
                      <span className="text-xs font-extrabold mt-0.5 font-mono">{d.dayNumber}</span>
                      <span
                        className={`w-1.5 h-1.5 rounded-full mt-1 ${
                          stat.pct === 100
                            ? isSelected
                              ? 'bg-emerald-300'
                              : 'bg-emerald-500'
                            : stat.pct > 0
                            ? isSelected
                              ? 'bg-amber-300'
                              : 'bg-amber-500'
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
                <div className="p-[28px] rounded-[16px] panel-inner border-dashed text-center space-y-4">
                  <div className="w-12 h-12 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
                    <Target className="w-6 h-6 stroke-[1.8]" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                      Comienza tu sistema de hábitos
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-xs mx-auto leading-relaxed">
                      Aún no tienes hábitos registrados. Crea tu primer hábito diario para comenzar tu racha y sincronizar con Supabase.
                    </p>
                  </div>
                  <button
                    onClick={() => setShowNewHabitModal(true)}
                    className="px-5 py-2.5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:brightness-110 text-xs font-bold inline-flex items-center gap-2 shadow-[0_0_20px_rgba(99,102,241,0.35)] transition-all"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Crear mi primer hábito</span>
                  </button>
                </div>
              ) : (
                habits.map((habit) => {
                  const IconComponent = ICON_MAP[habit.icon] || Target;
                  const isDone = Boolean(logs[selectedDateKey]?.[habit.id]);
                  const streak = getHabitStreak(habit.id);
                  const catStyle = CATEGORY_STYLES[habit.category] || CATEGORY_STYLES['General'];

                  return (
                    <div
                      key={habit.id}
                      className={`p-[16px] rounded-[16px] transition-all border ${
                        isDone
                          ? 'glass-strong border-indigo-500/30 shadow-[0_4px_24px_rgba(99,102,241,0.08)]'
                          : 'panel-inner hover:border-black/15 dark:hover:border-white/15'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0 transition-all ${
                              isDone
                                ? 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-[0_0_12px_rgba(99,102,241,0.35)]'
                                : catStyle.iconBg
                            }`}
                          >
                            <IconComponent className="w-5 h-5" />
                          </div>

                          <div className="min-w-0">
                            <h3
                              className={`text-sm font-semibold truncate transition-all ${
                                isDone
                                  ? 'text-neutral-900 dark:text-white line-through opacity-85'
                                  : 'text-neutral-900 dark:text-neutral-100'
                              }`}
                            >
                              {habit.title}
                            </h3>

                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${catStyle.bg} ${catStyle.text} ${catStyle.border} flex items-center gap-1`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${catStyle.dot}`} />
                                <span>{habit.category}</span>
                              </span>

                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-orange-600 dark:text-orange-400 bg-orange-500/10 px-2 py-0.5 rounded-full border border-orange-500/20">
                                <Flame className="w-3 h-3 fill-orange-500 text-orange-500" />
                                <span>{streak}d racha</span>
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Botón Píldora Principal (rounded-full) */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => toggleHabit(habit.id, selectedDateKey)}
                            className={`px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                              isDone
                                ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-[0_0_16px_rgba(16,185,129,0.35)]'
                                : 'glass hover:border-indigo-500/40 text-neutral-700 dark:text-neutral-200'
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
                            className="p-2 rounded-full text-neutral-400 hover:text-red-500 hover:bg-red-500/10 transition-all"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Mini historial de los últimos 7 días dentro de la tarjeta del hábito */}
                      <div className="mt-3 pt-2.5 border-t border-black/5 dark:border-white/5 flex items-center justify-between">
                        <span className="text-[10px] text-neutral-500 uppercase tracking-wider font-semibold">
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
                                className={`h-5 px-2 rounded-full text-[10px] font-bold transition-all flex items-center gap-1 ${
                                  doneOnDay
                                    ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-[0_0_8px_rgba(99,102,241,0.35)]'
                                    : 'bg-black/5 dark:bg-white/[0.05] text-neutral-400 hover:bg-black/10 dark:hover:bg-white/10'
                                } ${isCurrentDay ? 'ring-1.5 ring-indigo-500' : ''}`}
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

            {/* Pie de tarjeta de check-in: Marcar todos / Añadir hábito */}
            <div className="p-[14px] rounded-[16px] panel-inner flex items-center justify-between gap-2">
              <button
                onClick={markAllForSelectedDate}
                className="px-4 py-2 rounded-full glass hover:bg-black/5 dark:hover:bg-white/10 text-xs font-semibold text-neutral-800 dark:text-neutral-200 transition-all flex items-center gap-1.5"
              >
                <CheckCheck className="w-3.5 h-3.5 text-indigo-500" />
                <span>
                  {selectedDayInfo.pct === 100 ? 'Desmarcar día' : 'Marcar todos hoy'}
                </span>
              </button>

              <button
                onClick={() => setShowNewHabitModal(true)}
                className="px-4 py-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:brightness-110 text-xs font-bold transition-all flex items-center gap-1.5 shadow-[0_0_14px_rgba(99,102,241,0.3)]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Añadir hábito</span>
              </button>
            </div>
          </section>

          {/* =====================================================================
              COLUMNA DERECHA: ANALÍTICAS Y EVOLUCIÓN (SEMANA / MES / AÑO)
              ===================================================================== */}
          <section className="lg:col-span-7 space-y-6">
            {/* Tarjeta Principal de Analíticas: p-[20px] rounded-[36px] */}
            <div className="p-[20px] rounded-[36px] glass space-y-4">
              {/* Barra superior: Selector Segmentado Semana / Mes / Año (rounded-full) */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] uppercase tracking-widest text-neutral-500 dark:text-neutral-400 block font-bold">
                    Diagnóstico de Constancia
                  </span>
                  <h2 className="text-lg font-bold text-neutral-900 dark:text-white">
                    Rendimiento y Evolución Visual
                  </h2>
                </div>

                {/* Segmented Pill Control (rounded-full con p-[4px]) */}
                <div className="p-[4px] rounded-full bg-black/5 dark:bg-black/60 border border-black/5 dark:border-white/10 inline-flex items-center self-start sm:self-auto">
                  {[
                    { id: 'week', label: 'Semana (7D)' },
                    { id: 'month', label: 'Mes (30D)' },
                    { id: 'year', label: 'Año (365D)' }
                  ].map((tab) => {
                    const active = period === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setPeriod(tab.id as any)}
                        className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                          active
                            ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-[0_0_14px_rgba(99,102,241,0.35)]'
                            : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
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
                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-semibold shrink-0 transition-all border ${
                    analyticsHabitFilter === 'all'
                      ? 'bg-indigo-600 text-white border-transparent shadow-[0_0_12px_rgba(99,102,241,0.3)]'
                      : 'glass text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  Todos los hábitos ({habits.length})
                </button>
                {habits.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => setAnalyticsHabitFilter(h.id)}
                    className={`px-3.5 py-1.5 rounded-full text-[11px] font-semibold shrink-0 transition-all border ${
                      analyticsHabitFilter === h.id
                        ? 'bg-indigo-600 text-white border-transparent shadow-[0_0_12px_rgba(99,102,241,0.3)]'
                        : 'glass text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                    }`}
                  >
                    {h.title}
                  </button>
                ))}
              </div>

              {/* Tarjeta de Feedback Inteligente (Inner card rounded-[16px]) */}
              <div className="p-[16px] rounded-[16px] panel-inner space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(99,102,241,0.3)]">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400 block font-semibold">
                        Feedback Automático ·{' '}
                        {period === 'week'
                          ? 'Últimos 7 días'
                          : period === 'month'
                          ? 'Últimos 30 días'
                          : 'Últimos 365 días'}
                      </span>
                      <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                        {activeFeedback.headline}
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    {period === 'week' && (
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold border ${
                          analytics.week.delta >= 0
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
                        }`}
                      >
                        {analytics.week.delta >= 0
                          ? `+${analytics.week.delta}% vs. sem. previa`
                          : `${analytics.week.delta}% vs. sem. previa`}
                      </span>
                    )}
                    <span className="px-3.5 py-1 rounded-full text-xs font-extrabold bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-[0_0_12px_rgba(99,102,241,0.3)]">
                      {analytics[period].overallPct}% global
                    </span>
                  </div>
                </div>

                <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {activeFeedback.summary}
                </p>

                {/* Mejor hábito vs Hábito a reforzar */}
                {activeFeedback.best && activeFeedback.weakest && habits.length > 1 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <div className="p-[12px] rounded-[12px] bg-black/5 dark:bg-black/30 border border-emerald-500/20 flex items-center justify-between">
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                          <Award className="w-3 h-3" /> Hábito más fuerte
                        </span>
                        <p className="text-xs font-semibold text-neutral-900 dark:text-white truncate mt-0.5">
                          {activeFeedback.best.title}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-extrabold shrink-0 border border-emerald-500/30">
                        {activeFeedback.best.pct}%
                      </span>
                    </div>

                    <div className="p-[12px] rounded-[12px] bg-black/5 dark:bg-black/30 border border-amber-500/20 flex items-center justify-between">
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase tracking-wider text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" /> Requiere atención
                        </span>
                        <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-200 truncate mt-0.5">
                          {activeFeedback.weakest.title}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-extrabold shrink-0 border border-amber-500/30">
                        {activeFeedback.weakest.pct}%
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* ===============================================================
                  VISTA 1: ÚLTIMA SEMANA (7 DÍAS) - EL GRÁFICO REDISEÑADO CON COLORES
                  =============================================================== */}
              {period === 'week' && (
                <div className="space-y-4">
                  {/* Gráfico de línea pura de los últimos 7 días (Sin barras ni relleno) */}
                  <div className="p-[20px] rounded-[24px] panel-inner relative overflow-hidden space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 relative z-10">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-extrabold uppercase tracking-wider text-neutral-900 dark:text-neutral-200">
                            Evolución Diaria (Últimos 7 Días)
                          </h4>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                            Línea Pura
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                          Haz clic en cualquier punto para inspeccionar o editar ese día
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-full glass text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 self-start sm:self-auto">
                        {analytics.week.perfectDays} de 7 días al 100%
                      </span>
                    </div>

                    {/* Contenedor del Gráfico: SOLO LA LÍNEA Y PUNTOS INTERACTIVOS */}
                    <div className="relative pt-4 pb-2">
                      <div className="relative w-full h-44 sm:h-52">
                        <svg
                          className="w-full h-full overflow-visible"
                          viewBox="0 0 700 180"
                          preserveAspectRatio="none"
                        >
                          <defs>
                            {/* Gradiente vibrante para la línea */}
                            <linearGradient id="pureLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                              <stop offset="0%" stopColor="#6366f1" />
                              <stop offset="50%" stopColor="#8b5cf6" />
                              <stop offset="100%" stopColor="#ec4899" />
                            </linearGradient>

                            {/* Resplandor sutil para la línea */}
                            <filter id="glowLine" x="-20%" y="-20%" width="140%" height="140%">
                              <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#8b5cf6" floodOpacity="0.5" />
                            </filter>
                          </defs>

                          {/* Líneas guía horizontales de referencia (100%, 50%, 0%) */}
                          <line x1="30" y1="35" x2="670" y2="35" stroke="currentColor" strokeDasharray="4 4" className="text-black/10 dark:text-white/10" strokeWidth="1" />
                          <line x1="30" y1="90" x2="670" y2="90" stroke="currentColor" strokeDasharray="4 4" className="text-black/5 dark:text-white/5" strokeWidth="1" />
                          <line x1="30" y1="145" x2="670" y2="145" stroke="currentColor" strokeDasharray="4 4" className="text-black/10 dark:text-white/10" strokeWidth="1" />

                          {/* Etiquetas de escala en la izquierda */}
                          <text x="24" y="38" textAnchor="end" fontSize="9" fontWeight="bold" fill="currentColor" className="text-neutral-400 font-mono">100%</text>
                          <text x="24" y="93" textAnchor="end" fontSize="9" fontWeight="bold" fill="currentColor" className="text-neutral-400 font-mono">50%</text>
                          <text x="24" y="148" textAnchor="end" fontSize="9" fontWeight="bold" fill="currentColor" className="text-neutral-400 font-mono">0%</text>

                          {/* Líneas guía verticales sutiles por día */}
                          {weekSpline.points.map((p: any) => {
                            const isSelected = p.key === selectedDateKey;
                            return (
                              <line
                                key={`vline-${p.key}`}
                                x1={p.x}
                                y1="35"
                                x2={p.x}
                                y2="145"
                                stroke="currentColor"
                                strokeDasharray="2 3"
                                className={isSelected ? 'text-indigo-500/50' : 'text-black/5 dark:text-white/5'}
                                strokeWidth={isSelected ? 1.5 : 1}
                              />
                            );
                          })}

                          {/* SOLO LA LÍNEA (Sin barras ni relleno) */}
                          {weekSpline.pathD && (
                            <path
                              d={weekSpline.pathD}
                              fill="none"
                              stroke="url(#pureLineGrad)"
                              strokeWidth="3.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              filter="url(#glowLine)"
                            />
                          )}

                          {/* Nodos de datos en cada día (Puntos interactivos con chip de porcentaje) */}
                          {weekSpline.points.map((p: any) => {
                            const isSelected = p.key === selectedDateKey;

                            const chipFill = isSelected
                              ? '#6366f1'
                              : p.pct === 100
                              ? '#10b981'
                              : p.pct >= 60
                              ? '#6366f1'
                              : p.pct > 0
                              ? '#f59e0b'
                              : 'rgba(100, 116, 139, 0.4)';

                            return (
                              <g
                                key={p.key}
                                onClick={() => setSelectedDateKey(p.key)}
                                className="cursor-pointer group select-none"
                              >
                                {/* Zona táctil ampliada */}
                                <circle cx={p.x} cy={p.y} r="22" fill="transparent" />

                                {/* Halo y punto central */}
                                {isSelected ? (
                                  <>
                                    <circle cx={p.x} cy={p.y} r="14" fill="#6366f1" opacity="0.25" className="animate-pulse" />
                                    <circle cx={p.x} cy={p.y} r="8" fill="#6366f1" />
                                    <circle cx={p.x} cy={p.y} r="3.5" fill="#ffffff" />
                                  </>
                                ) : (
                                  <>
                                    <circle
                                      cx={p.x}
                                      cy={p.y}
                                      r="11"
                                      fill="transparent"
                                      className="group-hover:fill-indigo-500/20 transition-all"
                                    />
                                    <circle
                                      cx={p.x}
                                      cy={p.y}
                                      r="6"
                                      fill="currentColor"
                                      stroke="#8b5cf6"
                                      strokeWidth="2.5"
                                      className="text-white dark:text-[#121218] group-hover:stroke-indigo-400 group-hover:scale-125 transition-all origin-center"
                                    />
                                    <circle cx={p.x} cy={p.y} r="2" fill="#8b5cf6" />
                                  </>
                                )}

                                {/* Chip flotante con el porcentaje exacto sobre el punto */}
                                <g transform={`translate(${p.x}, ${p.y <= 55 ? p.y + 24 : p.y - 18})`}>
                                  <rect
                                    x="-20"
                                    y="-11"
                                    width="40"
                                    height="20"
                                    rx="10"
                                    fill={chipFill}
                                    stroke={isSelected ? '#ffffff' : 'rgba(255,255,255,0.25)'}
                                    strokeWidth={isSelected ? 1.5 : 1}
                                    className="transition-all shadow-sm"
                                  />
                                  <text
                                    x="0"
                                    y="3"
                                    textAnchor="middle"
                                    dominantBaseline="middle"
                                    fill="#ffffff"
                                    fontSize="10"
                                    fontWeight="bold"
                                    fontFamily="monospace"
                                  >
                                    {p.pct}%
                                  </text>
                                </g>
                              </g>
                            );
                          })}
                        </svg>
                      </div>

                      {/* Botones Píldora de los 7 Días alineados debajo */}
                      <div className="grid grid-cols-7 gap-2 pt-3">
                        {analytics.week.dailySeries.map((day) => {
                          const isSelected = day.key === selectedDateKey;
                          const isToday = day.key === todayKey;

                          return (
                            <button
                              key={day.key}
                              onClick={() => setSelectedDateKey(day.key)}
                              className={`py-2 px-1 rounded-full text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                                isSelected
                                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-[0_0_14px_rgba(99,102,241,0.4)] scale-105'
                                  : 'glass hover:bg-black/5 dark:hover:bg-white/10 text-neutral-600 dark:text-neutral-400'
                              }`}
                            >
                              <span>{day.dayNameShort.slice(0, 2).toUpperCase()}</span>
                              <span>{day.dayNumber}</span>
                              {isToday && (
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Desglose comparativo por hábito en la semana */}
                  <div className="p-[16px] rounded-[16px] panel-inner space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-neutral-900 dark:text-neutral-200">
                        Cumplimiento Semanal por Hábito
                      </h4>
                      <span className="text-[11px] text-neutral-500 dark:text-neutral-400 font-medium">
                        Comparativa de efectividad
                      </span>
                    </div>

                    <div className="space-y-3">
                      {analytics.week.habitBreakdown.map((h) => {
                        const catStyle = CATEGORY_STYLES[h.category] || CATEGORY_STYLES['General'];
                        const isHigh = h.pct >= 70;
                        const barGrad = isHigh
                          ? 'bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500'
                          : 'bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500';

                        return (
                          <div key={h.id} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${catStyle.bg} ${catStyle.text} ${catStyle.border}`}
                                >
                                  {h.category}
                                </span>
                                <span className="font-semibold text-neutral-800 dark:text-neutral-200 truncate">
                                  {h.title}
                                </span>
                              </div>
                              <span className="font-mono text-neutral-500 dark:text-neutral-400 shrink-0 text-[11px]">
                                {h.doneCount}/7 días ·{' '}
                                <strong
                                  className={`font-bold ${
                                    isHigh ? 'text-indigo-600 dark:text-indigo-400' : 'text-orange-600 dark:text-orange-400'
                                  }`}
                                >
                                  {h.pct}%
                                </strong>
                              </span>
                            </div>

                            {/* Barra de progreso de dos tonos con track estilizado */}
                            <div className="w-full h-2.5 rounded-full bg-black/5 dark:bg-white/[0.06] overflow-hidden p-0.5 border border-black/5 dark:border-white/5">
                              <div
                                style={{ width: `${Math.max(h.pct, 4)}%` }}
                                className={`h-full rounded-full transition-all duration-700 ease-out ${barGrad}`}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* ===============================================================
                  VISTA 2: ÚLTIMO MES (30 DÍAS)
                  =============================================================== */}
              {period === 'month' && (
                <div className="space-y-4">
                  {/* Matriz de intensidad de 30 días con gradientes */}
                  <div className="p-[16px] rounded-[16px] panel-inner space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-neutral-900 dark:text-neutral-200">
                          Matriz de Intensidad Mensual (Últimos 30 Días)
                        </h4>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                          Selecciona cualquier casilla para editar los hábitos de esa fecha
                        </p>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                        <span>0%</span>
                        <span className="w-3 h-3 rounded-full bg-black/5 dark:bg-white/[0.05] border border-black/5 dark:border-white/10" />
                        <span className="w-3 h-3 rounded-full bg-indigo-500/25" />
                        <span className="w-3 h-3 rounded-full bg-indigo-500/60" />
                        <span className="w-3 h-3 rounded-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500" />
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
                            )} ${isSelected ? 'ring-2 ring-indigo-500 scale-105 shadow-md' : 'hover:scale-105'}`}
                          >
                            <span className="text-[9px] uppercase opacity-75 font-bold">
                              {day.monthShort}
                            </span>
                            <span className="text-xs font-extrabold leading-tight mt-0.5 font-mono">
                              {day.dayNumber}
                            </span>
                            <span className="text-[9px] font-mono mt-0.5 opacity-85 font-semibold">
                              {day.pct}%
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Resumen de métricas de 30 días */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-[16px] rounded-[16px] panel-inner">
                      <span className="text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400 block font-bold">
                        Check-ins en 30D
                      </span>
                      <p className="text-2xl font-black text-neutral-900 dark:text-white mt-1 font-mono">
                        {analytics.month.totalCompleted}
                        <span className="text-xs font-normal text-neutral-500 dark:text-neutral-400">
                          /{analytics.month.totalPossible}
                        </span>
                      </p>
                    </div>

                    <div className="p-[16px] rounded-[16px] panel-inner">
                      <span className="text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400 block font-bold">
                        Días Perfectos (100%)
                      </span>
                      <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 font-mono">
                        {analytics.month.perfectDays}{' '}
                        <span className="text-xs font-normal text-neutral-500">días</span>
                      </p>
                    </div>

                    <div className="p-[16px] rounded-[16px] panel-inner">
                      <span className="text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400 block font-bold">
                        Promedio Mensual
                      </span>
                      <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1 font-mono">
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
                  {/* Heatmap Anual de 365 días en paleta indigo y violeta */}
                  <div className="p-[16px] rounded-[16px] panel-inner space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-neutral-900 dark:text-neutral-200">
                          Mapa Anual de Consistencia (365 Días)
                        </h4>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                          Pasa el cursor o toca cualquier día del año para ver su detalle
                        </p>
                      </div>

                      {hoveredDayInfo ? (
                        <div className="px-3 py-1 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-[11px] font-bold shadow-sm">
                          {hoveredDayInfo.fullLabel}: {hoveredDayInfo.completed}/
                          {hoveredDayInfo.total} ({hoveredDayInfo.pct}%)
                        </div>
                      ) : (
                        <div className="px-3 py-1 rounded-full glass text-neutral-700 dark:text-neutral-300 text-[11px] font-semibold">
                          {analytics.year.totalCompleted} hábitos cumplidos este año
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
                                  ? 'bg-black/5 dark:bg-white/[0.05]'
                                  : day.pct < 40
                                  ? 'bg-indigo-500/25'
                                  : day.pct < 75
                                  ? 'bg-indigo-500/55'
                                  : day.pct < 100
                                  ? 'bg-indigo-500/85'
                                  : 'bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 shadow-[0_0_6px_rgba(168,85,247,0.5)]'
                              } ${isSelected ? 'ring-1.5 ring-indigo-500 scale-125' : 'hover:scale-125'}`}
                            />
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Gráfico de Barras Mes a Mes (12 meses con gradiente dual) */}
                  <div className="p-[16px] rounded-[16px] panel-inner space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-neutral-900 dark:text-neutral-200">
                        Rendimiento Mes a Mes (Últimos 12 Meses)
                      </h4>
                      <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Mejor racha anual: <strong className="text-indigo-600 dark:text-indigo-400 font-mono">{analytics.year.bestGlobalStreak} días</strong>
                      </span>
                    </div>

                    <div className="grid grid-cols-12 gap-1.5 items-end h-36 pt-3">
                      {analytics.year.monthlyBars.map((m) => (
                        <div
                          key={m.key}
                          className="h-full flex flex-col items-center justify-end gap-1.5"
                        >
                          <span className="text-[9px] font-mono text-neutral-500 dark:text-neutral-400 font-bold">{m.pct}%</span>
                          <div className="w-full h-24 bg-black/5 dark:bg-white/[0.04] rounded-full p-0.5 flex items-end border border-black/5 dark:border-white/5">
                            <div
                              style={{ height: `${Math.max(m.pct, 8)}%` }}
                              className={`w-full rounded-full transition-all duration-700 ${
                                m.pct >= 80
                                  ? 'bg-gradient-to-t from-indigo-600 to-purple-500'
                                  : m.pct >= 50
                                  ? 'bg-gradient-to-t from-blue-500 to-indigo-500'
                                  : 'bg-gradient-to-t from-amber-500 to-orange-500'
                              }`}
                            />
                          </div>
                          <span className="text-[10px] uppercase text-neutral-600 dark:text-neutral-400 font-bold">
                            {m.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Tarjetas resumen del año */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-[16px] rounded-[16px] panel-inner">
                      <span className="text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400 block font-bold">
                        Total Anual
                      </span>
                      <p className="text-xl sm:text-2xl font-black text-neutral-900 dark:text-white mt-1 font-mono">
                        {analytics.year.totalCompleted}
                      </p>
                      <span className="text-[11px] text-neutral-500">hábitos cumplidos</span>
                    </div>

                    <div className="p-[16px] rounded-[16px] panel-inner">
                      <span className="text-[10px] uppercase tracking-wider text-orange-600 dark:text-orange-400 block font-bold">
                        Mejor Racha (≥80%)
                      </span>
                      <p className="text-xl sm:text-2xl font-black text-orange-600 dark:text-orange-400 mt-1 font-mono">
                        {analytics.year.bestGlobalStreak}d
                      </p>
                      <span className="text-[11px] text-neutral-500">días consecutivos</span>
                    </div>

                    <div className="p-[16px] rounded-[16px] panel-inner">
                      <span className="text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block font-bold">
                        Días 100% Perfectos
                      </span>
                      <p className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 font-mono">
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
          MODAL 1: CREAR NUEVO HÁBITO (p-[20px] rounded-[36px] + inner rounded-[16px])
          ======================================================================= */}
      {showNewHabitModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md p-[20px] rounded-[36px] glass-strong shadow-2xl space-y-4">
            <div className="p-[16px] rounded-[16px] panel-inner flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase tracking-widest text-indigo-600 dark:text-indigo-400 block font-bold">
                  Configuración
                </span>
                <h3 className="text-base font-bold text-neutral-900 dark:text-white">Añadir Nuevo Hábito</h3>
              </div>
              <button
                onClick={() => setShowNewHabitModal(false)}
                className="p-2 rounded-full glass hover:bg-black/5 dark:hover:bg-white/10 text-neutral-700 dark:text-neutral-300 transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddHabit} className="p-[16px] rounded-[16px] panel-inner space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs text-neutral-700 dark:text-neutral-300 font-semibold block px-1">
                  Nombre del hábito
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Meditación matutina 15 min"
                  value={newHabitTitle}
                  onChange={(e) => setNewHabitTitle(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-full bg-black/5 dark:bg-white/[0.06] border border-black/10 dark:border-white/15 text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-neutral-700 dark:text-neutral-300 font-semibold block px-1">
                  Categoría
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {['Salud Física', 'Mente', 'Enfoque', 'Vitalidad', 'Descanso'].map((cat) => {
                    const style = CATEGORY_STYLES[cat];
                    const selected = newHabitCategory === cat;
                    return (
                      <button
                        type="button"
                        key={cat}
                        onClick={() => setNewHabitCategory(cat)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border ${
                          selected
                            ? `${style.bg} ${style.text} ${style.border} ring-2 ring-indigo-500/40 shadow-sm`
                            : 'glass text-neutral-600 dark:text-neutral-400'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-neutral-700 dark:text-neutral-300 font-semibold block px-1">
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
                            ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-transparent shadow-[0_0_12px_rgba(99,102,241,0.35)]'
                            : 'glass text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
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
                  className="px-4 py-2.5 rounded-full glass hover:bg-black/5 dark:hover:bg-white/10 text-xs font-semibold text-neutral-700 dark:text-neutral-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:brightness-110 text-xs font-bold shadow-[0_0_15px_rgba(99,102,241,0.35)]"
                >
                  Guardar Hábito
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =======================================================================
          MODAL 2: ESQUEMA SQL PARA SUPABASE
          ======================================================================= */}
      {showSupabaseModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-2xl p-[20px] rounded-[36px] glass-strong shadow-2xl space-y-4">
            <div className="p-[16px] rounded-[16px] panel-inner flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm">
                  <Database className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-neutral-900 dark:text-white">
                    Esquema SQL Listo para Supabase
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Copia y pega este script en el SQL Editor de tu proyecto Supabase
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowSupabaseModal(false)}
                className="p-2 rounded-full glass hover:bg-black/5 dark:hover:bg-white/10 text-neutral-700 dark:text-neutral-300 transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-[16px] rounded-[16px] bg-black/80 dark:bg-black border border-black/10 dark:border-white/10 space-y-3">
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
                  className="px-4 py-1.5 rounded-full bg-white text-black text-xs font-bold flex items-center gap-1.5 shadow-sm hover:bg-neutral-200 transition-all"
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
                className="px-5 py-2 rounded-full glass hover:bg-black/5 dark:hover:bg-white/10 text-xs font-bold text-neutral-800 dark:text-neutral-200"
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
