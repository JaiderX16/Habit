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
  CheckCheck
} from 'lucide-react';
import { supabase } from './lib/supabase';
import { AuthView } from './components/AuthView';
import { useTheme } from './lib/use-theme';

// ============================================================================
// PALETA OFICIAL (Apple / SwiftUI System Palette + Custom #1a7bfa)
// ============================================================================
const PALETTE = {
  accent: '#1a7bfa',
  red: { light: '#FF383C', dark: '#FF4245' },
  orange: { light: '#FF8D28', dark: '#FF9230' },
  yellow: { light: '#FFCC00', dark: '#FFD600' },
  green: { light: '#34C759', dark: '#30D158' },
  mint: { light: '#00C8B3', dark: '#00DAC3' },
  teal: { light: '#00C3D0', dark: '#00D2E0' },
  cyan: { light: '#00C0E8', dark: '#3CD3FE' },
  blue: { light: '#0088FF', dark: '#0091FF', custom: '#1a7bfa' },
  indigo: { light: '#6155F5', dark: '#6D7CFF' },
  purple: { light: '#CB30E0', dark: '#DB34F2' },
  pink: { light: '#FF2D55', dark: '#FF375F' },
  brown: { light: '#AC7F5E', dark: '#B78A66' }
};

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

// Categorías mapeadas con la paleta estricta del usuario
const CATEGORY_STYLES: Record<
  string,
  { bg: string; text: string; border: string; dot: string; iconBg: string; hex: string }
> = {
  'Salud Física': {
    bg: 'bg-[#34C759]/10 dark:bg-[#30D158]/15',
    text: 'text-[#1e7e34] dark:text-[#30D158]',
    border: 'border-[#34C759]/30 dark:border-[#30D158]/30',
    dot: 'bg-[#34C759] dark:bg-[#30D158]',
    iconBg: 'bg-[#34C759]/15 text-[#1e7e34] dark:text-[#30D158]',
    hex: '#34C759'
  },
  Mente: {
    bg: 'bg-[#6155F5]/10 dark:bg-[#6D7CFF]/15',
    text: 'text-[#4e42e0] dark:text-[#6D7CFF]',
    border: 'border-[#6155F5]/30 dark:border-[#6D7CFF]/30',
    dot: 'bg-[#6155F5] dark:bg-[#6D7CFF]',
    iconBg: 'bg-[#6155F5]/15 text-[#4e42e0] dark:text-[#6D7CFF]',
    hex: '#6155F5'
  },
  Enfoque: {
    bg: 'bg-[#1a7bfa]/10 dark:bg-[#0091FF]/15',
    text: 'text-[#1565c0] dark:text-[#0091FF]',
    border: 'border-[#1a7bfa]/30 dark:border-[#0091FF]/30',
    dot: 'bg-[#1a7bfa] dark:bg-[#0091FF]',
    iconBg: 'bg-[#1a7bfa]/15 text-[#1565c0] dark:text-[#0091FF]',
    hex: '#1a7bfa'
  },
  Vitalidad: {
    bg: 'bg-[#FF8D28]/10 dark:bg-[#FF9230]/15',
    text: 'text-[#c55300] dark:text-[#FF9230]',
    border: 'border-[#FF8D28]/30 dark:border-[#FF9230]/30',
    dot: 'bg-[#FF8D28] dark:bg-[#FF9230]',
    iconBg: 'bg-[#FF8D28]/15 text-[#c55300] dark:text-[#FF9230]',
    hex: '#FF8D28'
  },
  Descanso: {
    bg: 'bg-[#CB30E0]/10 dark:bg-[#DB34F2]/15',
    text: 'text-[#991ea8] dark:text-[#DB34F2]',
    border: 'border-[#CB30E0]/30 dark:border-[#DB34F2]/30',
    dot: 'bg-[#CB30E0] dark:bg-[#DB34F2]',
    iconBg: 'bg-[#CB30E0]/15 text-[#991ea8] dark:text-[#DB34F2]',
    hex: '#CB30E0'
  },
  General: {
    bg: 'bg-[#00C3D0]/10 dark:bg-[#00D2E0]/15',
    text: 'text-[#008198] dark:text-[#00D2E0]',
    border: 'border-[#00C3D0]/30 dark:border-[#00D2E0]/30',
    dot: 'bg-[#00C3D0] dark:bg-[#00D2E0]',
    iconBg: 'bg-[#00C3D0]/15 text-[#008198] dark:text-[#00D2E0]',
    hex: '#00C3D0'
  }
};

// ============================================================================
// HELPERS SUPABASE (Local-First + Nube)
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
// COMPONENTE: INDICADOR CIRCULAR (Sin neón, con color de sistema #1a7bfa)
// ============================================================================
function CircularProgressRing({
  pct,
  size = 104,
  strokeWidth = 8,
  strokeColor = '#1a7bfa'
}: {
  pct: number;
  size?: number;
  strokeWidth?: number;
  strokeColor?: string;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="rotate-[-90deg]">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="transparent"
          className="text-black/[0.08] dark:text-white/[0.12]"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="transparent"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-xl font-bold tracking-tight text-neutral-900 dark:text-white font-mono tabular-nums">
          {pct}%
        </span>
        <span className="text-[9px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-white/60">
          Tasa
        </span>
      </div>
    </div>
  );
}

// ============================================================================
// ESQUEMA SQL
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

alter table public.habit_logs add column if not exists user_id uuid references auth.users(id) on delete cascade default auth.uid();

-- 3. Habilitar Seguridad por Filas (RLS)
alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;

-- 4. Políticas de acceso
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
  const { theme, toggleTheme } = useTheme();

  // Estado de Autenticación
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);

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

  // Carga Local-First inmediata desde localStorage
  const [habits, setHabits] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('mono_habits_v2') || localStorage.getItem('mono_habits_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error(e);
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
      console.error(e);
    }
    return {};
  });

  const [isStorageReady, setIsStorageReady] = useState(false);

  const todayKey = useMemo(() => formatDateKey(new Date()), []);
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  const [period, setPeriod] = useState<'week' | 'month' | 'year'>('week');
  const [analyticsHabitFilter, setAnalyticsHabitFilter] = useState('all');

  const [showNewHabitModal, setShowNewHabitModal] = useState(false);
  const [showSupabaseModal, setShowSupabaseModal] = useState(false);
  const [showGeometryGuide, setShowGeometryGuide] = useState(false);
  const [newHabitTitle, setNewHabitTitle] = useState('');
  const [newHabitCategory, setNewHabitCategory] = useState('Enfoque');
  const [newHabitIcon, setNewHabitIcon] = useState('Target');
  const [copiedSql, setCopiedSql] = useState(false);
  const [hoveredDayInfo, setHoveredDayInfo] = useState<any>(null);

  const [supabaseConnected, setSupabaseConnected] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  // Cargar caché del usuario
  useEffect(() => {
    if (!currentUser) return;
    try {
      const userHabitsStr = localStorage.getItem(`mono_habits_${currentUser.id}`);
      const userLogsStr = localStorage.getItem(`mono_habit_logs_${currentUser.id}`);
      if (userHabitsStr) {
        const parsed = JSON.parse(userHabitsStr);
        if (Array.isArray(parsed) && parsed.length > 0) setHabits(parsed);
      }
      if (userLogsStr) {
        const parsed = JSON.parse(userLogsStr);
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) setLogs(parsed);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsStorageReady(true);
    }
  }, [currentUser]);

  // Sincronización con Supabase (Auto-heal bidireccional)
  useEffect(() => {
    if (!currentUser) return;

    let isMounted = true;
    async function syncWithSupabase() {
      setIsSyncing(true);
      try {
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
            setHabits((currentLocal) => {
              if (currentLocal.length > 0) {
                currentLocal.forEach((h) => syncHabitToSupabase(h, currentUser.id));
              }
              return currentLocal;
            });
          }
        }

        const { data: remoteLogs, error: lErr } = await supabase
          .from('habit_logs')
          .select('habit_id, date_key, completed');

        if (!lErr && remoteLogs) {
          if (remoteLogs.length > 0) {
            const mappedLogs: Record<string, Record<string, boolean>> = {};
            remoteLogs.forEach((row: any) => {
              if (!mappedLogs[row.date_key]) mappedLogs[row.date_key] = {};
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

  // Persistencia local protegida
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

  const last7Days = useMemo(() => getDaysArray(7), []);
  const last30Days = useMemo(() => getDaysArray(30), []);
  const last365Days = useMemo(() => getDaysArray(365), []);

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

    const prev7Days = getDaysArray(14).slice(0, 7);
    const prevWeekStats = computeRangeStats(prev7Days);
    const weekDelta = weekStats.overallPct - prevWeekStats.overallPct;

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

  // Curva Spline pura sin relleno de área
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

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#c8c8cd] dark:bg-[#0a0a0c] flex items-center justify-center text-neutral-900 dark:text-white font-sans">
        <Loader2 className="w-8 h-8 animate-spin text-[#1a7bfa]" />
      </div>
    );
  }

  if (!currentUser) {
    return <AuthView onSuccess={() => {}} />;
  }

  return (
    <div className="min-h-screen bg-[#c8c8cd] dark:bg-[#0a0a0c] text-neutral-900 dark:text-white font-sans antialiased pb-20 transition-colors duration-200">
      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 space-y-6">
        {/* =====================================================================
            HEADER SUPERIOR (Memoria Spot UI Floating HUD)
            ===================================================================== */}
        <header className="p-[20px] rounded-[32px] glass flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-[16px] bg-[#1a7bfa] text-white flex items-center justify-center shadow-sm shrink-0">
              <Layers className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#1a7bfa] font-bold">
                  HABITS // OS
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#1a7bfa]/10 text-[#1a7bfa] border border-[#1a7bfa]/20">
                  Memoria Spot UI
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-white mt-0.5">
                Arquitectura de Hábitos & Feedback
              </h1>
            </div>
          </div>

          {/* Botonera superior con Theme Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Cambiar a modo claro (Pearl Frost)' : 'Cambiar a modo oscuro (Smoke Glass)'}
              className="pill-btn glass"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#FFD600]" />
              ) : (
                <Moon className="w-4 h-4 text-[#1a7bfa]" />
              )}
            </button>

            <button
              onClick={() => setShowGeometryGuide((prev) => !prev)}
              className={`pill text-xs transition-all ${
                showGeometryGuide
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-black font-semibold'
                  : 'glass text-neutral-800 dark:text-white/85'
              }`}
            >
              <Info className="w-3.5 h-3.5" />
              <span>Geometría</span>
            </button>

            <button
              onClick={() => setShowSupabaseModal(true)}
              className={`pill text-xs border transition-all ${
                supabaseConnected
                  ? 'bg-[#34C759]/10 text-[#1e7e34] dark:text-[#30D158] border-[#34C759]/30'
                  : 'glass text-neutral-800 dark:text-white/85'
              }`}
            >
              {isSyncing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-neutral-400" />
              ) : supabaseConnected ? (
                <span className="w-2 h-2 rounded-full bg-[#34C759] dark:bg-[#30D158]" />
              ) : (
                <Database className="w-3.5 h-3.5 text-neutral-400" />
              )}
              <span>{supabaseConnected ? 'Supabase Conectado' : 'SQL Supabase'}</span>
            </button>

            {/* Usuario autenticado y Salir */}
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full glass text-xs text-neutral-800 dark:text-white/85">
              <UserIcon className="w-3.5 h-3.5 text-[#1a7bfa]" />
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
              className="pill-btn glass pill-btn--danger"
            >
              <LogOut className="w-4 h-4" />
            </button>

            <button
              onClick={() => setShowNewHabitModal(true)}
              className="h-10 px-5 rounded-full text-xs font-semibold bg-[#1a7bfa] text-white hover:opacity-90 transition-all flex items-center gap-2 shadow-sm active:scale-95"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Nuevo Hábito</span>
            </button>
          </div>
        </header>

        {/* Guía geométrica */}
        {showGeometryGuide && (
          <div className="p-[20px] rounded-[28px] glass-strong border border-black/[0.08] dark:border-white/[0.14] animate-fadeIn">
            <div className="p-[16px] rounded-[16px] panel-inner flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-900 dark:text-white">
                  <span>Regla Concéntrica Memoria Spot UI</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#1a7bfa] text-white text-[10px] font-bold">
                    outer = inner + padding
                  </span>
                </div>
                <p className="text-xs text-neutral-600 dark:text-white/70 leading-relaxed max-w-3xl">
                  Superficies neutrales monocromáticas (vidrio esmerilado pearl frost / smoke glass) sin neón. Los colores de la paleta del sistema actúan exclusivamente como señales funcionales.
                </p>
              </div>
              <button
                onClick={() => setShowGeometryGuide(false)}
                className="pill glass font-semibold"
              >
                Entendido
              </button>
            </div>
          </div>
        )}

        {/* =====================================================================
            HERO KPI ROW: 3 TARJETAS CON LA PALETA OFICIAL DEL SISTEMA
            ===================================================================== */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* TARJETA 1: RITMO SEMANAL */}
          <div className="p-[20px] rounded-[28px] glass flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-500 dark:text-white/60">
                Ritmo Semanal
              </span>
              <div
                className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 border ${
                  analytics.week.delta >= 0
                    ? 'bg-[#34C759]/10 text-[#1e7e34] dark:text-[#30D158] border-[#34C759]/30'
                    : 'bg-[#FF383C]/10 text-[#c21b20] dark:text-[#FF4245] border-[#FF383C]/30'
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
                <span className="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-900 dark:text-white font-mono tabular-nums">
                  {analytics.week.totalCompleted}
                </span>
                <span className="text-sm font-medium text-neutral-500 dark:text-white/60">
                  / {analytics.week.totalPossible} completados
                </span>
              </div>
              <p className="text-xs text-neutral-600 dark:text-white/70">
                {analytics.week.perfectDays} de 7 días al 100% de cumplimiento
              </p>
            </div>

            <div className="p-[10px] rounded-[14px] panel-inner flex items-center justify-between text-xs">
              <span className="text-neutral-500 dark:text-white/60 font-medium">Estado del ciclo</span>
              <span className="font-semibold text-[#1a7bfa] flex items-center gap-1">
                <Activity className="w-3 h-3" />
                <span>{analytics.week.overallPct >= 70 ? 'Inercia Óptima' : 'En Consolidación'}</span>
              </span>
            </div>
          </div>

          {/* TARJETA 2: GAUGE CIRCULAR CON #1a7bfa */}
          <div className="p-[20px] rounded-[28px] glass flex items-center justify-between gap-4">
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-500 dark:text-white/60 block">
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
                <p className="text-xs text-neutral-500 dark:text-white/60 mt-0.5">
                  Promedio en {period === 'week' ? '7 días' : period === 'month' ? '30 días' : '365 días'}
                </p>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#1a7bfa]/10 text-[#1a7bfa] border border-[#1a7bfa]/20">
                <Zap className="w-3 h-3" />
                <span>{habits.length} hábitos activos</span>
              </div>
            </div>

            <CircularProgressRing
              pct={analytics[period].overallPct}
              size={100}
              strokeWidth={8}
              strokeColor="#1a7bfa"
            />
          </div>

          {/* TARJETA 3: RACHA ACTIVA CON ACENTO ORANGE #FF8D28 */}
          <div className="p-[20px] rounded-[28px] glass flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold tracking-wider text-[#FF8D28] dark:text-[#FF9230]">
                Energía & Racha
              </span>
              <div className="w-8 h-8 rounded-full bg-[#FF8D28]/15 dark:bg-[#FF9230]/20 text-[#FF8D28] dark:text-[#FF9230] flex items-center justify-center">
                <Flame className="w-4 h-4 fill-current" />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-900 dark:text-white font-mono tabular-nums">
                  {analytics.year.currentGlobalStreak}
                </span>
                <span className="text-sm font-medium text-neutral-500 dark:text-white/60">
                  días seguidos (≥80%)
                </span>
              </div>
              <p className="text-xs text-neutral-600 dark:text-white/70">
                Récord anual histórico: <strong className="text-neutral-900 dark:text-white font-mono">{analytics.year.bestGlobalStreak} días</strong>
              </p>
            </div>

            <div className="p-[10px] rounded-[14px] bg-[#FF8D28]/10 dark:bg-[#FF9230]/15 border border-[#FF8D28]/25 flex items-center justify-between text-xs">
              <span className="text-[#c55300] dark:text-[#FF9230] font-medium">Cadena de disciplina</span>
              <span className="font-bold text-[#c55300] dark:text-[#FF9230]">
                {analytics.year.currentGlobalStreak > 0 ? '¡Cadena Activa!' : 'Lista para iniciar'}
              </span>
            </div>
          </div>
        </div>

        {/* =====================================================================
            GRID PRINCIPAL: CHECK-IN DIARIO & GRÁFICO DE LÍNEA PURA
            ===================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* COLUMNA IZQUIERDA: REGISTRO DIARIO (5 cols) */}
          <section className="lg:col-span-5 p-[20px] rounded-[32px] glass space-y-4">
            <div className="p-[16px] rounded-[16px] panel-inner flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase tracking-widest text-neutral-500 dark:text-white/60 block font-semibold">
                  Registro Diario
                </span>
                <h2 className="text-lg font-bold capitalize text-neutral-900 dark:text-white mt-0.5">
                  {selectedDateKey === todayKey ? 'Hoy · ' : ''}
                  {selectedDayInfo.fullLabel}
                </h2>
              </div>

              <div className="px-3 py-1.5 rounded-full bg-[#1a7bfa] text-white text-xs font-bold tracking-tight font-mono shadow-sm">
                {selectedDayInfo.completed}/{selectedDayInfo.total} · {selectedDayInfo.pct}%
              </div>
            </div>

            {/* Selector rápido de 7 días */}
            <div className="p-[12px] rounded-[16px] panel-inner">
              <div className="flex items-center justify-between mb-2 px-1">
                <span className="text-[11px] text-neutral-600 dark:text-white/70 font-medium">
                  Selecciona un día
                </span>
                {selectedDateKey !== todayKey && (
                  <button
                    onClick={() => setSelectedDateKey(todayKey)}
                    className="px-2.5 py-0.5 rounded-full glass hover:bg-black/5 dark:hover:bg-white/10 text-[10px] text-[#1a7bfa] font-semibold transition-all"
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
                      className={`py-2 px-1 rounded-full flex flex-col items-center justify-center transition-all ${
                        isSelected
                          ? 'bg-[#1a7bfa] text-white font-semibold shadow-sm'
                          : 'glass hover:bg-black/[0.06] dark:hover:bg-black/[0.14] text-neutral-700 dark:text-white/85'
                      }`}
                    >
                      <span className={`text-[9px] uppercase font-bold ${isSelected ? 'text-white/80' : 'text-neutral-500'}`}>
                        {d.dayNameShort.slice(0, 2)}
                      </span>
                      <span className="text-xs font-bold mt-0.5 font-mono">{d.dayNumber}</span>
                      <span
                        className={`w-1.5 h-1.5 rounded-full mt-1 ${
                          stat.pct === 100
                            ? isSelected
                              ? 'bg-white'
                              : 'bg-[#34C759]'
                            : stat.pct > 0
                            ? isSelected
                              ? 'bg-white/70'
                              : 'bg-[#FF8D28]'
                            : 'bg-transparent'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Lista de Hábitos */}
            <div className="space-y-3">
              {habits.length === 0 ? (
                <div className="p-[28px] rounded-[16px] panel-inner border-dashed text-center space-y-4">
                  <div className="w-12 h-12 rounded-full bg-[#1a7bfa]/10 text-[#1a7bfa] flex items-center justify-center mx-auto">
                    <Target className="w-6 h-6 stroke-[1.8]" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                      Comienza tu sistema de hábitos
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-white/60 max-w-xs mx-auto leading-relaxed">
                      Crea tu primer hábito diario para comenzar tu racha.
                    </p>
                  </div>
                  <button
                    onClick={() => setShowNewHabitModal(true)}
                    className="px-5 py-2.5 rounded-full bg-[#1a7bfa] text-white hover:opacity-90 text-xs font-bold inline-flex items-center gap-2 shadow-sm transition-all"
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
                      className="p-[16px] rounded-[16px] panel-inner transition-all space-y-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0 ${
                              isDone
                                ? 'bg-[#34C759] dark:bg-[#30D158] text-white'
                                : catStyle.iconBg
                            }`}
                          >
                            <IconComponent className="w-5 h-5" />
                          </div>

                          <div className="min-w-0">
                            <h3
                              className={`text-sm font-semibold truncate ${
                                isDone ? 'text-neutral-900 dark:text-white line-through opacity-70' : 'text-neutral-900 dark:text-white'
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

                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#c55300] dark:text-[#FF9230] bg-[#FF8D28]/10 dark:bg-[#FF9230]/15 px-2 py-0.5 rounded-full border border-[#FF8D28]/25">
                                <Flame className="w-3 h-3 fill-current" />
                                <span>{streak}d racha</span>
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Botón Píldora de Check-in */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => toggleHabit(habit.id, selectedDateKey)}
                            className={`px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                              isDone
                                ? 'bg-[#34C759] dark:bg-[#30D158] text-white shadow-sm'
                                : 'glass hover:border-[#1a7bfa]/40 text-neutral-800 dark:text-white/85'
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
                            className="pill-btn !w-8 !h-8 pill-btn--danger"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Mini historial 7D */}
                      <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.1] flex items-center justify-between">
                        <span className="text-[10px] text-neutral-500 dark:text-white/60 uppercase tracking-wider font-semibold">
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
                                className={`h-5 px-2 rounded-full text-[10px] font-bold transition-all ${
                                  doneOnDay
                                    ? 'bg-[#34C759] dark:bg-[#30D158] text-white'
                                    : 'bg-black/[0.04] dark:bg-white/[0.06] text-neutral-400'
                                } ${isCurrentDay ? 'ring-1.5 ring-[#1a7bfa]' : ''}`}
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

            {/* Pie de check-in */}
            <div className="p-[14px] rounded-[16px] panel-inner flex items-center justify-between gap-2">
              <button
                onClick={markAllForSelectedDate}
                className="pill glass font-semibold"
              >
                <CheckCheck className="w-3.5 h-3.5 text-[#1a7bfa]" />
                <span>
                  {selectedDayInfo.pct === 100 ? 'Desmarcar día' : 'Marcar todos hoy'}
                </span>
              </button>

              <button
                onClick={() => setShowNewHabitModal(true)}
                className="h-9 px-4 rounded-full bg-[#1a7bfa] text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm hover:opacity-90"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Añadir hábito</span>
              </button>
            </div>
          </section>

          {/* COLUMNA DERECHA: ANALÍTICAS Y EL GRÁFICO DE LÍNEA PURA */}
          <section className="lg:col-span-7 space-y-6">
            <div className="p-[20px] rounded-[32px] glass space-y-4">
              {/* Selector Segmentado Semana / Mes / Año */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-neutral-500 dark:text-white/60 block font-bold">
                    Diagnóstico de Constancia
                  </span>
                  <h2 className="text-lg font-bold text-neutral-900 dark:text-white">
                    Rendimiento & Evolución
                  </h2>
                </div>

                <div className="p-[4px] rounded-full bg-black/[0.04] dark:bg-black/[0.25] border border-black/[0.06] dark:border-white/[0.14] inline-flex items-center self-start sm:self-auto">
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
                            ? 'bg-[#1a7bfa] text-white shadow-sm'
                            : 'text-neutral-700 dark:text-white/70 hover:text-neutral-900 dark:hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Filtro por hábito */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                <button
                  onClick={() => setAnalyticsHabitFilter('all')}
                  className={`pill text-[11px] font-semibold shrink-0 transition-all ${
                    analyticsHabitFilter === 'all'
                      ? 'bg-[#1a7bfa] text-white shadow-sm border-transparent'
                      : 'glass text-neutral-700 dark:text-white/70'
                  }`}
                >
                  Todos los hábitos ({habits.length})
                </button>
                {habits.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => setAnalyticsHabitFilter(h.id)}
                    className={`pill text-[11px] font-semibold shrink-0 transition-all ${
                      analyticsHabitFilter === h.id
                        ? 'bg-[#1a7bfa] text-white shadow-sm border-transparent'
                        : 'glass text-neutral-700 dark:text-white/70'
                    }`}
                  >
                    {h.title}
                  </button>
                ))}
              </div>

              {/* Tarjeta de Feedback Inteligente */}
              <div className="p-[16px] rounded-[16px] panel-inner space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[#1a7bfa] text-white flex items-center justify-center shrink-0 shadow-sm">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-neutral-500 dark:text-white/60 block font-semibold">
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
                            ? 'bg-[#34C759]/10 text-[#1e7e34] dark:text-[#30D158] border-[#34C759]/30'
                            : 'bg-[#FF383C]/10 text-[#c21b20] dark:text-[#FF4245] border-[#FF383C]/30'
                        }`}
                      >
                        {analytics.week.delta >= 0
                          ? `+${analytics.week.delta}% vs. sem. previa`
                          : `${analytics.week.delta}% vs. sem. previa`}
                      </span>
                    )}
                    <span className="px-3.5 py-1 rounded-full text-xs font-bold bg-[#1a7bfa] text-white font-mono shadow-sm">
                      {analytics[period].overallPct}% global
                    </span>
                  </div>
                </div>

                <p className="text-xs text-neutral-600 dark:text-white/70 leading-relaxed">
                  {activeFeedback.summary}
                </p>

                {activeFeedback.best && activeFeedback.weakest && habits.length > 1 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <div className="p-[12px] rounded-[12px] bg-black/[0.03] dark:bg-black/[0.25] border border-[#34C759]/30 flex items-center justify-between">
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase tracking-wider text-[#1e7e34] dark:text-[#30D158] font-bold flex items-center gap-1">
                          <Award className="w-3 h-3" /> Hábito más fuerte
                        </span>
                        <p className="text-xs font-semibold text-neutral-900 dark:text-white truncate mt-0.5">
                          {activeFeedback.best.title}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-[#34C759]/15 text-[#1e7e34] dark:text-[#30D158] text-[11px] font-bold font-mono shrink-0">
                        {activeFeedback.best.pct}%
                      </span>
                    </div>

                    <div className="p-[12px] rounded-[12px] bg-black/[0.03] dark:bg-black/[0.25] border border-[#FF8D28]/30 flex items-center justify-between">
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase tracking-wider text-[#c55300] dark:text-[#FF9230] font-bold flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" /> Requiere atención
                        </span>
                        <p className="text-xs font-semibold text-neutral-900 dark:text-white truncate mt-0.5">
                          {activeFeedback.weakest.title}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-[#FF8D28]/15 text-[#c55300] dark:text-[#FF9230] text-[11px] font-bold font-mono shrink-0">
                        {activeFeedback.weakest.pct}%
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* ===============================================================
                  VISTA 1: ÚLTIMA SEMANA - PURE LINE CHART (SIN NEÓN, SIN BARRAS, SIN RELLENO)
                  =============================================================== */}
              {period === 'week' && (
                <div className="space-y-4">
                  <div className="p-[20px] rounded-[24px] panel-inner space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white">
                            Evolución Diaria (Últimos 7 Días)
                          </h4>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#1a7bfa]/10 text-[#1a7bfa] border border-[#1a7bfa]/20">
                            Línea Pura
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-500 dark:text-white/60 mt-0.5">
                          Haz clic en cualquier punto para inspeccionar o editar ese día
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-full glass text-[11px] font-semibold text-neutral-700 dark:text-white/80 self-start sm:self-auto font-mono">
                        {analytics.week.perfectDays} de 7 días al 100%
                      </span>
                    </div>

                    {/* Gráfico de línea pura */}
                    <div className="relative pt-4 pb-2">
                      <div className="relative w-full h-44 sm:h-52">
                        <svg
                          className="w-full h-full overflow-visible"
                          viewBox="0 0 700 180"
                          preserveAspectRatio="none"
                        >
                          {/* Líneas guía horizontales de referencia */}
                          <line x1="30" y1="35" x2="670" y2="35" stroke="currentColor" strokeDasharray="4 4" className="text-black/[0.08] dark:text-white/[0.1]" strokeWidth="1" />
                          <line x1="30" y1="90" x2="670" y2="90" stroke="currentColor" strokeDasharray="4 4" className="text-black/[0.05] dark:text-white/[0.06]" strokeWidth="1" />
                          <line x1="30" y1="145" x2="670" y2="145" stroke="currentColor" strokeDasharray="4 4" className="text-black/[0.08] dark:text-white/[0.1]" strokeWidth="1" />

                          {/* Etiquetas de escala */}
                          <text x="24" y="38" textAnchor="end" fontSize="9" fontWeight="bold" fill="currentColor" className="text-neutral-500 dark:text-white/60 font-mono">100%</text>
                          <text x="24" y="93" textAnchor="end" fontSize="9" fontWeight="bold" fill="currentColor" className="text-neutral-500 dark:text-white/60 font-mono">50%</text>
                          <text x="24" y="148" textAnchor="end" fontSize="9" fontWeight="bold" fill="currentColor" className="text-neutral-500 dark:text-white/60 font-mono">0%</text>

                          {/* Guías verticales por día */}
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
                                className={isSelected ? 'text-[#1a7bfa]/40' : 'text-black/[0.04] dark:text-white/[0.06]'}
                                strokeWidth={isSelected ? 1.5 : 1}
                              />
                            );
                          })}

                          {/* SOLO LA LÍNEA (Sin neón, sin barras, sin relleno) */}
                          {weekSpline.pathD && (
                            <path
                              d={weekSpline.pathD}
                              fill="none"
                              stroke="#1a7bfa"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          )}

                          {/* Nodos de datos en cada día */}
                          {weekSpline.points.map((p: any) => {
                            const isSelected = p.key === selectedDateKey;

                            const chipFill = isSelected
                              ? '#1a7bfa'
                              : p.pct === 100
                              ? '#34C759'
                              : p.pct >= 60
                              ? '#1a7bfa'
                              : p.pct > 0
                              ? '#FF8D28'
                              : '#46464b';

                            return (
                              <g
                                key={p.key}
                                onClick={() => setSelectedDateKey(p.key)}
                                className="cursor-pointer group select-none"
                              >
                                <circle cx={p.x} cy={p.y} r="22" fill="transparent" />

                                {isSelected ? (
                                  <>
                                    <circle cx={p.x} cy={p.y} r="8" fill="none" stroke="#1a7bfa" strokeWidth="2" />
                                    <circle cx={p.x} cy={p.y} r="4.5" fill="#1a7bfa" />
                                    <circle cx={p.x} cy={p.y} r="2" fill="#ffffff" />
                                  </>
                                ) : (
                                  <>
                                    <circle
                                      cx={p.x}
                                      cy={p.y}
                                      r="5.5"
                                      fill="#ffffff"
                                      stroke="#1a7bfa"
                                      strokeWidth="2"
                                      className="group-hover:scale-125 transition-transform origin-center"
                                    />
                                    <circle cx={p.x} cy={p.y} r="2" fill="#1a7bfa" />
                                  </>
                                )}

                                {/* Chip de porcentaje sobre el punto */}
                                <g transform={`translate(${p.x}, ${p.y <= 55 ? p.y + 24 : p.y - 18})`}>
                                  <rect
                                    x="-20"
                                    y="-11"
                                    width="40"
                                    height="20"
                                    rx="10"
                                    fill={chipFill}
                                    stroke="rgba(255,255,255,0.25)"
                                    strokeWidth="1"
                                    className="transition-all"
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

                      {/* Botones Píldora de los 7 Días */}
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
                                  ? 'bg-[#1a7bfa] text-white shadow-sm'
                                  : 'glass hover:bg-black/[0.06] dark:hover:bg-black/[0.14] text-neutral-700 dark:text-white/85'
                              }`}
                            >
                              <span>{day.dayNameShort.slice(0, 2).toUpperCase()}</span>
                              <span>{day.dayNumber}</span>
                              {isToday && (
                                <span className="w-1.5 h-1.5 rounded-full bg-[#FFCC00]" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Desglose comparativo por hábito */}
                  <div className="p-[16px] rounded-[16px] panel-inner space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white">
                        Cumplimiento Semanal por Hábito
                      </h4>
                      <span className="text-[11px] text-neutral-500 dark:text-white/60 font-medium">
                        Comparativa de efectividad
                      </span>
                    </div>

                    <div className="space-y-3">
                      {analytics.week.habitBreakdown.map((h) => {
                        const catStyle = CATEGORY_STYLES[h.category] || CATEGORY_STYLES['General'];
                        const isHigh = h.pct >= 70;
                        const barColor = isHigh ? '#1a7bfa' : '#FF8D28';

                        return (
                          <div key={h.id} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${catStyle.bg} ${catStyle.text} ${catStyle.border}`}
                                >
                                  {h.category}
                                </span>
                                <span className="font-semibold text-neutral-800 dark:text-white/90 truncate">
                                  {h.title}
                                </span>
                              </div>
                              <span className="font-mono text-neutral-500 dark:text-white/60 shrink-0 text-[11px]">
                                {h.doneCount}/7 días ·{' '}
                                <strong
                                  style={{ color: barColor }}
                                  className="font-bold"
                                >
                                  {h.pct}%
                                </strong>
                              </span>
                            </div>

                            <div className="w-full h-2 rounded-full bg-black/[0.04] dark:bg-white/[0.08] overflow-hidden border border-black/[0.06] dark:border-white/[0.1]">
                              <div
                                style={{ width: `${Math.max(h.pct, 4)}%`, backgroundColor: barColor }}
                                className="h-full rounded-full transition-all duration-500"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* VISTA 2: ÚLTIMO MES (30 DÍAS) */}
              {period === 'month' && (
                <div className="space-y-4">
                  <div className="p-[16px] rounded-[16px] panel-inner space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white">
                          Matriz de Intensidad Mensual (Últimos 30 Días)
                        </h4>
                        <p className="text-[11px] text-neutral-500 dark:text-white/60">
                          Selecciona cualquier casilla para editar los hábitos de esa fecha
                        </p>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-neutral-500 dark:text-white/60">
                        <span>0%</span>
                        <span className="w-3 h-3 rounded-full bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.12]" />
                        <span className="w-3 h-3 rounded-full bg-[#1a7bfa]/25" />
                        <span className="w-3 h-3 rounded-full bg-[#1a7bfa]/60" />
                        <span className="w-3 h-3 rounded-full bg-[#1a7bfa]" />
                        <span>100%</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-6 sm:grid-cols-10 gap-2">
                      {analytics.month.dailySeries.map((day) => {
                        const isSelected = day.key === selectedDateKey;
                        const cellStyle =
                          day.pct === 0
                            ? 'bg-black/[0.04] dark:bg-white/[0.05] text-neutral-400 dark:text-neutral-500 border-black/[0.06] dark:border-white/[0.1]'
                            : day.pct < 40
                            ? 'bg-[#1a7bfa]/15 text-[#1565c0] dark:text-[#0091FF] border-[#1a7bfa]/30'
                            : day.pct < 75
                            ? 'bg-[#1a7bfa]/40 text-neutral-900 dark:text-white border-[#1a7bfa]/50'
                            : 'bg-[#1a7bfa] text-white font-bold border-transparent shadow-sm';

                        return (
                          <button
                            key={day.key}
                            onClick={() => setSelectedDateKey(day.key)}
                            title={`${day.fullLabel}: ${day.completed}/${day.total} (${day.pct}%)`}
                            className={`p-2.5 rounded-[12px] border transition-all flex flex-col items-center justify-center ${cellStyle} ${
                              isSelected ? 'ring-2 ring-[#1a7bfa] scale-105' : 'hover:scale-105'
                            }`}
                          >
                            <span className="text-[9px] uppercase opacity-75 font-bold">
                              {day.monthShort}
                            </span>
                            <span className="text-xs font-bold leading-tight mt-0.5 font-mono">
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

                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-[16px] rounded-[16px] panel-inner">
                      <span className="text-[10px] uppercase tracking-wider text-neutral-500 dark:text-white/60 block font-bold">
                        Check-ins en 30D
                      </span>
                      <p className="text-2xl font-bold text-neutral-900 dark:text-white mt-1 font-mono">
                        {analytics.month.totalCompleted}
                        <span className="text-xs font-normal text-neutral-500 dark:text-white/60">
                          /{analytics.month.totalPossible}
                        </span>
                      </p>
                    </div>

                    <div className="p-[16px] rounded-[16px] panel-inner">
                      <span className="text-[10px] uppercase tracking-wider text-[#1e7e34] dark:text-[#30D158] block font-bold">
                        Días Perfectos (100%)
                      </span>
                      <p className="text-2xl font-bold text-[#34C759] dark:text-[#30D158] mt-1 font-mono">
                        {analytics.month.perfectDays}{' '}
                        <span className="text-xs font-normal text-neutral-500">días</span>
                      </p>
                    </div>

                    <div className="p-[16px] rounded-[16px] panel-inner">
                      <span className="text-[10px] uppercase tracking-wider text-[#1a7bfa] block font-bold">
                        Promedio Mensual
                      </span>
                      <p className="text-2xl font-bold text-[#1a7bfa] mt-1 font-mono">
                        {analytics.month.overallPct}%
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* VISTA 3: ÚLTIMO AÑO (365 DÍAS) */}
              {period === 'year' && (
                <div className="space-y-4">
                  <div className="p-[16px] rounded-[16px] panel-inner space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white">
                          Mapa Anual de Consistencia (365 Días)
                        </h4>
                        <p className="text-[11px] text-neutral-500 dark:text-white/60">
                          Pasa el cursor sobre cualquier día del año
                        </p>
                      </div>

                      {hoveredDayInfo ? (
                        <div className="px-3 py-1 rounded-full bg-[#1a7bfa] text-white text-[11px] font-bold">
                          {hoveredDayInfo.fullLabel}: {hoveredDayInfo.completed}/
                          {hoveredDayInfo.total} ({hoveredDayInfo.pct}%)
                        </div>
                      ) : (
                        <div className="px-3 py-1 rounded-full glass text-neutral-700 dark:text-white/80 text-[11px] font-semibold">
                          {analytics.year.totalCompleted} hábitos cumplidos este año
                        </div>
                      )}
                    </div>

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
                                  ? 'bg-black/[0.04] dark:bg-white/[0.06]'
                                  : day.pct < 40
                                  ? 'bg-[#1a7bfa]/25'
                                  : day.pct < 75
                                  ? 'bg-[#1a7bfa]/55'
                                  : day.pct < 100
                                  ? 'bg-[#1a7bfa]/85'
                                  : 'bg-[#1a7bfa]'
                              } ${isSelected ? 'ring-1.5 ring-black dark:ring-white scale-125' : 'hover:scale-125'}`}
                            />
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="p-[16px] rounded-[16px] panel-inner space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white">
                        Rendimiento Mes a Mes (Últimos 12 Meses)
                      </h4>
                      <span className="text-[11px] text-neutral-500 dark:text-white/60">
                        Mejor racha anual: <strong className="text-[#1a7bfa] font-mono">{analytics.year.bestGlobalStreak} días</strong>
                      </span>
                    </div>

                    <div className="grid grid-cols-12 gap-1.5 items-end h-36 pt-3">
                      {analytics.year.monthlyBars.map((m) => (
                        <div
                          key={m.key}
                          className="h-full flex flex-col items-center justify-end gap-1.5"
                        >
                          <span className="text-[9px] font-mono text-neutral-500 dark:text-white/60 font-bold">{m.pct}%</span>
                          <div className="w-full h-24 bg-black/[0.04] dark:bg-white/[0.06] rounded-full p-0.5 flex items-end border border-black/[0.06] dark:border-white/[0.1]">
                            <div
                              style={{
                                height: `${Math.max(m.pct, 8)}%`,
                                backgroundColor: m.pct >= 80 ? '#34C759' : m.pct >= 50 ? '#1a7bfa' : '#FF8D28'
                              }}
                              className="w-full rounded-full transition-all duration-500"
                            />
                          </div>
                          <span className="text-[10px] uppercase text-neutral-600 dark:text-white/70 font-bold">
                            {m.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-[16px] rounded-[16px] panel-inner">
                      <span className="text-[10px] uppercase tracking-wider text-neutral-500 dark:text-white/60 block font-bold">
                        Total Anual
                      </span>
                      <p className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white mt-1 font-mono">
                        {analytics.year.totalCompleted}
                      </p>
                      <span className="text-[11px] text-neutral-500">hábitos cumplidos</span>
                    </div>

                    <div className="p-[16px] rounded-[16px] panel-inner">
                      <span className="text-[10px] uppercase tracking-wider text-[#c55300] dark:text-[#FF9230] block font-bold">
                        Mejor Racha (≥80%)
                      </span>
                      <p className="text-xl sm:text-2xl font-bold text-[#FF8D28] dark:text-[#FF9230] mt-1 font-mono">
                        {analytics.year.bestGlobalStreak}d
                      </p>
                      <span className="text-[11px] text-neutral-500">días consecutivos</span>
                    </div>

                    <div className="p-[16px] rounded-[16px] panel-inner">
                      <span className="text-[10px] uppercase tracking-wider text-[#1e7e34] dark:text-[#30D158] block font-bold">
                        Días 100% Perfectos
                      </span>
                      <p className="text-xl sm:text-2xl font-bold text-[#34C759] dark:text-[#30D158] mt-1 font-mono">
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

      {/* MODAL 1: NUEVO HÁBITO */}
      {showNewHabitModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md p-[20px] rounded-[28px] glass-strong space-y-4">
            <div className="p-[16px] rounded-[16px] panel-inner flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-[#1a7bfa] block font-bold">
                  Configuración
                </span>
                <h3 className="text-base font-bold text-neutral-900 dark:text-white">Añadir Nuevo Hábito</h3>
              </div>
              <button
                onClick={() => setShowNewHabitModal(false)}
                className="pill-btn glass !w-8 !h-8"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddHabit} className="p-[16px] rounded-[16px] panel-inner space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs text-neutral-700 dark:text-white/70 font-semibold block px-1">
                  Nombre del hábito
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Meditación matutina 15 min"
                  value={newHabitTitle}
                  onChange={(e) => setNewHabitTitle(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-full bg-black/[0.04] dark:bg-black/[0.25] border border-black/[0.08] dark:border-white/[0.14] text-sm text-neutral-900 dark:text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#1a7bfa]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-neutral-700 dark:text-white/70 font-semibold block px-1">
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
                            ? `${style.bg} ${style.text} ${style.border} ring-2 ring-[#1a7bfa]/40 shadow-sm`
                            : 'glass text-neutral-700 dark:text-white/70'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-neutral-700 dark:text-white/70 font-semibold block px-1">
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
                            ? 'bg-[#1a7bfa] text-white border-transparent shadow-sm'
                            : 'glass text-neutral-700 dark:text-white/70 hover:text-neutral-900 dark:hover:text-white'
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
                  className="pill glass font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-full bg-[#1a7bfa] text-white hover:opacity-90 text-xs font-bold shadow-sm"
                >
                  Guardar Hábito
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ESQUEMA SQL */}
      {showSupabaseModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-2xl p-[20px] rounded-[28px] glass-strong space-y-4">
            <div className="p-[16px] rounded-[16px] panel-inner flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#1a7bfa] text-white flex items-center justify-center shadow-sm">
                  <Database className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-neutral-900 dark:text-white">
                    Esquema SQL Listo para Supabase
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-white/60">
                    Copia y pega este script en el SQL Editor de tu proyecto Supabase
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowSupabaseModal(false)}
                className="pill-btn glass !w-8 !h-8"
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
                className="pill glass font-semibold"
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
