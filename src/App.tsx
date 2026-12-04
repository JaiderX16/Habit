import React, { useState, useEffect, useMemo, useRef } from 'react';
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
  Settings2,
  Zap,
  CheckCheck,
  GripVertical
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import type { Habit, Logs, Signal } from './utils/types';
import { AuthView } from './components/AuthView';
import { useTheme } from './lib/use-theme';
import { Button, Dialog, Glass, Input, Modal, Progress, SegmentedControl, Sheet, Switch, TabBar } from '../glisse/src';
import {
  T1, T2, T3, INSET, HAIR, HOVER, PRESSED, RING, SECTION_LABEL, METRIC_LABEL,
  PRIMARY_BTN, SECONDARY_BTN, INPUT, BADGE, STATUS_BADGE, DOT, SIGNAL_TEXT, CLOSE_BTN
} from './lib/ui';

// 100% → éxito, ≥60 → ok, >0 → aviso, 0 → idle
const statusOf = (pct: number): Signal => (pct === 100 ? 'success' : pct >= 60 ? 'ok' : pct > 0 ? 'warn' : 'idle');
const VIEW_TITLES = {
  hoy: 'Hoy',
  habitos: 'Hábitos',
  progreso: 'Progreso',
  ajustes: 'Ajustes'
} as const;
// Intensidad monocroma para mapas de calor (sin rellenos de acento).
const heat = (pct: number) =>
  pct === 0
    ? `${INSET} ${T3}`
    : pct < 40
    ? `bg-neutral-900/15 dark:bg-white/15 ${T1}`
    : pct < 75
    ? `bg-neutral-900/40 dark:bg-white/40 ${T1}`
    : 'bg-neutral-900 text-white dark:bg-white dark:text-black/85';

// ============================================================================
// UTILIDADES DE FECHAS
// ============================================================================

const formatDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const applyHabitOrder = (habits: Habit[], ids: string[]) => {
  const positions = new Map<string, number>(ids.map((id, index): [string, number] => [id, index]));
  return habits
    .map((habit, index) => ({ habit, index }))
    .sort(
      (a, b) =>
        (positions.get(a.habit.id) ?? Number.MAX_SAFE_INTEGER) -
          (positions.get(b.habit.id) ?? Number.MAX_SAFE_INTEGER) ||
        a.index - b.index
    )
    .map(({ habit }) => habit);
};

const readStoredHabitOrder = (userId?: string) => {
  try {
    const savedHabits =
      (userId && localStorage.getItem(`mono_habits_${userId}`)) ||
      localStorage.getItem('mono_habits_v2');
    if (savedHabits) {
      const parsed = JSON.parse(savedHabits);
      if (Array.isArray(parsed)) {
        const ids = parsed.map((habit) => habit?.id).filter((id): id is string => typeof id === 'string');
        if (ids.length > 0) return ids;
      }
    }

    const savedOrder =
      (userId && localStorage.getItem(`mono_habit_order_${userId}`)) ||
      localStorage.getItem('mono_habit_order_v1');
    if (savedOrder) {
      const parsed = JSON.parse(savedOrder);
      if (Array.isArray(parsed)) return parsed.filter((id): id is string => typeof id === 'string');
    }
  } catch (error) {
    console.error('No se pudo leer el orden local de hábitos:', error);
  }
  return [];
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

// Categoría = punto de señal + palabra (nunca relleno).
const CATEGORY_DOT: Record<string, string> = {
  'Salud Física': 'bg-neutral-900 dark:bg-neutral-100',
  Mente: 'bg-neutral-700 dark:bg-neutral-300',
  Enfoque: 'bg-neutral-600 dark:bg-neutral-400',
  Vitalidad: 'bg-neutral-500 dark:bg-neutral-500',
  Descanso: 'bg-neutral-400 dark:bg-neutral-600',
  General: 'bg-neutral-300 dark:bg-neutral-700'
};

// ============================================================================
// HELPERS SUPABASE (Local-First + Nube)
// ============================================================================

async function syncHabitToSupabase(habit: any, userId?: string): Promise<boolean> {
  if (!supabase) return false;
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
  if (!supabase) return false;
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

function CircularProgressRing({ pct, size = 104, strokeWidth = 6 }: { pct: number; size?: number; strokeWidth?: number }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="rotate-[-90deg]" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} stroke="currentColor" strokeWidth={strokeWidth} fill="transparent" className="text-black/[0.10] dark:text-white/[0.20]" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="transparent"
          className="text-neutral-700 dark:text-neutral-300 transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={`text-xl font-semibold tracking-tight font-mono tabular-nums ${T1}`}>{pct}%</span>
        <span className={`text-[10px] font-semibold uppercase tracking-wider ${T3}`}>Tasa</span>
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
    if (!supabase) {
      setAuthLoading(false);
      setCurrentUser(null);
      return;
    }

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
  const [habits, setHabits] = useState<Habit[]>(() => {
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

  const [logs, setLogs] = useState<Logs>(() => {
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
  const [view, setView] = useState<'hoy' | 'habitos' | 'progreso' | 'ajustes'>(() => {
    try {
      const savedView = localStorage.getItem('habits-view');
      return savedView === 'habitos' || savedView === 'progreso' || savedView === 'ajustes'
        ? savedView
        : 'hoy';
    } catch {
      return 'hoy';
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('habits-view', view);
    } catch {
      // almacenamiento bloqueado: la vista dura solo esta sesión
    }
  }, [view]);
  const [analyticsHabitFilter, setAnalyticsHabitFilter] = useState('all');

  const [showNewHabitModal, setShowNewHabitModal] = useState(false);
  const [showSupabaseModal, setShowSupabaseModal] = useState(false);
  const [accountSheetOpen, setAccountSheetOpen] = useState(false);
  const [showGeometryGuide, setShowGeometryGuide] = useState(false);
  const [newHabitTitle, setNewHabitTitle] = useState('');
  const [newHabitCategory, setNewHabitCategory] = useState('Enfoque');
  const [newHabitIcon, setNewHabitIcon] = useState('Target');
  const [copiedSql, setCopiedSql] = useState(false);
  const [hoveredDayInfo, setHoveredDayInfo] = useState<any>(null);

  const [supabaseConnected, setSupabaseConnected] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [deleteCandidate, setDeleteCandidate] = useState<Habit | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [draggingHabitId, setDraggingHabitId] = useState<string | null>(null);
  const [reorderAnnouncement, setReorderAnnouncement] = useState('');
  const draggedHabitId = useRef<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setDeleteCandidate(null);
      setShowNewHabitModal(false);
      setShowSupabaseModal(false);
      setShowGeometryGuide(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Cargar caché del usuario
  useEffect(() => {
    if (!currentUser || !supabase) return;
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
    if (!currentUser || !supabase) return;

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
            const orderedHabits = applyHabitOrder(loadedHabits, readStoredHabitOrder(currentUser.id));
            if (isMounted) {
              setHabits(orderedHabits);
              localStorage.setItem(`mono_habits_${currentUser.id}`, JSON.stringify(orderedHabits));
              localStorage.setItem(`mono_habit_order_${currentUser.id}`, JSON.stringify(orderedHabits.map(({ id }) => id)));
              localStorage.setItem('mono_habits_v2', JSON.stringify(orderedHabits));
              localStorage.setItem('mono_habit_order_v1', JSON.stringify(orderedHabits.map(({ id }) => id)));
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
        localStorage.setItem(`mono_habit_order_${currentUser.id}`, JSON.stringify(habits.map(({ id }) => id)));
      }
      localStorage.setItem('mono_habits_v2', JSON.stringify(habits));
      localStorage.setItem('mono_habit_order_v1', JSON.stringify(habits.map(({ id }) => id)));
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

  const reorderHabit = (sourceId: string, targetId: string, placeAfter: boolean) => {
    setHabits((current) => {
      const sourceIndex = current.findIndex((habit) => habit.id === sourceId);
      const targetIndex = current.findIndex((habit) => habit.id === targetId);
      if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return current;

      const reordered = [...current];
      const [movedHabit] = reordered.splice(sourceIndex, 1);
      let insertionIndex = targetIndex + (placeAfter ? 1 : 0);
      if (sourceIndex < insertionIndex) insertionIndex -= 1;
      reordered.splice(insertionIndex, 0, movedHabit);
      return reordered;
    });
  };

  const finishHabitDrag = () => {
    draggedHabitId.current = null;
    setDraggingHabitId(null);
  };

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
    const title = newHabitTitle.trim();
    if (!title) return;
    if (title.length > 80) {
      setToast({ type: 'error', message: 'El nombre debe tener 80 caracteres o menos.' });
      return;
    }
    if (habits.some((habit) => habit.title.toLocaleLowerCase() === title.toLocaleLowerCase())) {
      setToast({ type: 'error', message: 'Ya existe un hábito con ese nombre.' });
      return;
    }

    const newHabit = {
      id: `h-${Date.now()}`,
      title,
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
    setToast({ type: 'success', message: 'Hábito creado correctamente.' });

    syncHabitToSupabase(newHabit, currentUser?.id).then((ok) => {
      if (ok) setSupabaseConnected(true);
    });
  };

  const handleDeleteHabit = (habit: Habit) => {
    setDeleteCandidate(habit);
  };

  const confirmDeleteHabit = () => {
    if (!deleteCandidate) return;
    const id = deleteCandidate.id;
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
    setLogs((prev) => {
      const updated: Logs = {};
      Object.entries(prev).forEach(([dateKey, habitMap]) => {
        const nextMap = { ...habitMap };
        delete nextMap[id];
        updated[dateKey] = nextMap;
      });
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

    if (analyticsHabitFilter === id) {
      setAnalyticsHabitFilter('all');
    }

    setDeleteCandidate(null);
    setToast({ type: 'success', message: 'Hábito eliminado.' });

    if (supabase) {
      supabase
        .from('habits')
        .delete()
        .eq('id', id)
        .then(({ error }) => {
          if (!error) setSupabaseConnected(true);
          else setToast({ type: 'error', message: 'No se pudo eliminar el hábito en la nube.' });
        });
    }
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
      <div className="min-h-screen grid place-items-center">
        <Loader2 aria-label="Cargando" className={`w-6 h-6 animate-spin ${T2}`} />
      </div>
    );
  }

  if (!currentUser) {
    return <AuthView onSuccess={() => {}} />;
  }

  const periodDays = period === 'week' ? '7 días' : period === 'month' ? '30 días' : '365 días';
  const deltaUp = analytics.week.delta >= 0;
  const deltaBadge = (
    <span className={`${STATUS_BADGE} shrink-0 ${deltaUp ? SIGNAL_TEXT.success : SIGNAL_TEXT.danger}`}>
      {deltaUp ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
      <span className="font-mono tabular-nums">
        {deltaUp ? '+' : ''}
        {analytics.week.delta}%
      </span>
      <span>vs sem. previa</span>
    </span>
  );
  const kpi = (label: string, value: React.ReactNode, caption: string, signal?: Signal) => (
    // .panel-inner text-only: pad 12
    <div className={`panel-inner ${INSET} p-3`}>
      <span className={`${METRIC_LABEL} flex items-center gap-2`}>
        {signal && <span className={`size-2 rounded-full ${DOT[signal]}`} />}
        {label}
      </span>
      <p className={`text-2xl font-semibold mt-1 font-mono tabular-nums ${T1}`}>{value}</p>
      <span className={`text-xs ${T3}`}>{caption}</span>
    </div>
  );
  const openNewHabit = () => setShowNewHabitModal(true);
  const handleSignOut = async () => {
    if (supabase) await supabase.auth.signOut();
    setCurrentUser(null);
    setHabits([]);
    setLogs({});
  };

  return (
    <div className={`relative min-h-screen pb-32 ${T1}`}>
      {/* Orbes suaves: dan algo que esmerilar al vidrio en una página con scroll */}
      <div aria-hidden className="pointer-events-none fixed -top-40 -left-40 size-[500px] rounded-full bg-white/30 dark:bg-white/5 blur-3xl" />
      <div aria-hidden className="pointer-events-none fixed -bottom-40 -right-40 size-[500px] rounded-full bg-white/30 dark:bg-white/5 blur-3xl" />

      {isSyncing && (
        <Progress
          aria-label="Sincronizando con Supabase"
          className="fixed top-0 inset-x-0 z-[1000] h-1"
        />
      )}

      <div className="relative max-w-6xl mx-auto px-4 md:px-6 pt-4 md:pt-6 space-y-4 md:space-y-6">
        <header className="flex items-center justify-between gap-4">
          <h1 className="text-3xl font-semibold tracking-tight">{VIEW_TITLES[view]}</h1>
          <Button
            type="button"
            variant="glass"
            icon={<UserIcon className="w-4 h-4" />}
            aria-label="Abrir cuenta"
            aria-haspopup="dialog"
            aria-expanded={accountSheetOpen}
            onClick={() => setAccountSheetOpen(true)}
            className="!size-11 !rounded-full"
          />
        </header>

        {/* GUÍA — .panel: pad 12 + inset r16 = 28 */}
        {showGeometryGuide && (
          <Glass role="region" aria-label="Guía de geometría" className="panel animate-fadeIn">
            <div className="flex items-center justify-between gap-3 mb-2 pl-2">
              <span className="text-sm font-semibold flex items-center gap-2 flex-wrap">
                <Info className="w-4 h-4 text-neutral-700 dark:text-neutral-300" />
                Regla concéntrica
                <span className={BADGE}>outer = inner + padding</span>
              </span>
              <button aria-label="Cerrar guía" onClick={() => setShowGeometryGuide(false)} className={CLOSE_BTN}>
                <X className="w-4 h-4" />
              </button>
            </div>
            {/* .panel-inner text-only: pad 12 */}
            <p className={`panel-inner ${INSET} p-3 text-xs leading-relaxed ${T3}`}>
              Superficies neutras de vidrio (pearl frost / smoke glass). El color solo aparece como señal —
              puntos, iconos, anillos y líneas— siempre acompañado de palabras. Panel 28 → grupo 16 → chip 8;
              barra 6 + 22 = 28; fila 8 + 20 = 28; contenedor de filas 12 + 28 = 40.
            </p>
          </Glass>
        )}

        {view === 'ajustes' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
            <Glass role="region" aria-label="Cuenta" className="panel flex flex-col gap-3">
              <div className="px-2 pt-1">
                <h2 className="text-sm font-semibold">Cuenta</h2>
                <p className={`text-xs mt-1 ${T3}`}>Sesión y perfil activo</p>
              </div>
              <div className={`panel-inner ${INSET} p-3 flex items-center gap-3`}>
                <span className={`size-10 rounded-full grid place-items-center ${T2} bg-neutral-200/70 dark:bg-white/10`}>
                  <UserIcon className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <span className={METRIC_LABEL}>Sesión activa</span>
                  <p className={`text-sm truncate ${T1}`}>{currentUser.email}</p>
                </div>
              </div>
              <Button
                icon={<LogOut className="w-4 h-4" />}
                destructive
                onClick={handleSignOut}
                className="self-start"
              >
                Cerrar sesión
              </Button>
            </Glass>

            <Glass role="region" aria-label="Apariencia" className="panel flex flex-col gap-3">
              <div className="px-2 pt-1">
                <h2 className="text-sm font-semibold">Apariencia</h2>
                <p className={`text-xs mt-1 ${T3}`}>Personaliza el aspecto de Habits</p>
              </div>
              <div className={`panel-inner ${INSET} p-3 flex items-center justify-between gap-3`}>
                <span className="flex items-center gap-2 text-sm">
                  {theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                  Modo {theme === 'dark' ? 'oscuro' : 'claro'}
                </span>
                <Button
                  icon={theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  onClick={toggleTheme}
                  aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                >
                  {theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
                </Button>
              </div>
              <div className={`panel-inner ${INSET} p-3 flex items-center justify-between gap-3`}>
                <div>
                  <span className="text-sm font-medium">Guía de geometría</span>
                  <p className={`text-xs mt-0.5 ${T3}`}>Mostrar la guía visual de las superficies</p>
                </div>
                <Switch
                  checked={showGeometryGuide}
                  onCheckedChange={setShowGeometryGuide}
                  aria-label="Mostrar guía de geometría"
                />
              </div>
            </Glass>

            <Glass role="region" aria-label="Sincronización" className="panel flex flex-col gap-3 lg:col-span-2">
              <div className="px-2 pt-1">
                <h2 className="text-sm font-semibold">Sincronización</h2>
                <p className={`text-xs mt-1 ${T3}`}>Estado de conexión y esquema de datos</p>
              </div>
              <div className={`panel-inner ${INSET} p-3 flex flex-wrap items-center justify-between gap-3`}>
                <span className={`flex items-center gap-2 text-sm ${supabaseConnected ? SIGNAL_TEXT.success : SIGNAL_TEXT.warn}`}>
                  <span className={`size-2 rounded-full ${supabaseConnected ? DOT.success : DOT.idle}`} />
                  {isSyncing
                    ? 'Sincronizando…'
                    : supabaseConnected
                    ? 'Supabase conectado'
                    : isSupabaseConfigured
                    ? 'Esperando sincronización'
                    : 'Supabase no configurado'}
                </span>
                <Button
                  icon={<Database className="w-4 h-4" />}
                  onClick={() => setShowSupabaseModal(true)}
                >
                  Ver esquema SQL
                </Button>
              </div>
            </Glass>
          </div>
        ) : view === 'habitos' ? (
          <Glass role="region" aria-label="Mis hábitos" className="panel flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3 px-2 pt-1">
              <div>
                <h2 className="text-sm font-semibold">Mis hábitos</h2>
                <p className={`text-xs mt-1 ${T3}`}>
                  Administra tu rutina y revisa el avance de los últimos siete días.
                </p>
              </div>
              <Button
                icon={<Plus className="w-4 h-4" />}
                variant="filled"
                tint="var(--lg-fill)"
                onClick={openNewHabit}
              >
                Nuevo hábito
              </Button>
            </div>

            {habits.length === 0 ? (
              <div className={`panel-inner ${INSET} p-6 text-center space-y-3`}>
                <Target className={`w-6 h-6 mx-auto ${T2}`} />
                <p className="text-sm font-medium">Aún no tienes hábitos</p>
                <Button
                  icon={<Plus className="w-4 h-4" />}
                  variant="filled"
                  tint="var(--lg-fill)"
                  onClick={openNewHabit}
                >
                  Crear mi primer hábito
                </Button>
              </div>
            ) : (
              <ul className="flex flex-col gap-2">
                {habits.map((habit) => {
                  const IconComponent = ICON_MAP[habit.icon] || Target;
                  const isDone = Boolean(logs[todayKey]?.[habit.id]);
                  const weekCompleted = last7Days.reduce(
                    (total, day) => total + Number(Boolean(logs[day.key]?.[habit.id])),
                    0
                  );
                  return (
                    <li key={habit.id} className={`panel-inner ${INSET} p-3 sm:p-4 flex flex-wrap items-center gap-3`}>
                      <span className={`size-10 shrink-0 rounded-full grid place-items-center ${T2} bg-neutral-200/70 dark:bg-white/10`}>
                        <IconComponent className="w-4 h-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-medium truncate">{habit.title}</h3>
                        <span className="flex items-center gap-1.5 mt-0.5 text-xs">
                          <span className={`size-1.5 rounded-full ${CATEGORY_DOT[habit.category] || CATEGORY_DOT.General}`} />
                          <span className={T3}>{habit.category}</span>
                          <span className={`ml-2 ${T3}`}>
                            <Flame className="inline w-3.5 h-3.5 text-amber-500 mr-1" />
                            {getHabitStreak(habit.id)} días de racha
                          </span>
                        </span>
                      </div>
                      <div className="w-full sm:w-36 flex items-center gap-2 sm:ml-auto">
                        <Progress
                          value={weekCompleted}
                          max={7}
                          aria-label={`${habit.title}: ${weekCompleted} de 7 días`}
                          className="flex-1"
                        />
                        <span className={`text-xs font-mono tabular-nums ${T3}`}>{weekCompleted}/7</span>
                      </div>
                      <Button
                        icon={<Check className="w-4 h-4" />}
                        variant={isDone ? 'filled' : 'glass'}
                        tint="var(--lg-fill)"
                        onClick={() => toggleHabit(habit.id, todayKey)}
                        aria-pressed={isDone}
                        aria-label={isDone ? `Desmarcar ${habit.title} hoy` : `Marcar ${habit.title} como hecho hoy`}
                        className="!h-10 !w-10 !p-0"
                      />
                      <Button
                        icon={<Trash2 className="w-4 h-4" />}
                        destructive
                        onClick={() => handleDeleteHabit(habit)}
                        aria-label={`Eliminar ${habit.title}`}
                        className="!h-10 !w-10 !p-0"
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </Glass>
        ) : view === 'hoy' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6 items-start">
          {/* REGISTRO DIARIO — pad 12 + fila r28 = 40 */}
          <Glass role="region" aria-label="Registro diario" className="lg:col-span-7 rounded-[40px] p-3 flex flex-col gap-2">
            <div className="flex items-start justify-between gap-3 px-3 pt-2 pb-1">
              <div className="min-w-0">
                <span className={SECTION_LABEL}>Registro diario</span>
                <h2 className="text-sm font-semibold capitalize mt-0.5 truncate">
                  {selectedDateKey === todayKey ? 'Hoy · ' : ''}
                  {selectedDayInfo.fullLabel}
                </h2>
              </div>
              <span className={`${STATUS_BADGE} shrink-0 ${T1}`}>
                <span className={`size-2 rounded-full ${DOT[statusOf(selectedDayInfo.pct)]}`} />
                <span className="font-mono tabular-nums">
                  {selectedDayInfo.completed}/{selectedDayInfo.total} · {selectedDayInfo.pct}%
                </span>
              </span>
            </div>
            <Progress
              value={selectedDayInfo.pct}
              max={100}
              aria-label={`Cumplimiento diario: ${selectedDayInfo.pct}%`}
              className="mx-3"
            />

            {/* .panel-inner: pad 8 + chip r8 = 16 */}
            <div className={`panel-inner ${INSET} p-2`}>
              <div className="flex items-center justify-between h-8 mb-1 px-1">
                <span className={METRIC_LABEL}>Selecciona un día</span>
                {selectedDateKey !== todayKey && (
                  <button onClick={() => setSelectedDateKey(todayKey)} className={`pill ${RING}`}>
                    <RotateCcw className="w-3.5 h-3.5" />
                    Volver a hoy
                  </button>
                )}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {last7Days.map((d) => {
                  const isSelected = d.key === selectedDateKey;
                  const stat = getDayCompletion(d.key, 'all');
                  return (
                    <button
                      key={d.key}
                      onClick={() => setSelectedDateKey(d.key)}
                      aria-pressed={isSelected}
                      aria-label={`${d.fullLabel}: ${stat.pct}%`}
                      className={`panel-chip h-16 flex flex-col items-center justify-center gap-0.5 transition-colors ${
                        isSelected ? `${PRESSED} ${T1}` : `${T2} ${HOVER}`
                      } ${RING}`}
                    >
                      <span className={`text-[10px] font-semibold uppercase tracking-wider ${T3}`}>{d.dayNameShort.slice(0, 2)}</span>
                      <span className="text-sm font-semibold font-mono tabular-nums">{d.dayNumber}</span>
                      <span className={`size-1.5 rounded-full ${stat.pct > 0 ? DOT[statusOf(stat.pct)] : 'bg-transparent'}`} />
                    </button>
                  );
                })}
              </div>
            </div>

            {habits.length === 0 ? (
              <div className="rounded-[28px] border-2 border-dashed border-black/[0.10] dark:border-white/[0.18] p-5 text-center space-y-3">
                <Target className={`w-6 h-6 mx-auto ${T2}`} />
                <div>
                  <h3 className="text-sm font-medium">Comienza tu sistema de hábitos</h3>
                  <p className={`text-xs ${T3}`}>Crea tu primer hábito diario para empezar tu racha.</p>
                </div>
                <button onClick={openNewHabit} className={SECONDARY_BTN}>
                  <Plus className="w-4 h-4" />
                  Crear mi primer hábito
                </button>
              </div>
            ) : (
              <ul className="flex flex-col gap-2">
                {habits.map((habit, habitIndex) => {
                  const IconComponent = ICON_MAP[habit.icon] || Target;
                  const isDone = Boolean(logs[selectedDateKey]?.[habit.id]);
                  const streak = getHabitStreak(habit.id);

                  return (
                    <li
                      key={habit.id}
                      data-habit-id={habit.id}
                      aria-posinset={habitIndex + 1}
                      aria-setsize={habits.length}
                      className={`rounded-[28px] p-3 sm:p-4 ${INSET} border ${HAIR} transition-opacity ${
                        draggingHabitId === habit.id ? 'opacity-55' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={`size-10 shrink-0 rounded-full grid place-items-center bg-black/[0.05] dark:bg-white/[0.06] ${T2}`}>
                          <IconComponent className="w-4 h-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className={`text-sm font-medium truncate ${isDone ? `line-through ${T3}` : T1}`}>{habit.title}</h3>
                          <div className={`flex items-center gap-3 mt-0.5 text-xs ${T3}`}>
                            <span className="flex items-center gap-1.5 min-w-0">
                              <span className={`size-1.5 shrink-0 rounded-full ${CATEGORY_DOT[habit.category] || CATEGORY_DOT.General}`} />
                              <span className="truncate">{habit.category}</span>
                            </span>
                            <span className="flex items-center gap-1 shrink-0">
                              <Flame className="w-3.5 h-3.5 text-amber-900 dark:text-amber-200" />
                              <span className="font-mono tabular-nums">{streak}d</span> racha
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label={`Reordenar ${habit.title}. Usa las flechas arriba y abajo para moverlo`}
                          aria-keyshortcuts="ArrowUp ArrowDown"
                          title="Arrastra para reordenar; usa ↑ y ↓ con el teclado"
                          className={`pill-btn shrink-0 touch-none cursor-grab active:cursor-grabbing ${RING}`}
                          onPointerDown={(event) => {
                            if (!event.isPrimary) return;
                            draggedHabitId.current = habit.id;
                            setDraggingHabitId(habit.id);
                            event.currentTarget.setPointerCapture(event.pointerId);
                          }}
                          onPointerMove={(event) => {
                            const sourceId = draggedHabitId.current;
                            if (!sourceId) return;
                            const targetCard = document
                              .elementFromPoint(event.clientX, event.clientY)
                              ?.closest<HTMLElement>('[data-habit-id]');
                            const targetId = targetCard?.dataset.habitId;
                            if (!targetCard || !targetId || targetId === sourceId) return;
                            const bounds = targetCard.getBoundingClientRect();
                            reorderHabit(sourceId, targetId, event.clientY > bounds.top + bounds.height / 2);
                          }}
                          onPointerUp={finishHabitDrag}
                          onPointerCancel={finishHabitDrag}
                          onKeyDown={(event) => {
                            if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
                            event.preventDefault();
                            const nextIndex = habitIndex + (event.key === 'ArrowUp' ? -1 : 1);
                            if (nextIndex < 0 || nextIndex >= habits.length) return;
                            const nextHabit = habits[nextIndex];
                            reorderHabit(
                              habit.id,
                              nextHabit.id,
                              event.key === 'ArrowDown'
                            );
                            setReorderAnnouncement(`${habit.title} movido a la posición ${nextIndex + 1} de ${habits.length}.`);
                          }}
                        >
                          <GripVertical className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          onClick={() => toggleHabit(habit.id, selectedDateKey)}
                          aria-pressed={isDone}
                          aria-label={isDone ? `Desmarcar ${habit.title}` : `Marcar ${habit.title} como hecho`}
                          title={isDone ? 'Hecho' : 'Marcar'}
                          className={`size-10 shrink-0 rounded-full grid place-items-center transition-all duration-150 active:scale-[0.94] ${RING} ${
                            isDone
                              ? 'bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-black/85 dark:hover:bg-white/90'
                              : `border border-black/[0.10] dark:border-white/[0.18] ${T3} hover:text-neutral-900 dark:hover:text-white ${HOVER}`
                          }`}
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteHabit(habit)}
                          aria-label={`Eliminar ${habit.title}`}
                          title="Eliminar hábito"
                          className="pill-btn pill-btn--danger !size-10 shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className={`mt-3 pt-3 px-1 sm:px-2 border-t ${HAIR} flex items-center justify-between gap-2`}>
                        <span className={`text-[10px] font-semibold uppercase tracking-[0.14em] ${T3}`}>Últimos 7 días</span>
                        <div className="flex items-center gap-1">
                          {last7Days.map((d) => {
                            const doneOnDay = Boolean(logs[d.key]?.[habit.id]);
                            return (
                              <button
                                key={d.key}
                                onClick={() => toggleHabit(habit.id, d.key)}
                                aria-pressed={doneOnDay}
                                aria-label={`${habit.title}, ${d.fullLabel}: ${doneOnDay ? 'hecho' : 'pendiente'}`}
                                className={`size-6 rounded-full text-[10px] font-semibold transition-colors ${RING} ${
                                  doneOnDay ? 'bg-neutral-900 text-white dark:bg-white dark:text-black/85' : `${INSET} ${T3} ${HOVER}`
                                } ${d.key === selectedDateKey ? 'ring-1 ring-sky-700 dark:ring-sky-200' : ''}`}
                              >
                                {d.dayNameShort.slice(0, 1).toUpperCase()}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            <span className="sr-only" aria-live="polite">{reorderAnnouncement}</span>

            <div className="grid grid-cols-2 gap-2">
              <button onClick={markAllForSelectedDate} disabled={habits.length === 0} className={SECONDARY_BTN}>
                <CheckCheck className="w-4 h-4" />
                {selectedDayInfo.pct === 100 ? 'Desmarcar' : 'Marcar todos'}
              </button>
              <button onClick={openNewHabit} className={SECONDARY_BTN}>
                <Plus className="w-4 h-4" />
                Añadir
              </button>
            </div>
          </Glass>

            {/* KPI — cada tarjeta es .panel (28/12) */}
            <div className="lg:col-span-5 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-1 gap-4 md:gap-6">
          <Glass role="region" aria-label="Ritmo semanal" className="panel flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2 px-2 pt-1">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Calendar className="w-4 h-4 text-neutral-700 dark:text-neutral-300" />
                Ritmo semanal
              </h2>
              {deltaBadge}
            </div>
            <div className="px-2">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-semibold tracking-tight font-mono tabular-nums">{analytics.week.totalCompleted}</span>
                <span className={`text-sm ${T3}`}>
                  / <span className="font-mono tabular-nums">{analytics.week.totalPossible}</span> completados
                </span>
              </div>
              <p className={`text-xs mt-1 ${T3}`}>
                <span className="font-mono tabular-nums">{analytics.week.perfectDays}</span> de 7 días al 100%
              </p>
            </div>
            {/* .panel-inner text-only: pad 12 */}
            <div className={`panel-inner ${INSET} p-3 mt-auto flex items-center justify-between text-xs`}>
              <span className={T3}>Estado del ciclo</span>
              <span className={`flex items-center gap-2 font-semibold ${analytics.week.overallPct >= 70 ? SIGNAL_TEXT.success : SIGNAL_TEXT.warn}`}>
                <span className={`size-2 rounded-full ${analytics.week.overallPct >= 70 ? DOT.success : DOT.warn}`} />
                {analytics.week.overallPct >= 70 ? 'Inercia óptima' : 'En consolidación'}
              </span>
            </div>
          </Glass>

          <Glass role="region" aria-label="Índice de consistencia" className="panel flex items-center justify-between gap-3">
            <div className="space-y-2 px-2">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Activity className="w-4 h-4 text-neutral-700 dark:text-neutral-300" />
                Consistencia
              </h2>
              <div>
                <p className="text-lg font-semibold">
                  {analytics[period].overallPct >= 80
                    ? 'Nivel óptimo'
                    : analytics[period].overallPct >= 50
                    ? 'Progreso sólido'
                    : 'Construyendo inercia'}
                </p>
                <p className={`text-xs ${T3}`}>Promedio en {periodDays}</p>
              </div>
              <span className={BADGE}>
                <Zap className="w-3 h-3" />
                {habits.length} hábitos activos
              </span>
            </div>
            <CircularProgressRing pct={analytics[period].overallPct} size={100} />
          </Glass>

          <Glass role="region" aria-label="Racha" className="panel flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 px-2 pt-1">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-900 dark:text-amber-200" />
                Energía y racha
              </h2>
            </div>
            <div className="px-2">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-semibold tracking-tight font-mono tabular-nums">{analytics.year.currentGlobalStreak}</span>
                <span className={`text-sm ${T3}`}>días seguidos (≥80%)</span>
              </div>
              <p className={`text-xs mt-1 ${T3}`}>
                Récord anual: <span className={`font-mono tabular-nums font-semibold ${T1}`}>{analytics.year.bestGlobalStreak} días</span>
              </p>
            </div>
            <div className={`panel-inner ${INSET} p-3 mt-auto flex items-center justify-between text-xs`}>
              <span className={T3}>Cadena de disciplina</span>
              <span className={`flex items-center gap-2 font-semibold ${analytics.year.currentGlobalStreak > 0 ? SIGNAL_TEXT.warn : T2}`}>
                <span className={`size-2 rounded-full ${analytics.year.currentGlobalStreak > 0 ? DOT.warn : DOT.idle}`} />
                {analytics.year.currentGlobalStreak > 0 ? 'Cadena activa' : 'Lista para iniciar'}
              </span>
            </div>
          </Glass>
            </div>
          </div>
        ) : (
          // ANALÍTICAS — .panel: pad 12 + inset r16 = 28
          <Glass role="region" aria-label="Rendimiento y evolución" className="panel flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-2 pt-1">
              <div>
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-neutral-700 dark:text-neutral-300" />
                  Rendimiento y evolución
                </h2>
                <p className={`text-[11px] mt-0.5 ${T3}`}>Diagnóstico de constancia</p>
              </div>
              {/* pad 6 + 32px pill r16 = 22 */}
              <SegmentedControl
                aria-label="Periodo"
                value={period}
                items={[
                  { value: 'week', label: '7D' },
                  { value: 'month', label: '30D' },
                  { value: 'year', label: '365D' }
                ]}
                onValueChange={(value) => {
                  if (value === 'week' || value === 'month' || value === 'year') setPeriod(value);
                }}
                className="self-start sm:self-auto"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
              <div className="lg:col-span-4 flex flex-col gap-3">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar lg:flex-wrap lg:overflow-visible px-1">
              <button onClick={() => setAnalyticsHabitFilter('all')} aria-pressed={analyticsHabitFilter === 'all'} className={`pill shrink-0 ${RING}`}>
                Todos <span className="font-mono tabular-nums">({habits.length})</span>
              </button>
              {habits.map((h) => (
                <button key={h.id} onClick={() => setAnalyticsHabitFilter(h.id)} aria-pressed={analyticsHabitFilter === h.id} className={`pill shrink-0 ${RING}`}>
                  <span className={`size-1.5 rounded-full ${CATEGORY_DOT[h.category] || CATEGORY_DOT.General}`} />
                  {h.title}
                </button>
              ))}
            </div>

            {/* FEEDBACK — .panel-inner: pad 8 + chip r8 = 16 */}
            <div className={`panel-inner ${INSET} p-2 space-y-2`}>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 px-2 pt-1">
                <div className="min-w-0">
                  <span className={`${SECTION_LABEL} flex items-center gap-1.5`}>
                    <Sparkles className="w-3.5 h-3.5 text-neutral-700 dark:text-neutral-300" />
                    Feedback · últimos {periodDays}
                  </span>
                  <h3 className="text-sm font-semibold mt-1">{activeFeedback.headline}</h3>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {period === 'week' && deltaBadge}
                  <span className={`${STATUS_BADGE} ${T1}`}>
                    <span className="font-mono tabular-nums">{analytics[period].overallPct}%</span> global
                  </span>
                </div>
              </div>
              <p className={`px-2 pb-1 text-xs leading-relaxed ${T3}`}>{activeFeedback.summary}</p>

              {activeFeedback.best && activeFeedback.weakest && habits.length > 1 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                  {[
                    { label: 'Hábito más fuerte', Icon: Award, h: activeFeedback.best, s: 'success' as const },
                    { label: 'Requiere atención', Icon: AlertCircle, h: activeFeedback.weakest, s: 'warn' as const }
                  ].map(({ label, Icon, h, s }) => (
                    <div key={label} className={`panel-chip bg-black/[0.04] dark:bg-black/[0.20] border ${HAIR} px-3 py-2 flex items-center justify-between gap-2`}>
                      <div className="min-w-0">
                        <span className={`text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1 ${SIGNAL_TEXT[s]}`}>
                          <Icon className="w-3.5 h-3.5" /> {label}
                        </span>
                        <p className="text-xs font-medium truncate mt-0.5">{h.title}</p>
                      </div>
                      <span className="flex items-center gap-1.5 font-mono tabular-nums text-sm shrink-0">
                        <span className={`size-2 rounded-full ${DOT[s]}`} />
                        {h.pct}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

              </div>
              <div className="lg:col-span-8 flex flex-col gap-3">
            {/* VISTA SEMANA */}
            {period === 'week' && (
              <>
                {/* .panel-inner text-only: pad 12 */}
                <div className={`panel-inner ${INSET} p-3 space-y-3`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
                    <div>
                      <h4 className="text-sm font-semibold">Evolución diaria</h4>
                      <p className={`text-xs ${T3}`}>Toca un punto para inspeccionar o editar ese día</p>
                    </div>
                    <span className={BADGE}>
                      <span className="font-mono tabular-nums">{analytics.week.perfectDays}</span> de 7 al 100%
                    </span>
                  </div>

                  <div className="relative w-full h-44 sm:h-52 pt-2">
                    <svg className="w-full h-full overflow-visible" viewBox="0 0 700 180" preserveAspectRatio="none" role="img" aria-label="Cumplimiento diario de los últimos 7 días">
                      {[35, 90, 145].map((y) => (
                        <line key={y} x1="30" y1={y} x2="670" y2={y} stroke="currentColor" strokeDasharray="4 4" strokeWidth="1" className="text-black/[0.10] dark:text-white/[0.14]" />
                      ))}
                      {[
                        ['100%', 38],
                        ['50%', 93],
                        ['0%', 148]
                      ].map(([t, y]) => (
                        <text key={t} x="24" y={y} textAnchor="end" fontSize="9" fontWeight="600" fill="currentColor" className={`${T3} font-mono`}>
                          {t}
                        </text>
                      ))}

                      {weekSpline.points.map((p: any) => (
                        <line
                          key={`vline-${p.key}`}
                          x1={p.x}
                          y1="35"
                          x2={p.x}
                          y2="145"
                          stroke="currentColor"
                          strokeDasharray="2 3"
                          strokeWidth="1"
                          className={p.key === selectedDateKey ? 'text-neutral-700/50 dark:text-neutral-300/50' : 'text-black/[0.05] dark:text-white/[0.08]'}
                        />
                      ))}

                      {weekSpline.pathD && (
                        <path d={weekSpline.pathD} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-neutral-700 dark:text-neutral-300" />
                      )}

                      {weekSpline.points.map((p: any) => {
                        const isSelected = p.key === selectedDateKey;
                        return (
                          <g key={p.key} onClick={() => setSelectedDateKey(p.key)} className="cursor-pointer group select-none">
                            <circle cx={p.x} cy={p.y} r="22" fill="transparent" />
                            <circle
                              cx={p.x}
                              cy={p.y}
                              r={isSelected ? 6 : 4.5}
                              strokeWidth="2"
                              className={`stroke-sky-700 dark:stroke-sky-300 ${isSelected ? 'fill-sky-700 dark:fill-sky-300' : 'fill-[#c8c8cd] dark:fill-[#1e1e20]'}`}
                            />
                            <g transform={`translate(${p.x}, ${p.y <= 55 ? p.y + 24 : p.y - 18})`}>
                              <rect x="-20" y="-10" width="40" height="20" rx="10" className={isSelected ? 'fill-neutral-900 dark:fill-white' : 'fill-black/[0.06] dark:fill-white/[0.10]'} />
                              <text
                                x="0"
                                y="1"
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fontSize="10"
                                fontWeight="600"
                                fontFamily="ui-monospace, monospace"
                                className={isSelected ? 'fill-white dark:fill-black/85' : 'fill-neutral-900 dark:fill-white'}
                              >
                                {p.pct}%
                              </text>
                            </g>
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  <div className="grid grid-cols-7 gap-1">
                    {analytics.week.dailySeries.map((day) => (
                      <button
                        key={day.key}
                        onClick={() => setSelectedDateKey(day.key)}
                        aria-pressed={day.key === selectedDateKey}
                        title={day.fullLabel}
                        className={`pill !px-0 w-full font-mono ${RING}`}
                      >
                        {day.dayNameShort.slice(0, 2).toUpperCase()} {day.dayNumber}
                      </button>
                    ))}
                  </div>
                </div>

                <div className={`panel-inner ${INSET} p-3 space-y-3`}>
                  <div className="flex items-center justify-between gap-2 px-1">
                    <h4 className="text-sm font-semibold">Cumplimiento por hábito</h4>
                    <span className={`text-xs ${T3}`}>Últimos 7 días</span>
                  </div>
                  <div className="space-y-3 px-1">
                    {analytics.week.habitBreakdown.map((h) => {
                      const s = h.pct >= 70 ? 'success' : 'warn';
                      return (
                        <div key={h.id} className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="flex items-center gap-2 min-w-0">
                              <span className={`size-1.5 shrink-0 rounded-full ${CATEGORY_DOT[h.category] || CATEGORY_DOT.General}`} />
                              <span className={`font-medium truncate ${T1}`}>{h.title}</span>
                            </span>
                            <span className={`font-mono tabular-nums shrink-0 ${T3}`}>
                              {h.doneCount}/7 · <span className={`font-semibold ${SIGNAL_TEXT[s]}`}>{h.pct}%</span>
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-black/[0.10] dark:bg-white/[0.20] overflow-hidden">
                            <div style={{ width: `${Math.max(h.pct, 2)}%` }} className="h-full rounded-full bg-neutral-900 dark:bg-white transition-all duration-500" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* VISTA MES */}
            {period === 'month' && (
              <>
                {/* .panel-inner: pad 8 + chip r8 = 16 */}
                <div className={`panel-inner ${INSET} p-2 space-y-2`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-2 pt-1">
                    <div>
                      <h4 className="text-sm font-semibold">Matriz mensual</h4>
                      <p className={`text-xs ${T3}`}>Selecciona una casilla para editar esa fecha</p>
                    </div>
                    <div className={`flex items-center gap-1.5 text-[11px] font-mono ${T3}`} aria-hidden>
                      <span>0%</span>
                      {[0, 30, 60, 100].map((p) => (
                        <span key={p} className={`size-3 rounded-[3px] ${heat(p)}`} />
                      ))}
                      <span>100%</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-6 sm:grid-cols-10 gap-1">
                    {analytics.month.dailySeries.map((day) => {
                      const isSelected = day.key === selectedDateKey;
                      return (
                        <button
                          key={day.key}
                          onClick={() => setSelectedDateKey(day.key)}
                          aria-pressed={isSelected}
                          title={`${day.fullLabel}: ${day.completed}/${day.total} (${day.pct}%)`}
                          className={`panel-chip py-2 flex flex-col items-center justify-center transition-all ${heat(day.pct)} ${
                            isSelected ? 'ring-2 ring-sky-700 dark:ring-sky-200' : 'hover:opacity-80'
                          } ${RING}`}
                        >
                          <span className="text-[10px] uppercase font-semibold">{day.monthShort}</span>
                          <span className="text-xs font-semibold font-mono tabular-nums">{day.dayNumber}</span>
                          <span className="text-[10px] font-mono tabular-nums">{day.pct}%</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {kpi('Check-ins', <>{analytics.month.totalCompleted}<span className={`text-xs ${T3}`}>/{analytics.month.totalPossible}</span></>, 'en 30 días')}
                  {kpi('Días perfectos', analytics.month.perfectDays, 'al 100%', 'success')}
                  {kpi('Promedio', `${analytics.month.overallPct}%`, 'mensual', statusOf(analytics.month.overallPct))}
                </div>
              </>
            )}

            {/* VISTA AÑO */}
            {period === 'year' && (
              <>
                <div className={`panel-inner ${INSET} p-3 space-y-3`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
                    <div>
                      <h4 className="text-sm font-semibold">Mapa anual de consistencia</h4>
                      <p className={`text-xs ${T3}`}>Pasa el cursor sobre cualquier día</p>
                    </div>
                    <span className={`${STATUS_BADGE} ${T1}`}>
                      {hoveredDayInfo ? (
                        <>
                          <span className={`size-2 rounded-full ${DOT[statusOf(hoveredDayInfo.pct)]}`} />
                          <span className="capitalize">{hoveredDayInfo.fullLabel}</span>
                          <span className="font-mono tabular-nums">{hoveredDayInfo.pct}%</span>
                        </>
                      ) : (
                        <>
                          <span className="font-mono tabular-nums">{analytics.year.totalCompleted}</span> cumplidos este año
                        </>
                      )}
                    </span>
                  </div>
                  <div className="overflow-x-auto pb-1">
                    <div className="grid grid-rows-7 grid-flow-col gap-1 min-w-[640px]">
                      {analytics.year.dailySeries.map((day) => (
                        <button
                          key={day.key}
                          onClick={() => setSelectedDateKey(day.key)}
                          onMouseEnter={() => setHoveredDayInfo(day)}
                          onMouseLeave={() => setHoveredDayInfo(null)}
                          aria-label={`${day.fullLabel}: ${day.pct}%`}
                          className={`size-3 rounded-[3px] ${heat(day.pct)} ${
                            day.key === selectedDateKey ? 'ring-2 ring-sky-700 dark:ring-sky-200' : ''
                          } ${RING}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className={`panel-inner ${INSET} p-3 space-y-3`}>
                  <div className="flex items-center justify-between gap-2 px-1">
                    <h4 className="text-sm font-semibold">Mes a mes</h4>
                    <span className={`text-xs ${T3}`}>Últimos 12 meses</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1.5 items-end h-36">
                    {analytics.year.monthlyBars.map((m) => (
                      <div key={m.key} className="h-full flex flex-col items-center justify-end gap-1.5">
                        <span className={`text-[10px] font-mono tabular-nums ${T3}`}>{m.pct}%</span>
                        <div className="w-full max-w-3 h-24 rounded-full bg-black/[0.10] dark:bg-white/[0.20] flex items-end overflow-hidden">
                          <div style={{ height: `${Math.max(m.pct, 4)}%` }} className="w-full rounded-full bg-neutral-900 dark:bg-white transition-all duration-500" />
                        </div>
                        <span className={`text-[10px] font-semibold uppercase ${T3}`}>{m.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {kpi('Total anual', analytics.year.totalCompleted, 'hábitos cumplidos')}
                  {kpi('Mejor racha', `${analytics.year.bestGlobalStreak}d`, 'días ≥80% seguidos', 'warn')}
                  {kpi('Días perfectos', analytics.year.perfectDays, 'de los últimos 365', 'success')}
                </div>
              </>
            )}
              </div>
            </div>
          </Glass>
        )}
      </div>

      <nav
        aria-label="Navegación principal"
        className="fixed left-1/2 z-[900] -translate-x-1/2"
        style={{ bottom: 'calc(env(safe-area-inset-bottom) + 1.5rem)' }}
      >
        <TabBar
          className="habit-dock"
          aria-label="Secciones"
          value={view}
          items={[
            { value: 'hoy', label: 'Hoy', icon: <CheckCheck /> },
            { value: 'habitos', label: 'Hábitos', icon: <Target /> },
            { value: 'progreso', label: 'Progreso', icon: <BarChart3 /> },
            { value: 'ajustes', label: 'Ajustes', icon: <Settings2 /> }
          ]}
          onValueChange={(value) => {
            if (value === 'hoy' || value === 'habitos' || value === 'progreso' || value === 'ajustes') {
              setView(value);
            }
          }}
        />
      </nav>

      <Sheet
        open={accountSheetOpen}
        onOpenChange={setAccountSheetOpen}
        title="Cuenta"
        closeButton
        fullWidth
      >
        <div className="flex flex-col gap-4 p-4">
          <div className={`panel-inner ${INSET} p-4 flex items-center gap-3`}>
            <span className={`size-11 shrink-0 rounded-full grid place-items-center ${T2} bg-neutral-200/70 dark:bg-white/10`}>
              <UserIcon className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <span className={METRIC_LABEL}>Sesión activa</span>
              <p className={`text-sm truncate ${T1}`}>{currentUser.email}</p>
            </div>
          </div>
          <Button
            icon={<LogOut className="w-4 h-4" />}
            destructive
            onClick={handleSignOut}
            className="w-full"
          >
            Cerrar sesión
          </Button>
        </div>
      </Sheet>

      <Modal
        open={showNewHabitModal}
        onOpenChange={setShowNewHabitModal}
        title="Nuevo hábito"
        size="lg"
        footer={
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={() => setShowNewHabitModal(false)}>Cancelar</Button>
            <Button
              type="submit"
              form="new-habit-form"
              variant="filled"
              tint="var(--lg-fill)"
            >
              Guardar
            </Button>
          </div>
        }
      >
        <form id="new-habit-form" onSubmit={handleAddHabit} className="flex flex-col gap-2">
          <span className={`px-3 pt-1 ${SECTION_LABEL}`}>Configuración</span>
          <label htmlFor="habit-title" className={`px-3 pt-2 ${METRIC_LABEL}`}>Nombre</label>
          <Input
            id="habit-title"
            type="text"
            required
            maxLength={80}
            autoFocus
            placeholder="Ej. Meditación matutina 15 min"
            value={newHabitTitle}
            onValueChange={setNewHabitTitle}
            size="lg"
            className="!max-w-none"
          />

          <span className={`px-3 pt-2 ${METRIC_LABEL}`}>Categoría</span>
          <div className="flex flex-wrap gap-2 px-1">
            {['Salud Física', 'Mente', 'Enfoque', 'Vitalidad', 'Descanso'].map((cat) => (
              <Button
                type="button"
                key={cat}
                size="sm"
                variant={newHabitCategory === cat ? 'filled' : 'glass'}
                tint="var(--lg-fill)"
                onClick={() => setNewHabitCategory(cat)}
                aria-pressed={newHabitCategory === cat}
                icon={<span className={`size-1.5 rounded-full ${CATEGORY_DOT[cat]}`} />}
              >
                {cat}
              </Button>
            ))}
          </div>

          <span className={`px-3 pt-2 ${METRIC_LABEL}`}>Icono</span>
          <div className="flex flex-wrap gap-1 px-1">
            {Object.keys(ICON_MAP).map((iconKey) => {
              const IconComp = ICON_MAP[iconKey];
              return (
                <Button
                  type="button"
                  key={iconKey}
                  onClick={() => setNewHabitIcon(iconKey)}
                  aria-pressed={newHabitIcon === iconKey}
                  aria-label={`Icono ${iconKey}`}
                  icon={<IconComp className="w-4 h-4" />}
                  size="md"
                  variant={newHabitIcon === iconKey ? 'filled' : 'glass'}
                  tint="var(--lg-fill)"
                />
              );
            })}
          </div>
        </form>
      </Modal>

      <Dialog
        open={Boolean(deleteCandidate)}
        onOpenChange={(open) => {
          if (!open) setDeleteCandidate(null);
        }}
        title={deleteCandidate ? `¿Eliminar “${deleteCandidate.title}”?` : '¿Eliminar hábito?'}
        description="Se perderán sus registros asociados. Esta acción no se puede deshacer."
        actions={
          <>
            <Button onClick={() => setDeleteCandidate(null)}>Cancelar</Button>
            <Button destructive onClick={confirmDeleteHabit}>Eliminar</Button>
          </>
        }
      />

      <Modal
        open={showSupabaseModal}
        onOpenChange={setShowSupabaseModal}
        title={
          <span className="inline-flex items-center gap-2">
            <Database className="w-4 h-4 text-neutral-700 dark:text-neutral-300" />
            Esquema SQL para Supabase
          </span>
        }
        size="lg"
        footer={
          <Button onClick={() => setShowSupabaseModal(false)}>Cerrar</Button>
        }
      >
        <div className="space-y-3">
          <p className={`text-xs ${T3}`}>Copia y pega este script en el SQL Editor de tu proyecto.</p>
          <div className={`panel-inner ${INSET} p-2 space-y-2`}>
            <div className="flex items-center justify-between gap-2 pl-2">
              <span className={`text-xs font-mono truncate ${T3}`}>supabase_habits_schema.sql</span>
              <Button
                size="sm"
                icon={copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                onClick={() => {
                  navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
                  setCopiedSql(true);
                  setTimeout(() => setCopiedSql(false), 2000);
                }}
                aria-pressed={copiedSql}
              >
                {copiedSql ? 'Copiado' : 'Copiar SQL'}
              </Button>
            </div>
            <pre className={`panel-chip text-xs font-mono overflow-x-auto leading-relaxed max-h-72 p-3 bg-black/[0.05] dark:bg-black/[0.30] ${T2}`}>
              {SUPABASE_SCHEMA_SQL}
            </pre>
          </div>
        </div>
      </Modal>

      {toast && (
        <Glass
          role="status"
          aria-live="polite"
          className={`!fixed bottom-4 left-1/2 z-[1100] -translate-x-1/2 w-[calc(100%-2rem)] max-w-sm rounded-full px-4 py-3 text-xs font-semibold flex items-center gap-2 ${
            toast.type === 'success' ? SIGNAL_TEXT.success : SIGNAL_TEXT.danger
          }`}
        >
          {toast.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{toast.message}</span>
        </Glass>
      )}
    </div>
  );
}
