// Tareas (To-Do): modelo, fechas y orden. Se guardan en este dispositivo.
import { useStored } from './storage';

export type Priority = 0 | 1 | 2 | 3; // ninguna, baja, media, alta
export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}
export interface Task {
  id: string;
  title: string;
  notes: string;
  due: string | null; // YYYY-MM-DD
  priority: Priority;
  done: boolean;
  doneAt: string | null;
  createdAt: string;
  subtasks: Subtask[];
  estimate: number; // pomodoros previstos
  pomodoros: number; // pomodoros hechos
}
export type TaskFilter = 'hoy' | 'proximas' | 'todas' | 'hechas';

export const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
export const dateKey = (d = new Date()) => d.toLocaleDateString('sv-SE');
export const addDays = (key: string, n: number) => {
  const d = new Date(`${key}T00:00`);
  d.setDate(d.getDate() + n);
  return dateKey(d);
};
export const nextMonday = (key: string) => addDays(key, ((8 - new Date(`${key}T00:00`).getDay()) % 7) || 7);

export const newTask = (title: string, due: string | null = null): Task => ({
  id: uid('t'),
  title,
  notes: '',
  due,
  priority: 0,
  done: false,
  doneAt: null,
  createdAt: new Date().toISOString(),
  subtasks: [],
  estimate: 0,
  pomodoros: 0
});

export function dueLabel(due: string, today = dateKey()) {
  if (due === today) return 'Hoy';
  if (due === addDays(today, 1)) return 'Mañana';
  if (due === addDays(today, -1)) return 'Ayer';
  const d = new Date(`${due}T00:00`);
  const days = (d.getTime() - new Date(`${today}T00:00`).getTime()) / 86400000;
  if (days > 0 && days < 7) return d.toLocaleDateString('es-ES', { weekday: 'long' });
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }).replace('.', '');
}

// Prioridad alta primero, luego la fecha más cercana, luego la más antigua.
export const byUrgency = (a: Task, b: Task) =>
  b.priority - a.priority || (a.due ?? '9999').localeCompare(b.due ?? '9999') || a.createdAt.localeCompare(b.createdAt);

export function groupTasks(tasks: Task[], filter: TaskFilter, today = dateKey()): { title: string; tasks: Task[] }[] {
  if (filter === 'hechas') {
    return [{ title: 'Completadas', tasks: tasks.filter((t) => t.done).sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? '')) }];
  }
  const pending = tasks.filter((t) => !t.done).sort(byUrgency);
  const overdue = pending.filter((t) => t.due && t.due < today);
  const dueToday = pending.filter((t) => t.due === today);
  const later = pending.filter((t) => t.due && t.due > today);
  const noDate = pending.filter((t) => !t.due);
  const groups =
    filter === 'hoy'
      ? [{ title: 'Vencidas', tasks: overdue }, { title: 'Hoy', tasks: dueToday }]
      : filter === 'proximas'
      ? Object.entries(
          later.reduce<Record<string, Task[]>>((acc, t) => ((acc[t.due!] ??= []).push(t), acc), {})
        )
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([due, ts]) => ({ title: dueLabel(due, today), tasks: ts }))
      : [
          { title: 'Vencidas', tasks: overdue },
          { title: 'Hoy', tasks: dueToday },
          { title: 'Próximas', tasks: later },
          { title: 'Sin fecha', tasks: noDate }
        ];
  return groups.filter((g) => g.tasks.length);
}

export const countFor = (tasks: Task[], filter: TaskFilter, today = dateKey()) =>
  filter === 'hechas'
    ? tasks.filter((t) => t.done).length
    : tasks.filter((t) => !t.done && (filter === 'todas' || (filter === 'hoy' ? !!t.due && t.due <= today : !!t.due && t.due > today))).length;

export const useTasks = (userId?: string) => useStored<Task[]>(userId ? `habits-tasks_${userId}` : null, []);

// Comprobación rápida en desarrollo de la agrupación y el orden.
if (import.meta.env.DEV) {
  const t = '2026-01-10';
  const mk = (id: string, due: string | null, priority: Priority = 0, done = false): Task => ({ ...newTask(id, due), id, priority, done });
  const list = [mk('a', '2026-01-09'), mk('b', t), mk('c', t, 3), mk('d', '2026-01-12'), mk('e', null), mk('f', t, 0, true)];
  const hoy = groupTasks(list, 'hoy', t);
  console.assert(hoy[0].title === 'Vencidas' && hoy[1].tasks.map((x) => x.id).join() === 'c,b', 'tasks: hoy');
  console.assert(countFor(list, 'hoy', t) === 3 && countFor(list, 'proximas', t) === 1 && countFor(list, 'hechas', t) === 1, 'tasks: counts');
  console.assert(nextMonday('2026-01-10') === '2026-01-12' && nextMonday('2026-01-12') === '2026-01-19', 'tasks: nextMonday');
}
