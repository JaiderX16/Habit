import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Check,
  Plus,
  Flame,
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
  Award,
  Activity,
  AlertCircle,
  Copy,
  CheckCircle2,
  User as UserIcon,
  Moon,
  Zap,
  CheckCheck,
  GripVertical,
  BarChart3,
  Cloud,
  Compass,
  Crown,
  Pencil,
  ListTodo
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import type { Habit, Logs, Signal } from './utils/types';
import { AuthView } from './components/AuthView';
import { useTheme } from './lib/use-theme';
import { inTrial, usePro } from './lib/pro';
import { ProView } from './components/ProView';
import { CheckCircle, Section, Tiles } from './components/ios';
import { TasksView } from './components/TasksView';
import { useTasks } from './lib/tasks';
import { usePomodoro } from './lib/pomodoro';
import {
  Button,
  Dialog,
  Glass,
  Input,
  Menu,
  Modal,
  Progress,
  SegmentedControl,
  Sheet,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  Spinner,
  Switch,
  TabBar
} from '../glisse/src';

// 100% → éxito, ≥60 → ok, >0 → aviso, 0 → idle
const statusOf = (pct: number): Signal => (pct === 100 ? 'success' : pct >= 60 ? 'ok' : pct > 0 ? 'warn' : 'idle');
const DOT: Record<Signal, string> = { success: 'bg-green', ok: 'bg-accent', warn: 'bg-orange', idle: 'bg-transparent' };
const VIEW_TITLES = {
  hoy: 'Hoy',
  habitos: 'Hábitos',
  tareas: 'Tareas',
  progreso: 'Progreso',
  filosofia: 'Filosofía',
  ajustes: 'Ajustes'
} as const;
type View = keyof typeof VIEW_TITLES;
const isView = (v: unknown): v is View => typeof v === 'string' && v in VIEW_TITLES;
// Intensidad del acento para mapas de calor.
const heat = (pct: number) =>
  pct === 0 ? 'bg-fill text-label-2' : pct < 40 ? 'bg-accent/25' : pct < 75 ? 'bg-accent/55' : 'bg-accent text-white';
// Botones de 44px (glisse lg = 40px).
const BUTTON_44 = { '--lg-control-size': '44px' } as React.CSSProperties;
const BUTTON_48 = { '--lg-control-size': '48px' } as React.CSSProperties;
const CATEGORIES = ['Salud Física', 'Mente', 'Enfoque', 'Vitalidad', 'Descanso'];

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

// Caché local por usuario. v3: las v2 podían tener hábitos de otra cuenta del mismo navegador.
const cacheKey = {
  habits: (userId: string) => `mono_habits_v3_${userId}`,
  logs: (userId: string) => `mono_habit_logs_v3_${userId}`,
  order: (userId: string) => `mono_habit_order_${userId}`
};

const readStoredHabitOrder = (userId?: string) => {
  try {
    if (!userId) return [];
    const savedHabits = localStorage.getItem(cacheKey.habits(userId));
    if (savedHabits) {
      const parsed = JSON.parse(savedHabits);
      if (Array.isArray(parsed)) {
        const ids = parsed.map((habit) => habit?.id).filter((id): id is string => typeof id === 'string');
        if (ids.length > 0) return ids;
      }
    }

    const savedOrder = localStorage.getItem(cacheKey.order(userId));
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

function CircularProgressRing({ pct, size = 64, strokeWidth = 7 }: { pct: number; size?: number; strokeWidth?: number }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} strokeWidth={strokeWidth} fill="none" className="stroke-fill-strong" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={circumference - (pct / 100) * circumference}
          strokeLinecap="round"
          fill="none"
          className="stroke-accent transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <span className="absolute text-footnote font-semibold tabular-nums">{pct}%</span>
    </div>
  );
}

function HeatLegend() {
  return (
    <span className="flex items-center gap-2" aria-hidden>
      Menos
      {[0, 30, 60, 100].map((p) => (
        <span key={p} className={`size-3 rounded-[4px] ${heat(p)}`} />
      ))}
      Más
    </span>
  );
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="ios-group flex flex-col items-center gap-1 px-6 py-12 text-center">
      <span className="ios-icon mb-3 !size-14 !rounded-2xl">
        <Target className="!size-7" />
      </span>
      <p className="text-headline">Sin hábitos todavía</p>
      <p className="text-subhead text-label-2">Crea tu primer hábito para empezar una racha.</p>
      <Button variant="filled" icon={<Plus />} onClick={onCreate} className="mt-4">
        Nuevo hábito
      </Button>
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
  with check (auth.uid() = user_id);

-- 5. Suscripciones Pro (solo las escribe la Edge Function mp-webhook)
create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status text not null,
  method text not null,
  resource_id text not null,
  interval text,
  next_payment_date timestamptz,
  trial_ends_at timestamptz,
  updated_at timestamptz default now()
);
alter table public.subscriptions add column if not exists trial_ends_at timestamptz;

alter table public.subscriptions enable row level security;

drop policy if exists "Usuarios ven su suscripción" on public.subscriptions;
create policy "Usuarios ven su suscripción"
  on public.subscriptions for select
  using (auth.uid() = user_id);`;

// ============================================================================
// COMPONENTE PRINCIPAL
// ============================================================================

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const LIQUID_GLASS_STORAGE_KEY = 'habits-liquid-glass';
  const [liquidGlassEnabled, setLiquidGlassEnabled] = useState(() => {
    try {
      return localStorage.getItem(LIQUID_GLASS_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.glisseRefraction = liquidGlassEnabled ? 'on' : 'off';

    const reflectedProperties = [
      '--lg-rim-shine',
      '--lg-lens-shine',
      '--lg-field-shine',
      '--lg-glass-dispersion'
    ];

    if (liquidGlassEnabled) {
      reflectedProperties.forEach((property) => root.style.removeProperty(property));
    } else {
      reflectedProperties.forEach((property) => root.style.setProperty(property, '0'));
    }

    try {
      localStorage.setItem(LIQUID_GLASS_STORAGE_KEY, String(liquidGlassEnabled));
    } catch {
      // almacenamiento bloqueado: la preferencia dura solo esta sesión
    }
  }, [liquidGlassEnabled]);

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

  // Vacío hasta saber quién es el usuario: luego se carga su caché local y después Supabase.
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<Logs>({});
  // De quién son los hábitos en memoria: evita guardar los de una cuenta en la caché de otra al cambiar de sesión.
  const [dataOwner, setDataOwner] = useState<string | null>(null);


  const todayKey = useMemo(() => formatDateKey(new Date()), []);
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  const [period, setPeriod] = useState<'week' | 'month' | 'year'>('week');
  const [view, setView] = useState<View>(() => {
    try {
      const savedView = localStorage.getItem('habits-view');
      return isView(savedView) ? savedView : 'hoy';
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
  const analyticsHabitFilterRef = useRef<HTMLDivElement>(null);
  const analyticsHabitDragRef = useRef<{ pointerId: number; x: number; scrollLeft: number; moved: boolean } | null>(null);
  const analyticsHabitSuppressClickRef = useRef(false);

  useEffect(() => {
    if (view !== 'progreso') return;
    const active = analyticsHabitFilterRef.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    active?.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
  }, [analyticsHabitFilter, view]);

  const [showNewHabitSheet, setShowNewHabitSheet] = useState(false);
  const [showSupabaseModal, setShowSupabaseModal] = useState(false);
  const [newHabitTitle, setNewHabitTitle] = useState('');
  const [newHabitCategory, setNewHabitCategory] = useState('Enfoque');
  const [newHabitIcon, setNewHabitIcon] = useState('Target');
  const [copiedSql, setCopiedSql] = useState(false);
  const [hoveredDayInfo, setHoveredDayInfo] = useState<any>(null);

  const [supabaseConnected, setSupabaseConnected] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [deleteCandidate, setDeleteCandidate] = useState<Habit | null>(null);
  // Hábito abierto en la hoja para editar; null = la hoja crea uno nuevo.
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [draggingHabitId, setDraggingHabitId] = useState<string | null>(null);
  const [reorderAnnouncement, setReorderAnnouncement] = useState('');
  const draggedHabitId = useRef<string | null>(null);

  const pro = usePro(currentUser?.id);
  const [tasks, setTasks] = useTasks(currentUser?.id);
  const pomodoro = usePomodoro(currentUser?.id, (taskId) => {
    setToast({ type: 'success', message: '¡Sesión de enfoque completada!' });
    if (taskId) setTasks((ts) => ts.map((t) => (t.id === taskId ? { ...t, pomodoros: t.pomodoros + 1 } : t)));
  });
  const [awaitingPro, setAwaitingPro] = useState(false);

  // Vuelta desde Mercado Pago: limpia la URL y espera al webhook unos segundos.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (!q.has('preapproval_id') && !q.has('payment_type') && !q.has('collection_status')) return;
    window.history.replaceState(null, '', window.location.pathname);
    const failed = ['rejected', 'null'].includes(q.get('collection_status') ?? '');
    setView('filosofia');
    setToast(failed ? { type: 'error', message: 'El pago no se completó.' } : { type: 'success', message: 'Pago recibido. Activando Pro…' });
    if (!failed) setAwaitingPro(true);
  }, []);

  useEffect(() => {
    if (!awaitingPro || pro.isPro) return;
    const poll = window.setInterval(pro.refresh, 3000);
    const stop = window.setTimeout(() => setAwaitingPro(false), 60000);
    return () => {
      window.clearInterval(poll);
      window.clearTimeout(stop);
    };
  }, [awaitingPro, pro.isPro, pro.refresh]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setDeleteCandidate(null);
      setShowNewHabitSheet(false);
      setShowSupabaseModal(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Cargar caché del usuario
  useEffect(() => {
    if (!currentUser || !supabase) return;
    let cachedHabits: Habit[] = [];
    let cachedLogs: Logs = {};
    try {
      const h = JSON.parse(localStorage.getItem(cacheKey.habits(currentUser.id)) ?? '[]');
      const l = JSON.parse(localStorage.getItem(cacheKey.logs(currentUser.id)) ?? '{}');
      if (Array.isArray(h)) cachedHabits = h;
      if (l && typeof l === 'object') cachedLogs = l;
    } catch (e) {
      console.error(e);
    }
    setHabits(cachedHabits);
    setLogs(cachedLogs);
    setDataOwner(currentUser.id);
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
                return { ...prev, ...mappedLogs };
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
    if (!currentUser?.id || dataOwner !== currentUser.id) return;
    try {
      localStorage.setItem(cacheKey.habits(currentUser.id), JSON.stringify(habits));
      localStorage.setItem(cacheKey.order(currentUser.id), JSON.stringify(habits.map(({ id }) => id)));
      localStorage.setItem(cacheKey.logs(currentUser.id), JSON.stringify(logs));
    } catch (e) {
      console.error(e);
    }
  }, [habits, logs, currentUser, dataOwner]);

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
    if (habits.some((habit) => habit.id !== editingHabit?.id && habit.title.toLocaleLowerCase() === title.toLocaleLowerCase())) {
      setToast({ type: 'error', message: 'Ya existe un hábito con ese nombre.' });
      return;
    }

    const fields = { title, category: newHabitCategory.trim() || 'General', icon: newHabitIcon };
    const newHabit: Habit = editingHabit ? { ...editingHabit, ...fields } : { id: `h-${Date.now()}`, ...fields, targetRate: 0.8 };

    setHabits((prev) => {
      const updated = editingHabit ? prev.map((h) => (h.id === newHabit.id ? newHabit : h)) : [...prev, newHabit];
      return updated;
    });

    setNewHabitTitle('');
    setShowNewHabitSheet(false);
    setEditingHabit(null);
    setToast({ type: 'success', message: editingHabit ? 'Hábito actualizado.' : 'Hábito creado correctamente.' });

    syncHabitToSupabase(newHabit, currentUser?.id).then((ok) => {
      if (ok) setSupabaseConnected(true);
    });
  };

  const confirmDeleteHabit = () => {
    if (!deleteCandidate) return;
    const id = deleteCandidate.id;
    setHabits((prev) => {
      const updated = prev.filter((h) => h.id !== id);
      return updated;
    });
    setLogs((prev) => {
      const updated: Logs = {};
      Object.entries(prev).forEach(([dateKey, habitMap]) => {
        const nextMap = { ...habitMap };
        delete nextMap[id];
        updated[dateKey] = nextMap;
      });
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

  // Mapa anual tipo GitHub: columnas = semanas de lunes a domingo; etiqueta de mes donde cambia.
  const yearWeeks = useMemo(() => {
    const series = analytics.year.dailySeries;
    const lead = series.length ? (series[0].date.getDay() + 6) % 7 : 0;
    const cells: ((typeof series)[number] | null)[] = [...Array(lead).fill(null), ...series];
    const weeks: { days: typeof cells; label: string }[] = [];
    for (let i = 0; i < cells.length; i += 7) {
      const days = cells.slice(i, i + 7);
      const first = days.find(Boolean)!;
      const prev = weeks.length ? weeks[weeks.length - 1].days.find(Boolean)! : null;
      weeks.push({ days, label: !prev || prev.date.getMonth() !== first.date.getMonth() ? first.monthShort : '' });
    }
    // La primera etiqueta choca con la siguiente si el mes empieza a menos de 3 semanas.
    const next = weeks.findIndex((w, i) => i > 0 && w.label);
    if (next > 0 && next < 3) weeks[0].label = '';
    return weeks;
  }, [analytics.year.dailySeries]);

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
      <div className="grid min-h-[100dvh] place-items-center">
        <Spinner size="lg" aria-label="Cargando" />
      </div>
    );
  }

  if (!currentUser) {
    return <AuthView onSuccess={() => {}} />;
  }

  const deltaUp = analytics.week.delta >= 0;
  const deltaText = `${deltaUp ? '+' : ''}${analytics.week.delta}% vs. anterior`;
  const isToday = selectedDateKey === todayKey;
  const openNewHabit = () => {
    setEditingHabit(null);
    setNewHabitTitle('');
    setShowNewHabitSheet(true);
  };
  const openEditHabit = (habit: Habit) => {
    setEditingHabit(habit);
    setNewHabitTitle(habit.title);
    setNewHabitCategory(habit.category);
    setNewHabitIcon(habit.icon);
    setShowNewHabitSheet(true);
  };
  const handleSignOut = async () => {
    if (supabase) await supabase.auth.signOut();
    setCurrentUser(null);
    setDataOwner(null);
    setHabits([]);
    setLogs({});
  };
  const syncLabel = isSyncing
    ? 'Sincronizando…'
    : supabaseConnected
    ? 'Conectado'
    : isSupabaseConfigured
    ? 'Pendiente'
    : 'No configurado';
  const habitMeta = (habit: Habit, extra: React.ReactNode) => (
    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-footnote text-label-2">
      <span className="max-w-full truncate">{habit.category}</span>
      <span aria-hidden>·</span>
      <span className="flex shrink-0 items-center gap-0.5">
        <Flame className="size-3.5 text-orange" aria-hidden />
        <span className="tabular-nums">{getHabitStreak(habit.id)}</span>
        <span className="sr-only">días de racha</span>
      </span>
      {extra}
    </span>
  );
  const accountRow = (
    <div className="ios-row">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-fill-strong text-headline uppercase">
        {currentUser.email?.[0] ?? <UserIcon className="size-5" />}
      </span>
      <div className="min-w-0">
        <p className="truncate">{currentUser.email}</p>
        <p className="text-footnote text-label-2">Sesión activa</p>
      </div>
    </div>
  );
  const signOutGroup = (
    <div className="ios-group">
      <button type="button" onClick={handleSignOut} className="ios-row justify-center text-red">
        Cerrar sesión
      </button>
    </div>
  );

  const navItems = [
    { value: 'hoy', label: 'Hoy', icon: <CheckCheck /> },
    { value: 'habitos', label: 'Hábitos', icon: <Target /> },
    { value: 'tareas', label: 'Tareas', icon: <ListTodo /> },
    { value: 'progreso', label: 'Progreso', icon: <BarChart3 /> },
    { value: 'filosofia', label: 'Filosofía', icon: <Compass /> }
  ];
  const userName: string =
    currentUser?.user_metadata?.full_name || currentUser?.user_metadata?.name || currentUser?.email?.split('@')[0] || 'Cuenta';
  const userAvatar: string | undefined = currentUser?.user_metadata?.avatar_url || currentUser?.user_metadata?.picture;
  const selectView = (value: string) => {
    if (isView(value)) setView(value);
  };

  return (
    <div className="min-h-[100dvh] text-label">
      {isSyncing && <Progress aria-label="Sincronizando con Supabase" className="fixed inset-x-0 top-0 z-[1000] h-1" />}

      {/* PC: barra lateral de glisse; móvil y tablet siguen con la TabBar (app-shell la oculta < 1024px).
          16px del borde; en PC el header baja a 16px (lg:pt-1) para alinearse con el panel. */}
      <SidebarProvider breakpoint={1024} className="app-shell" style={{ '--lg-sidebar-inset': '16px' } as React.CSSProperties}>
        <Sidebar aria-label="Navegación principal" value={view} onValueChange={selectView}>
          <SidebarHeader>
            <div className="flex items-center justify-between">
              <span className="px-4 text-title-3 font-semibold">Habits</span>
              <SidebarTrigger aria-label="Mostrar u ocultar barra lateral" />
            </div>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  {navItems.map((item) => (
                    <SidebarMenuItem key={item.value}>
                      <SidebarMenuButton value={item.value}>
                        {item.icon}
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter>
            <SidebarMenu>
              <SidebarMenuItem>
                {/* Sin value: no queda marcada, solo resalta con hover.
                    Avatar de 30px (r 15) en fila de 44px (r 22): 22 - 15 = 7px al borde, concéntrico. */}
                <SidebarMenuButton onClick={() => setView('ajustes')} style={{ paddingInlineStart: 7 }}>
                  {userAvatar ? (
                    <img src={userAvatar} alt="" referrerPolicy="no-referrer" className="size-[30px] rounded-full object-cover" />
                  ) : (
                    <span className="grid size-[30px] shrink-0 place-items-center rounded-full bg-accent text-subhead font-semibold text-white" aria-hidden>
                      {userName.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span>{userName}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        </Sidebar>

        <SidebarInset>
      <div
        key={view}
        className="contenedor animate-fadeIn flex flex-col"
        style={{
          gap: 'var(--seccion)',
          paddingTop: 'max(env(safe-area-inset-top), 12px)',
          paddingBottom: 'calc(env(safe-area-inset-bottom) + 120px)'
        }}
      >
        <header className="flex items-end justify-between gap-3 px-1 pt-3 lg:pt-1">
          <div className="min-w-0">
            <h1 className="text-[24px] leading-8 font-bold lg:text-[32px] lg:leading-10">{VIEW_TITLES[view]}</h1>
          </div>
          <div className="flex shrink-0 gap-2 pb-0.5">
            {(view === 'hoy' || view === 'habitos') && (
              <Button size="lg" style={BUTTON_48} icon={<Plus />} aria-label="Nuevo hábito" onClick={openNewHabit} />
            )}
            <Button
              size="lg"
              style={BUTTON_48}
              icon={<UserIcon />}
              aria-label="Ajustes y cuenta"
              className="lg:!hidden"
              aria-pressed={view === 'ajustes'}
              onClick={() => setView('ajustes')}
            />
          </div>
        </header>

        {view === 'hoy' && (
          <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-x-6 lg:gap-y-12">
            <div className="flex min-w-0 flex-col gap-8 lg:gap-12">
            <div className="ios-group">
              <div className="flex items-center gap-4 p-4 lg:p-6">
                <CircularProgressRing pct={selectedDayInfo.pct} />
                <div className="min-w-0 flex-1">
                  <p className="text-title-2 tabular-nums">
                    {selectedDayInfo.completed} de {selectedDayInfo.total}
                  </p>
                  <p className="text-subhead text-label-2">
                    {isToday ? 'hábitos completados hoy' : 'hábitos completados ese día'}
                  </p>
                </div>
                {!isToday && (
                  <Button size="md" icon={<RotateCcw />} onClick={() => setSelectedDateKey(todayKey)}>
                    Hoy
                  </Button>
                )}
              </div>
              <div className="mx-4 h-px scale-y-50 bg-separator" />
              <div className="grid grid-cols-7 px-2 py-3">
                {last7Days.map((d) => {
                  const isSelected = d.key === selectedDateKey;
                  const stat = getDayCompletion(d.key, 'all');
                  return (
                    <button
                      key={d.key}
                      type="button"
                      onClick={() => setSelectedDateKey(d.key)}
                      aria-pressed={isSelected}
                      aria-label={`${d.fullLabel}: ${stat.pct}%`}
                      className="flex flex-col items-center gap-1 rounded-xl py-1"
                    >
                      <span className="text-caption-2 font-semibold uppercase text-label-2">{d.dayNameShort.slice(0, 1)}</span>
                      <span
                        className={`grid size-9 place-items-center rounded-full text-callout tabular-nums transition-colors ${
                          isSelected
                            ? 'bg-accent font-semibold text-white'
                            : d.key === todayKey
                            ? 'font-semibold text-accent'
                            : 'active:bg-fill'
                        }`}
                      >
                        {d.dayNumber}
                      </span>
                      <span className={`size-1.5 rounded-full ${DOT[statusOf(stat.pct)]}`} />
                    </button>
                  );
                })}
              </div>
            </div>

            {habits.length === 0 ? (
              <EmptyState onCreate={openNewHabit} />
            ) : (
              <section>
                <h2 className="ios-section-header">Hábitos</h2>
                <ul className="ios-group">
                  {habits.map((habit, habitIndex) => {
                    const isDone = Boolean(logs[selectedDateKey]?.[habit.id]);
                    return (
                      <li
                        key={habit.id}
                        data-habit-id={habit.id}
                        aria-posinset={habitIndex + 1}
                        aria-setsize={habits.length}
                        onClick={() => toggleHabit(habit.id, selectedDateKey)}
                        className={`ios-row cursor-pointer pr-5 transition-opacity ${draggingHabitId === habit.id ? 'opacity-50' : ''}`}
                      >
                        <button
                          type="button"
                          aria-label={`Reordenar ${habit.title}. Usa las flechas arriba y abajo para moverlo`}
                          aria-keyshortcuts="ArrowUp ArrowDown"
                          title="Arrastra para reordenar"
                          className="-my-2 -ml-3 grid size-11 shrink-0 cursor-grab touch-none place-items-center rounded-full text-label-3 active:cursor-grabbing"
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
                          onClick={(event) => event.stopPropagation()}
                          onPointerUp={finishHabitDrag}
                          onPointerCancel={finishHabitDrag}
                          onKeyDown={(event) => {
                            if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
                            event.preventDefault();
                            const nextIndex = habitIndex + (event.key === 'ArrowUp' ? -1 : 1);
                            if (nextIndex < 0 || nextIndex >= habits.length) return;
                            reorderHabit(habit.id, habits[nextIndex].id, event.key === 'ArrowDown');
                            setReorderAnnouncement(`${habit.title} movido a la posición ${nextIndex + 1} de ${habits.length}.`);
                          }}
                        >
                          <GripVertical className="size-5" aria-hidden />
                        </button>
                        <div className="min-w-0 flex-1">
                          <p className={`truncate transition-colors ${isDone ? 'text-label-2' : ''}`}>{habit.title}</p>
                          {habitMeta(habit, null)}
                        </div>
                        <CheckCircle
                          done={isDone}
                          label={isDone ? `Desmarcar ${habit.title}` : `Marcar ${habit.title} como hecho`}
                          onClick={() => toggleHabit(habit.id, selectedDateKey)}
                        />
                      </li>
                    );
                  })}
                </ul>
                <span className="sr-only" aria-live="polite">{reorderAnnouncement}</span>
                <div className="ios-group mt-3">
                  <button type="button" onClick={markAllForSelectedDate} className="ios-row text-accent">
                    <CheckCheck className="size-5" aria-hidden />
                    {selectedDayInfo.pct === 100 ? 'Desmarcar todos' : 'Marcar todos como hechos'}
                  </button>
                </div>
              </section>
            )}
            </div>

            <div className="flex min-w-0 flex-col gap-8 lg:sticky lg:top-6 lg:gap-12">
            <Section title="Resumen" footer="La racha cuenta los días con al menos el 80 % de los hábitos completados.">
              <Tiles
                className="ios-tiles-side"
                items={[
                  {
                    label: 'Semana',
                    value: `${analytics.week.overallPct}%`,
                    note: deltaText,
                    noteClass: deltaUp ? 'text-green' : 'text-red'
                  },
                  {
                    label: 'Racha',
                    value: `${analytics.year.currentGlobalStreak} d`,
                    note: `Récord ${analytics.year.bestGlobalStreak} d`
                  },
                  { label: 'Días al 100%', value: analytics.week.perfectDays, note: 'de 7' }
                ]}
              />
            </Section>
            </div>
          </div>
        )}

        {view === 'habitos' && (
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-8 lg:max-w-3xl lg:gap-12">
          {habits.length === 0 ? (
            <EmptyState onCreate={openNewHabit} />
          ) : (
            <Section
              title="Mis hábitos"
              footer="Marca y reordena tus hábitos desde Hoy."
              // Sin recorte: el menú de cada fila se despliega fuera de la tarjeta.
              className="[&>.ios-group]:overflow-visible"
            >
              <ul>
                {habits.map((habit) => {
                  const weekCompleted = last7Days.reduce(
                    (total, day) => total + Number(Boolean(logs[day.key]?.[habit.id])),
                    0
                  );
                  return (
                    <li key={habit.id} className="ios-row">
                      <div className="min-w-0 flex-1">
                        <p className="truncate">{habit.title}</p>
                        {habitMeta(
                          habit,
                          <>
                            <span aria-hidden>·</span>
                            <span className="shrink-0 tabular-nums">{weekCompleted}/7 sem.</span>
                          </>
                        )}
                      </div>
                      <Menu
                        aria-label={`Opciones de ${habit.title}`}
                        align="end"
                        style={BUTTON_44}
                        className="-my-2"
                        items={[
                          { label: 'Editar', icon: <Pencil />, onSelect: () => openEditHabit(habit) },
                          {
                            label: 'Ver progreso',
                            icon: <BarChart3 />,
                            onSelect: () => {
                              setAnalyticsHabitFilter(habit.id);
                              setView('progreso');
                            }
                          },
                          'separator',
                          { label: 'Eliminar', icon: <Trash2 />, destructive: true, onSelect: () => setDeleteCandidate(habit) }
                        ]}
                      />
                    </li>
                  );
                })}
              </ul>
            </Section>
          )}
          </div>
        )}

        {view === 'progreso' && (
          <>
            <SegmentedControl
              aria-label="Periodo"
              value={period}
              items={[
                { value: 'week', label: '7 días' },
                { value: 'month', label: '30 días' },
                { value: 'year', label: '365 días' }
              ]}
              onValueChange={(value) => {
                if (value === 'week' || value === 'month' || value === 'year') setPeriod(value);
              }}
              className="-mt-2 w-[260px] max-w-full self-center"
            />

            {habits.length > 1 && (
              <div
                ref={analyticsHabitFilterRef}
                className="no-scrollbar flex w-full gap-2 overflow-x-auto overflow-y-visible px-1 py-2 -mx-1 -my-2 cursor-grab select-none active:cursor-grabbing"
                role="group"
                aria-label="Filtrar por hábito"
                onPointerDown={(event) => {
                  if (!event.isPrimary || event.button !== 0) return;
                  analyticsHabitDragRef.current = {
                    pointerId: event.pointerId,
                    x: event.clientX,
                    scrollLeft: event.currentTarget.scrollLeft,
                    moved: false
                  };
                  event.currentTarget.setPointerCapture(event.pointerId);
                  analyticsHabitSuppressClickRef.current = false;
                }}
                onPointerMove={(event) => {
                  const drag = analyticsHabitDragRef.current;
                  if (!drag || drag.pointerId !== event.pointerId) return;
                  const distance = event.clientX - drag.x;
                  if (Math.abs(distance) > 5) drag.moved = true;
                  if (drag.moved) {
                    event.currentTarget.scrollLeft = drag.scrollLeft - distance;
                    analyticsHabitSuppressClickRef.current = true;
                  }
                }}
                onPointerUp={(event) => {
                  const drag = analyticsHabitDragRef.current;
                  if (!drag || drag.pointerId !== event.pointerId) return;
                  analyticsHabitDragRef.current = null;
                  if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                    event.currentTarget.releasePointerCapture(event.pointerId);
                  }
                  if (!drag.moved) analyticsHabitSuppressClickRef.current = false;
                }}
                onPointerCancel={() => {
                  analyticsHabitDragRef.current = null;
                  analyticsHabitSuppressClickRef.current = false;
                }}
                onClickCapture={(event) => {
                  if (!analyticsHabitSuppressClickRef.current) return;
                  event.preventDefault();
                  event.stopPropagation();
                  analyticsHabitSuppressClickRef.current = false;
                }}
              >
                {[{ id: 'all', title: 'Todos' }, ...habits].map((h) => (
                  <Button
                    key={h.id}
                    size="lg"
                    variant={analyticsHabitFilter === h.id ? 'filled' : 'glass'}
                    aria-pressed={analyticsHabitFilter === h.id}
                    onClick={() => setAnalyticsHabitFilter(h.id)}
                    className="shrink-0 px-5"
                  >
                    <span className="block max-w-44 truncate">{h.title}</span>
                  </Button>
                ))}
              </div>
            )}

            <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-x-6 lg:gap-y-12">
              <div className="order-1 flex min-w-0 flex-col gap-8 lg:order-2 lg:sticky lg:top-6 lg:gap-12">
            <Section title="Análisis">
              <div className="ios-row flex-col !items-start !gap-1">
                <span className="flex w-full items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2 text-headline">
                    <Sparkles className="size-4 shrink-0 text-accent" aria-hidden />
                    <span className="truncate">{activeFeedback.headline}</span>
                  </span>
                  <span className="shrink-0 text-headline tabular-nums text-accent">{analytics[period].overallPct}%</span>
                </span>
                <p className="text-subhead text-label-2">{activeFeedback.summary}</p>
              </div>
              {activeFeedback.best && activeFeedback.weakest && habits.length > 1 && analyticsHabitFilter === 'all' &&
                [
                  { label: 'Más fuerte', Icon: Award, h: activeFeedback.best, color: 'text-green' },
                  { label: 'Requiere atención', Icon: AlertCircle, h: activeFeedback.weakest, color: 'text-orange' }
                ].map(({ label, Icon, h, color }) => (
                  <div key={label} className="ios-row">
                    <span className={`ios-icon ${color}`}>
                      <Icon aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate">{h.title}</p>
                      <p className="text-footnote text-label-2">{label}</p>
                    </div>
                    <span className="tabular-nums text-label-2">{h.pct}%</span>
                  </div>
                ))}
            </Section>
              </div>

              <div className="order-2 flex min-w-0 flex-col gap-8 lg:order-1 lg:gap-12">
            {period === 'week' && (
              <>
                <Section title="Evolución diaria" footer="Toca un día para verlo en Hoy.">
                  <div className="relative mx-3 mb-2 mt-4">
                    <svg
                      className="h-44 w-full overflow-visible sm:h-52"
                      viewBox="0 0 700 180"
                      preserveAspectRatio="none"
                      role="img"
                      aria-label="Cumplimiento diario de los últimos 7 días"
                    >
                      {[35, 90, 145].map((y) => (
                        <line key={y} x1="0" y1={y} x2="700" y2={y} strokeWidth="1" className="stroke-separator" />
                      ))}
                      {weekSpline.pathD && (
                        <path
                          d={weekSpline.pathD}
                          fill="none"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          vectorEffect="non-scaling-stroke"
                          className="stroke-accent"
                        />
                      )}
                    </svg>
                    {/* Puntos en HTML: el SVG se estira (preserveAspectRatio none) y los volvería óvalos. */}
                    {weekSpline.points.map((p: any) => {
                      const isSelected = p.key === selectedDateKey;
                      return (
                        <button
                          key={p.key}
                          type="button"
                          tabIndex={-1}
                          aria-hidden
                          onClick={() => setSelectedDateKey(p.key)}
                          className="absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center"
                          style={{ left: `${(p.x / 700) * 100}%`, top: `${(p.y / 180) * 100}%` }}
                        >
                          <span className={`rounded-full border-[3px] border-accent ${isSelected ? 'size-4 bg-accent' : 'size-3 bg-card'}`} />
                        </button>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-7 px-2 pb-3">
                    {analytics.week.dailySeries.map((day) => {
                      const isSelected = day.key === selectedDateKey;
                      return (
                        <button
                          key={day.key}
                          type="button"
                          onClick={() => setSelectedDateKey(day.key)}
                          aria-pressed={isSelected}
                          aria-label={`${day.fullLabel}: ${day.pct}%`}
                          className="flex flex-col items-center rounded-xl py-1"
                        >
                          <span className={`text-footnote tabular-nums ${isSelected ? 'font-semibold text-accent' : ''}`}>{day.pct}%</span>
                          <span className="text-caption-2 uppercase text-label-2">{day.dayNameShort.slice(0, 2)}</span>
                        </button>
                      );
                    })}
                  </div>
                </Section>

                <Section title="Por hábito">
                  {analytics.week.habitBreakdown.map((h) => (
                    <div key={h.id} className="ios-row flex-col !items-stretch !justify-center !gap-2 pr-5">
                      <span className="flex items-center justify-between gap-3">
                        <span className="truncate">{h.title}</span>
                        <span className="shrink-0 tabular-nums text-label-2">
                          {h.doneCount}/7 · {h.pct}%
                        </span>
                      </span>
                      <Progress value={h.pct} max={100} aria-label={`${h.title}: ${h.pct}%`} style={{ maxWidth: 'none' }} />
                    </div>
                  ))}
                </Section>
              </>
            )}

            {period === 'month' && (
              <>
                <Section
                  title="Últimos 30 días"
                  footer={<HeatLegend />}
                >
                  <div className="grid grid-cols-6 gap-2 p-3 sm:grid-cols-10">
                    {analytics.month.dailySeries.map((day, i) => {
                      const isSelected = day.key === selectedDateKey;
                      return (
                        <button
                          key={day.key}
                          type="button"
                          onClick={() => setSelectedDateKey(day.key)}
                          aria-pressed={isSelected}
                          aria-label={`${day.fullLabel}: ${day.completed}/${day.total} (${day.pct}%)`}
                          className={`flex aspect-square flex-col items-center justify-center rounded-xl transition-opacity active:opacity-70 ${heat(day.pct)} ${
                            isSelected ? 'ring-2 ring-label ring-offset-2 ring-offset-card' : ''
                          }`}
                        >
                          <span className="text-subhead font-semibold tabular-nums">{day.dayNumber}</span>
                          {(i === 0 || day.dayNumber === 1) && <span className="text-caption-2 uppercase opacity-70">{day.monthShort}</span>}
                        </button>
                      );
                    })}
                  </div>
                </Section>

                <div className="ios-group">
                  <Tiles
                    items={[
                      { label: 'Check-ins', value: analytics.month.totalCompleted, note: `de ${analytics.month.totalPossible}` },
                      { label: 'Días al 100%', value: analytics.month.perfectDays, note: 'de 30' },
                      { label: 'Promedio', value: `${analytics.month.overallPct}%`, note: 'mensual' }
                    ]}
                  />
                </div>
              </>
            )}

            {period === 'year' && (
              <>
                <Section
                  title="Mapa anual"
                  footer={
                    hoveredDayInfo ? (
                      <span className="first-letter:uppercase">
                        {hoveredDayInfo.fullLabel}: <span className="tabular-nums">{hoveredDayInfo.pct}%</span>
                      </span>
                    ) : (
                      'Pasa el cursor o toca un día para ver su detalle.'
                    )
                  }
                >
                  {/* rtl: el scroll arranca en los días más recientes */}
                  <div dir="rtl" className="no-scrollbar overflow-x-auto pb-1 pr-4 pt-3">
                    <div
                      dir="ltr"
                      className="grid w-max min-w-full gap-[3px]"
                      style={{ gridTemplateColumns: `auto repeat(${yearWeeks.length}, minmax(11px, 1fr))` }}
                    >
                      {yearWeeks.map((week, w) =>
                        week.label ? (
                          <span
                            key={`m${w}`}
                            style={{ gridColumn: w + 2, gridRow: 1 }}
                            className="w-0 whitespace-nowrap pb-1 text-caption-2 capitalize text-label-2"
                          >
                            {week.label}
                          </span>
                        ) : null
                      )}
                      <span style={{ gridColumn: 1, gridRow: 1 }} className="sticky left-0 z-10 self-stretch bg-card pl-4 pr-2 shadow-[0_0_0_3px_var(--color-card)]" />
                      {['Lun', '', 'Mié', '', 'Vie', '', ''].map((d, i) => (
                        <span key={`d${i}`} style={{ gridColumn: 1, gridRow: i + 2 }} className="sticky left-0 z-10 self-stretch bg-card pl-4 pr-2 shadow-[0_0_0_3px_var(--color-card)] text-caption-2 leading-[13px] text-label-2">
                          {d}
                        </span>
                      ))}
                      {yearWeeks.flatMap((week, w) =>
                        week.days.map((day, i) =>
                          day ? (
                            <button
                              key={day.key}
                              type="button"
                              style={{ gridColumn: w + 2, gridRow: i + 2 }}
                              onClick={() => {
                                setSelectedDateKey(day.key);
                                setHoveredDayInfo(day);
                              }}
                              onMouseEnter={() => setHoveredDayInfo(day)}
                              onMouseLeave={() => setHoveredDayInfo(null)}
                              aria-label={`${day.fullLabel}: ${day.pct}%`}
                              className={`aspect-square rounded-[3px] ${heat(day.pct)} ${
                                day.key === selectedDateKey ? 'ring-2 ring-label' : ''
                              }`}
                            />
                          ) : null
                        )
                      )}
                    </div>
                  </div>
                  <div className="flex justify-end px-4 pb-3 pt-2 text-caption-2 text-label-2">
                    <HeatLegend />
                  </div>
                </Section>

                <Section title="Mes a mes">
                  <div className="grid h-44 grid-cols-12 items-end gap-2 px-4 pb-3 pt-4">
                    {analytics.year.monthlyBars.map((m) => (
                      <div key={m.key} className="flex h-full flex-col items-center justify-end gap-2">
                        <span className="text-caption-2 tabular-nums text-label-2">{m.pct}</span>
                        <div className="flex h-24 w-full max-w-4 items-end overflow-hidden rounded-full bg-fill">
                          <div style={{ height: `${Math.max(m.pct, 4)}%` }} className="w-full rounded-full bg-accent transition-[height] duration-500" />
                        </div>
                        <span className="text-caption-2 uppercase text-label-2">{m.label.slice(0, 3)}</span>
                      </div>
                    ))}
                  </div>
                </Section>

                <div className="ios-group">
                  <Tiles
                    items={[
                      { label: 'Total', value: analytics.year.totalCompleted, note: 'cumplidos' },
                      { label: 'Mejor racha', value: `${analytics.year.bestGlobalStreak} d`, note: '≥ 80 %' },
                      { label: 'Días al 100%', value: analytics.year.perfectDays, note: 'de 365' }
                    ]}
                  />
                </div>
              </>
            )}
              </div>
            </div>
          </>
        )}

        {view === 'tareas' && (
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-8 lg:max-w-3xl lg:gap-12">
          <TasksView
            tasks={tasks}
            setTasks={setTasks}
            pomodoro={pomodoro}
            onToast={(message) => setToast({ type: 'success', message })}
          />
          </div>
        )}

        {view === 'filosofia' && (
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-8 lg:max-w-3xl lg:gap-12">
          <ProView
            isPro={pro.isPro}
            loading={pro.loading}
            habits={habits}
            logs={logs}
            userId={currentUser.id}
            sub={pro.sub}
            onError={(message) => setToast({ type: 'error', message })}
            onSuccess={(message) => {
              setToast({ type: 'success', message });
              pro.refresh();
            }}
          />
          </div>
        )}

        {view === 'ajustes' && (
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-8 lg:max-w-3xl lg:gap-12">
            <Section title="Cuenta">
              {accountRow}
              <button type="button" onClick={() => setView('filosofia')} className="ios-row">
                <span className="ios-icon text-orange">
                  <Crown aria-hidden />
                </span>
                <span className="flex-1">Habits Pro</span>
                <span className="text-label-2">{pro.isPro ? (inTrial(pro.sub) ? 'Prueba' : 'Activo') : 'Gratis'}</span>
                <ChevronRight className="size-5 text-label-3" aria-hidden />
              </button>
            </Section>

            <Section title="Apariencia">
              <div className="ios-row">
                <span className="ios-icon">
                  <Moon aria-hidden />
                </span>
                <span className="flex-1">Modo oscuro</span>
                <Switch checked={theme === 'dark'} onCheckedChange={toggleTheme} aria-label="Modo oscuro" />
              </div>
              <div className="ios-row">
                <span className="ios-icon">
                  <Sparkles aria-hidden />
                </span>
                <span className="flex-1">Reflejos Liquid</span>
                <Switch
                  checked={liquidGlassEnabled}
                  onCheckedChange={setLiquidGlassEnabled}
                  aria-label="Reflejos Liquid"
                />
              </div>
            </Section>

            <Section title="Datos" footer="Tus hábitos se guardan en este dispositivo y se sincronizan con Supabase.">
              <div className="ios-row">
                <span className="ios-icon">
                  <Cloud aria-hidden />
                </span>
                <span className="flex-1">Sincronización</span>
                <span className="flex items-center gap-2 text-label-2">
                  <span className={`size-2 rounded-full ${supabaseConnected ? 'bg-green' : 'bg-orange'}`} />
                  {syncLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowSupabaseModal(true)}
                className="ios-row"
              >
                <span className="ios-icon">
                  <Database aria-hidden />
                </span>
                <span className="flex-1">Esquema SQL</span>
                <ChevronRight className="size-5 text-label-3" aria-hidden />
              </button>
            </Section>

            {signOutGroup}
          </div>
        )}
      </div>
        </SidebarInset>
      </SidebarProvider>

      <nav
        aria-label="Navegación principal"
        className="fixed left-1/2 z-[900] -translate-x-1/2 lg:hidden"
        style={{ bottom: 'max(var(--s5), calc(env(safe-area-inset-bottom) + var(--s2)))' }}
      >
        <TabBar aria-label="Secciones" value={view} items={navItems} onValueChange={selectView} />
      </nav>

      <Sheet open={showNewHabitSheet} onOpenChange={setShowNewHabitSheet} title={editingHabit ? 'Editar hábito' : 'Nuevo hábito'} closeButton>
        <form onSubmit={handleAddHabit} className="flex flex-col gap-6">
          <section>
            <label htmlFor="habit-title" className="ios-section-header block">
              Nombre
            </label>
            <Input
              id="habit-title"
              type="text"
              required
              maxLength={80}
              autoFocus
              placeholder="Ej. Meditar 15 minutos"
              value={newHabitTitle}
              onValueChange={setNewHabitTitle}
              size="lg"
              style={{ maxWidth: 'none' }}
            />
          </section>

          <section>
            <h3 className="ios-section-header">Categoría</h3>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <Button
                  key={cat}
                  variant={newHabitCategory === cat ? 'filled' : 'glass'}
                  onClick={() => setNewHabitCategory(cat)}
                  aria-pressed={newHabitCategory === cat}
                >
                  {cat}
                </Button>
              ))}
            </div>
          </section>

          <section>
            <h3 className="ios-section-header">Icono</h3>
            <div className="flex flex-wrap gap-2">
              {Object.keys(ICON_MAP).map((iconKey) => {
                const IconComp = ICON_MAP[iconKey];
                return (
                  <Button
                    key={iconKey}
                    size="lg"
                    onClick={() => setNewHabitIcon(iconKey)}
                    aria-pressed={newHabitIcon === iconKey}
                    aria-label={`Icono ${iconKey}`}
                    icon={<IconComp />}
                    variant={newHabitIcon === iconKey ? 'filled' : 'glass'}
                  />
                );
              })}
            </div>
          </section>

          <Button type="submit" variant="filled" size="lg" style={BUTTON_48} className="w-full" disabled={!newHabitTitle.trim()}>
            {editingHabit ? 'Guardar cambios' : 'Añadir hábito'}
          </Button>
        </form>
      </Sheet>

      <Dialog
        open={Boolean(deleteCandidate)}
        onOpenChange={(open) => {
          if (!open) setDeleteCandidate(null);
        }}
        title={deleteCandidate ? `¿Eliminar “${deleteCandidate.title}”?` : '¿Eliminar hábito?'}
        description="Se borrarán también sus registros. Esta acción no se puede deshacer."
        actions={
          <>
            <Button onClick={() => setDeleteCandidate(null)}>Cancelar</Button>
            <Button destructive onClick={confirmDeleteHabit}>
              Eliminar
            </Button>
          </>
        }
      />

      <Modal
        open={showSupabaseModal}
        onOpenChange={setShowSupabaseModal}
        title="Esquema SQL"
        style={{ '--lg-dialog-button-size': '44px' } as React.CSSProperties}
        footer={
          <>
            <Button
              icon={copiedSql ? <Check /> : <Copy />}
              onClick={() => {
                navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
                setCopiedSql(true);
                setTimeout(() => setCopiedSql(false), 2000);
              }}
            >
              {copiedSql ? 'Copiado' : 'Copiar'}
            </Button>
            <Button variant="filled" onClick={() => setShowSupabaseModal(false)}>
              Listo
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-subhead text-label-2">Pega este script en el SQL Editor de tu proyecto de Supabase.</p>
          <pre className="max-h-72 overflow-auto rounded-2xl bg-fill p-4 font-mono text-caption leading-relaxed text-label">
            {SUPABASE_SCHEMA_SQL}
          </pre>
        </div>
      </Modal>

      {toast && (
        <Glass
          role="status"
          aria-live="polite"
          className="animate-fadeIn !fixed left-1/2 z-[1100] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-center gap-2.5 rounded-full px-4 py-3 text-subhead font-medium"
          style={{ bottom: 'calc(env(safe-area-inset-bottom) + 96px)' }}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="size-5 shrink-0 text-green" aria-hidden />
          ) : (
            <AlertCircle className="size-5 shrink-0 text-red" aria-hidden />
          )}
          <span>{toast.message}</span>
        </Glass>
      )}
    </div>
  );
}
