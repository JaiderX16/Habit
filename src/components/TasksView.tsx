import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  CheckCheck,
  ChevronsUpDown,
  FileText,
  ListChecks,
  ListTodo,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Timer,
  Trash2,
  X
} from 'lucide-react';
import { Button, Dialog, Input, Menu, SegmentedControl, Sheet, Stepper, Switch } from '../../glisse/src';
import { CheckCircle, Section, Tiles } from './ios';
import {
  addDays,
  countFor,
  dateKey,
  dueLabel,
  groupTasks,
  newTask,
  nextMonday,
  uid,
  type Priority,
  type Task,
  type TaskFilter
} from '../lib/tasks';
import { MODE_LABEL, formatClock, type Pomodoro, type PomodoroMode, type PomodoroSettings } from '../lib/pomodoro';

const BUTTON_44 = { '--lg-control-size': '44px' } as React.CSSProperties;
const BUTTON_48 = { '--lg-control-size': '48px' } as React.CSSProperties;

const FILTERS: { value: TaskFilter; label: string }[] = [
  { value: 'hoy', label: 'Hoy' },
  { value: 'proximas', label: 'Próximas' },
  { value: 'todas', label: 'Todas' },
  { value: 'hechas', label: 'Hechas' }
];
const PRIORITY_MARK: Record<Priority, { text: string; className: string; label: string }> = {
  0: { text: '', className: '', label: 'Ninguna' },
  1: { text: '!', className: 'text-accent', label: 'Baja' },
  2: { text: '!!', className: 'text-orange', label: 'Media' },
  3: { text: '!!!', className: 'text-red', label: 'Alta' }
};
const EMPTY: Record<TaskFilter, string> = {
  hoy: 'Nada pendiente para hoy.',
  proximas: 'No tienes tareas programadas.',
  todas: 'No tienes tareas pendientes.',
  hechas: 'Aún no completas ninguna tarea.'
};

interface Props {
  tasks: Task[];
  setTasks: (next: Task[] | ((prev: Task[]) => Task[])) => void;
  pomodoro: Pomodoro;
  onToast: (message: string) => void;
}

export function TasksView({ tasks, setTasks, pomodoro, onToast }: Props) {
  const [tab, setTab] = useState<'lista' | 'pomodoro'>('lista');
  const [filter, setFilter] = useState<TaskFilter>('hoy');
  const filterRowRef = useRef<HTMLDivElement>(null);
  const filterDragRef = useRef<{ pointerId: number; x: number; scrollLeft: number; moved: boolean } | null>(null);
  const filterSuppressClickRef = useRef(false);
  const [quick, setQuick] = useState('');
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<Task | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const today = dateKey();
  const groups = useMemo(() => groupTasks(tasks, filter, today), [tasks, filter, today]);

  const update = (id: string, patch: Partial<Task>) => setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  const toggle = (task: Task) => update(task.id, { done: !task.done, doneAt: task.done ? null : new Date().toISOString() });

  const addQuick = (e: React.FormEvent) => {
    e.preventDefault();
    const title = quick.trim();
    if (!title) return;
    const due = filter === 'hoy' ? today : filter === 'proximas' ? addDays(today, 1) : null;
    setTasks((ts) => [...ts, newTask(title, due)]);
    setQuick('');
    if (filter === 'hechas') setFilter('todas');
  };

  const save = (draft: Task) => {
    setTasks((ts) => (ts.some((t) => t.id === draft.id) ? ts.map((t) => (t.id === draft.id ? draft : t)) : [...ts, draft]));
    setEditing(null);
  };

  const focusOn = (task: Task) => {
    pomodoro.setTask(task.id);
    if (pomodoro.mode !== 'focus' && !pomodoro.running) pomodoro.setMode('focus');
    if (!pomodoro.running) pomodoro.start();
    setEditing(null);
    setTab('pomodoro');
  };

  const focusedTask = tasks.find((t) => t.id === pomodoro.taskId) ?? null;

  useEffect(() => {
    const active = filterRowRef.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    active?.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
  }, [filter]);

  return (
    <>
      <SegmentedControl
        aria-label="Sección"
        value={tab}
        items={[
          { value: 'lista', label: 'Lista' },
          { value: 'pomodoro', label: 'Pomodoro' }
        ]}
        onValueChange={(v) => setTab(v === 'pomodoro' ? 'pomodoro' : 'lista')}
        className="-mt-2 max-w-full self-center"
        style={{ '--lg-tab-width': '112px' } as React.CSSProperties}
      />

      {tab === 'lista' ? (
        <>
          {pomodoro.running && (
            <div className="ios-group">
              <button type="button" onClick={() => setTab('pomodoro')} className="ios-row w-full text-left">
                <span className={`ios-icon ${pomodoro.mode === 'focus' ? 'text-red' : 'text-green'}`}>
                  <Timer aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{focusedTask?.title ?? MODE_LABEL[pomodoro.mode]}</span>
                  <span className="block text-footnote text-label-2">{MODE_LABEL[pomodoro.mode]} en curso</span>
                </span>
                <span className="text-headline tabular-nums">{formatClock(pomodoro.remaining)}</span>
              </button>
            </div>
          )}

          <form onSubmit={addQuick} className="flex items-center gap-2">
            <Input
              size="lg"
              aria-label="Nueva tarea"
              placeholder="Añadir tarea"
              maxLength={120}
              value={quick}
              onValueChange={setQuick}
              className="flex-1"
              style={{ maxWidth: 'none' }}
            />
            <Button type="submit" variant="filled" size="lg" style={BUTTON_44} icon={<Plus />} aria-label="Añadir tarea" disabled={!quick.trim()} />
          </form>

          <div
            ref={filterRowRef}
            className="no-scrollbar flex w-full justify-center-safe gap-2 overflow-x-auto overflow-y-visible px-1 py-2 -mx-1 -my-2 cursor-grab select-none active:cursor-grabbing"
            role="group"
            aria-label="Filtro"
            onPointerDown={(event) => {
              if (!event.isPrimary || event.button !== 0) return;
              filterDragRef.current = {
                pointerId: event.pointerId,
                x: event.clientX,
                scrollLeft: event.currentTarget.scrollLeft,
                moved: false
              };
              event.currentTarget.setPointerCapture(event.pointerId);
              filterSuppressClickRef.current = false;
            }}
            onPointerMove={(event) => {
              const drag = filterDragRef.current;
              if (!drag || drag.pointerId !== event.pointerId) return;
              const distance = event.clientX - drag.x;
              if (Math.abs(distance) > 5) drag.moved = true;
              if (drag.moved) {
                event.currentTarget.scrollLeft = drag.scrollLeft - distance;
                filterSuppressClickRef.current = true;
              }
            }}
            onPointerUp={(event) => {
              const drag = filterDragRef.current;
              if (!drag || drag.pointerId !== event.pointerId) return;
              filterDragRef.current = null;
              if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                event.currentTarget.releasePointerCapture(event.pointerId);
              }
              if (!drag.moved) filterSuppressClickRef.current = false;
            }}
            onPointerCancel={() => {
              filterDragRef.current = null;
              filterSuppressClickRef.current = false;
            }}
            onClickCapture={(event) => {
              if (!filterSuppressClickRef.current) return;
              event.preventDefault();
              event.stopPropagation();
              filterSuppressClickRef.current = false;
            }}
          >
            {FILTERS.map((f) => {
              const n = countFor(tasks, f.value, today);
              return (
                <Button
                  key={f.value}
                  size="lg"
                  variant={filter === f.value ? 'filled' : 'glass'}
                  aria-pressed={filter === f.value}
                  onClick={() => setFilter(f.value)}
                  className="shrink-0 px-4"
                >
                  <span>{f.label}</span>
                  {n > 0 && <span className="shrink-0 tabular-nums opacity-70">{n}</span>}
                </Button>
              );
            })}
          </div>

          {groups.length === 0 ? (
            <div className="ios-group flex flex-col items-center gap-1 px-6 py-12 text-center">
              <span className="ios-icon mb-3 !size-14 !rounded-2xl">
                {filter === 'hechas' ? <CheckCheck className="!size-7" /> : <ListTodo className="!size-7" />}
              </span>
              <p className="text-headline">{EMPTY[filter]}</p>
              <p className="text-subhead text-label-2">
                {filter === 'hechas' ? 'Las tareas que marques aparecerán aquí.' : 'Escribe arriba y pulsa + para añadir una.'}
              </p>
            </div>
          ) : (
            groups.map((g) => (
              <Section
                key={g.title}
                title={<span className={g.title === 'Vencidas' ? 'text-red' : 'first-letter:uppercase'}>{g.title}</span>}
                footer={
                  filter === 'hechas' ? (
                    <button type="button" onClick={() => setConfirmClear(true)} className="text-red">
                      Borrar completadas
                    </button>
                  ) : undefined
                }
              >
                <ul>
                  {g.tasks.map((task) => (
                    <TaskRow key={task.id} task={task} today={today} onOpen={() => setEditing(task)} onToggle={() => toggle(task)} />
                  ))}
                </ul>
              </Section>
            ))
          )}
        </>
      ) : (
        <PomodoroPanel pomodoro={pomodoro} tasks={tasks} focusedTask={focusedTask} />
      )}

      <TaskSheet
        task={editing}
        onClose={() => setEditing(null)}
        onSave={save}
        onFocus={focusOn}
        onDelete={(task) => {
          setEditing(null);
          setDeleteCandidate(task);
        }}
      />

      <Dialog
        open={Boolean(deleteCandidate)}
        onOpenChange={(open) => !open && setDeleteCandidate(null)}
        title={deleteCandidate ? `¿Eliminar “${deleteCandidate.title}”?` : '¿Eliminar tarea?'}
        description="Esta acción no se puede deshacer."
        actions={
          <>
            <Button onClick={() => setDeleteCandidate(null)}>Cancelar</Button>
            <Button
              destructive
              onClick={() => {
                setTasks((ts) => ts.filter((t) => t.id !== deleteCandidate?.id));
                if (pomodoro.taskId === deleteCandidate?.id) pomodoro.setTask(null);
                setDeleteCandidate(null);
                onToast('Tarea eliminada.');
              }}
            >
              Eliminar
            </Button>
          </>
        }
      />

      <Dialog
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title="¿Borrar las tareas completadas?"
        description={`Se eliminarán ${countFor(tasks, 'hechas', today)} tareas. Esta acción no se puede deshacer.`}
        actions={
          <>
            <Button onClick={() => setConfirmClear(false)}>Cancelar</Button>
            <Button
              destructive
              onClick={() => {
                setTasks((ts) => ts.filter((t) => !t.done));
                setConfirmClear(false);
                setFilter('todas');
              }}
            >
              Borrar
            </Button>
          </>
        }
      />
    </>
  );
}

function TaskRow({ task, today, onOpen, onToggle }: { task: Task; today: string; onOpen: () => void; onToggle: () => void }) {
  const mark = PRIORITY_MARK[task.priority];
  const overdue = !task.done && !!task.due && task.due < today;
  const subDone = task.subtasks.filter((s) => s.done).length;
  const meta: React.ReactNode[] = [];
  if (task.due)
    meta.push(
      <span key="due" className={`flex shrink-0 items-center gap-1 first-letter:uppercase ${overdue ? 'text-red' : ''}`}>
        <CalendarDays className="size-3.5" aria-hidden />
        {dueLabel(task.due, today)}
      </span>
    );
  if (task.subtasks.length)
    meta.push(
      <span key="sub" className="flex shrink-0 items-center gap-1 tabular-nums">
        <ListChecks className="size-3.5" aria-hidden />
        {subDone}/{task.subtasks.length}
      </span>
    );
  if (task.estimate || task.pomodoros)
    meta.push(
      <span key="pomo" className="flex shrink-0 items-center gap-1 tabular-nums">
        <Timer className="size-3.5" aria-hidden />
        {task.pomodoros}
        {task.estimate ? `/${task.estimate}` : ''}
      </span>
    );
  if (task.notes) meta.push(<FileText key="notes" className="size-3.5 shrink-0" aria-label="Con notas" />);

  return (
    <li onClick={onOpen} className="ios-row cursor-pointer pr-5">
      <div className="min-w-0 flex-1">
        <p className={`truncate transition-colors ${task.done ? 'text-label-2 line-through' : ''}`}>
          {mark.text && (
            <span className={`mr-1.5 font-semibold ${mark.className}`} aria-label={`Prioridad ${mark.label.toLowerCase()}`}>
              {mark.text}
            </span>
          )}
          {task.title}
        </p>
        {meta.length > 0 && <span className="flex items-center gap-3 overflow-hidden text-footnote text-label-2">{meta}</span>}
      </div>
      <CheckCircle done={task.done} label={task.done ? `Desmarcar ${task.title}` : `Completar ${task.title}`} onClick={onToggle} />
    </li>
  );
}

function TaskSheet({
  task,
  onClose,
  onSave,
  onFocus,
  onDelete
}: {
  task: Task | null;
  onClose: () => void;
  onSave: (task: Task) => void;
  onFocus: (task: Task) => void;
  onDelete: (task: Task) => void;
}) {
  const [draft, setDraft] = useState<Task | null>(task);
  const [subtask, setSubtask] = useState('');
  const [openedWith, setOpenedWith] = useState<Task | null>(task);
  // Cada apertura parte de la tarea guardada; al cerrar se conserva el borrador para la animación de salida.
  if (task !== openedWith) {
    setOpenedWith(task);
    if (task) {
      setDraft(task);
      setSubtask('');
    }
  }
  const d = draft ?? task;
  const set = (patch: Partial<Task>) => setDraft((x) => (x ? { ...x, ...patch } : x));
  const today = dateKey();

  const addSubtask = () => {
    const title = subtask.trim();
    if (!title || !d) return;
    set({ subtasks: [...d.subtasks, { id: uid('s'), title, done: false }] });
    setSubtask('');
  };

  const dateChips: { label: string; value: string | null }[] = [
    { label: 'Hoy', value: today },
    { label: 'Mañana', value: addDays(today, 1) },
    { label: 'Próx. semana', value: nextMonday(today) },
    { label: 'Sin fecha', value: null }
  ];

  return (
    <Sheet open={Boolean(task)} onOpenChange={(open) => !open && onClose()} title="Editar tarea" closeButton>
      {d && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (d.title.trim()) onSave({ ...d, title: d.title.trim(), notes: d.notes.trim() });
          }}
          className="flex flex-col gap-6"
        >
          <section className="flex flex-col gap-3">
            <label htmlFor="task-title" className="ios-section-header block !pb-0">
              Título
            </label>
            <Input id="task-title" size="lg" required maxLength={120} value={d.title} onValueChange={(title) => set({ title })} style={{ maxWidth: 'none' }} />
            <textarea
              aria-label="Notas"
              placeholder="Notas"
              rows={3}
              maxLength={2000}
              value={d.notes}
              onChange={(e) => set({ notes: e.target.value })}
              className="w-full resize-none rounded-[22px] bg-fill px-4 py-3 text-body outline-none placeholder:text-label-3 focus-visible:ring-2 focus-visible:ring-accent"
            />
          </section>

          <section>
            <h3 className="ios-section-header">Fecha</h3>
            <div className="flex flex-wrap gap-2">
              {dateChips.map((c) => (
                <Button
                  key={c.label}
                  size="sm"
                  variant={d.due === c.value ? 'filled' : 'glass'}
                  aria-pressed={d.due === c.value}
                  onClick={() => set({ due: c.value })}
                >
                  {c.label}
                </Button>
              ))}
            </div>
            <input
              type="date"
              aria-label="Elegir fecha"
              value={d.due ?? ''}
              onChange={(e) => set({ due: e.target.value || null })}
              className="mt-3 h-11 w-full rounded-full bg-fill px-4 text-body outline-none focus-visible:ring-2 focus-visible:ring-accent"
            />
          </section>

          <section>
            <h3 className="ios-section-header">Prioridad</h3>
            <SegmentedControl
              aria-label="Prioridad"
              value={String(d.priority)}
              items={([0, 1, 2, 3] as Priority[]).map((p) => ({ value: String(p), label: PRIORITY_MARK[p].label }))}
              onValueChange={(v) => set({ priority: Number(v) as Priority })}
            />
          </section>

          <section>
            <h3 className="ios-section-header">Subtareas</h3>
            <ul className="ios-group">
              {d.subtasks.map((s) => (
                <li key={s.id} className="ios-row pr-5">
                  <button
                    type="button"
                    aria-label={`Quitar ${s.title}`}
                    onClick={() => set({ subtasks: d.subtasks.filter((x) => x.id !== s.id) })}
                    className="-my-2 -ml-3 grid size-11 shrink-0 place-items-center rounded-full text-label-3"
                  >
                    <X className="size-5" aria-hidden />
                  </button>
                  <span className={`min-w-0 flex-1 truncate ${s.done ? 'text-label-2 line-through' : ''}`}>{s.title}</span>
                  <CheckCircle
                    done={s.done}
                    label={s.done ? `Desmarcar ${s.title}` : `Completar ${s.title}`}
                    onClick={() => set({ subtasks: d.subtasks.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)) })}
                  />
                </li>
              ))}
              <li className="ios-row">
                <Plus className="size-5 shrink-0 text-accent" aria-hidden />
                <input
                  aria-label="Nueva subtarea"
                  placeholder="Añadir subtarea"
                  maxLength={120}
                  value={subtask}
                  onChange={(e) => setSubtask(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter') return;
                    e.preventDefault();
                    addSubtask();
                  }}
                  onBlur={addSubtask}
                  className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-label-3"
                />
              </li>
            </ul>
          </section>

          <section>
            <h3 className="ios-section-header">Pomodoros</h3>
            <div className="ios-group">
              <div className="ios-row">
                <span className="flex-1">Estimados</span>
                <span className="tabular-nums text-label-2">{d.estimate}</span>
                <Stepper aria-label="Pomodoros estimados" min={0} max={12} value={d.estimate} onValueChange={(estimate) => set({ estimate })} />
              </div>
              <div className="ios-row">
                <span className="flex-1">Completados</span>
                <span className="tabular-nums text-label-2">{d.pomodoros}</span>
              </div>
            </div>
          </section>

          <div className="flex flex-col gap-3">
            <Button type="submit" variant="filled" size="lg" style={BUTTON_48} className="w-full" disabled={!d.title.trim()}>
              Guardar
            </Button>
            {!d.done && (
              <Button size="lg" style={BUTTON_48} icon={<Timer />} className="w-full" onClick={() => onFocus(d)}>
                Enfocar con Pomodoro
              </Button>
            )}
            <Button size="lg" style={BUTTON_48} destructive icon={<Trash2 />} className="w-full" onClick={() => onDelete(d)}>
              Eliminar
            </Button>
          </div>
        </form>
      )}
    </Sheet>
  );
}

const RING = 2 * Math.PI * 120;

function PomodoroPanel({ pomodoro: p, tasks, focusedTask }: { pomodoro: Pomodoro; tasks: Task[]; focusedTask: Task | null }) {
  const progress = 1 - p.remaining / p.total;
  const isFocus = p.mode === 'focus';
  const today = dateKey();
  const todayLog = p.log[today] ?? { sessions: 0, minutes: 0 };
  const weekMinutes = Array.from({ length: 7 }, (_, i) => p.log[addDays(today, -i)]?.minutes ?? 0).reduce((a, b) => a + b, 0);
  const pending = tasks.filter((t) => !t.done);
  const s = p.settings;

  const stepRow = (label: string, key: keyof Pick<PomodoroSettings, 'focus' | 'short' | 'long' | 'every'>, unit: string, min: number, max: number, step = 1) => (
    <div className="ios-row">
      <span className="flex-1">{label}</span>
      <span className="tabular-nums text-label-2">
        {s[key]} {unit}
      </span>
      <Stepper aria-label={label} min={min} max={max} step={step} value={s[key]} onValueChange={(v) => p.updateSettings({ [key]: v })} />
    </div>
  );
  const switchRow = (label: string, key: keyof Pick<PomodoroSettings, 'autoBreaks' | 'autoFocus' | 'sound'>) => (
    <div className="ios-row">
      <span className="flex-1">{label}</span>
      <Switch checked={s[key]} onCheckedChange={(v: boolean) => p.updateSettings({ [key]: v })} aria-label={label} />
    </div>
  );

  return (
    <>
      <div className="flex flex-col items-center gap-6 py-2">
        <SegmentedControl
          aria-label="Modo"
          value={p.mode}
          items={(['focus', 'short', 'long'] as PomodoroMode[]).map((m) => ({ value: m, label: m === 'focus' ? 'Enfoque' : m === 'short' ? 'Corto' : 'Largo' }))}
          onValueChange={(v) => p.setMode(v as PomodoroMode)}
        />

        <div className="relative grid size-64 place-items-center">
          <svg viewBox="0 0 260 260" className="absolute inset-0 -rotate-90" aria-hidden>
            <circle cx="130" cy="130" r="120" fill="none" strokeWidth="10" className="stroke-fill" />
            <circle
              cx="130"
              cy="130"
              r="120"
              fill="none"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={RING}
              strokeDashoffset={RING * (1 - progress)}
              className={`transition-[stroke-dashoffset] duration-300 ${isFocus ? 'stroke-accent' : 'stroke-green'}`}
            />
          </svg>
          <div className="flex flex-col items-center gap-1" role="timer" aria-live="off">
            <span className="text-[56px] font-semibold leading-none tabular-nums">{formatClock(p.remaining)}</span>
            <span className="text-subhead text-label-2">{MODE_LABEL[p.mode]}</span>
            <span className="mt-2 flex gap-1.5" aria-label={`Sesión ${(p.cycle % s.every) + 1} de ${s.every}`}>
              {Array.from({ length: s.every }, (_, i) => (
                <span key={i} className={`size-2 rounded-full ${i < p.cycle % s.every ? 'bg-accent' : 'bg-fill-strong'}`} />
              ))}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <Button size="lg" style={BUTTON_48} icon={<RotateCcw />} aria-label="Reiniciar" onClick={p.reset} />
          <Button
            variant="filled"
            size="lg"
            style={{ '--lg-control-size': '72px' } as React.CSSProperties}
            icon={p.running ? <Pause /> : <Play />}
            aria-label={p.running ? 'Pausar' : 'Iniciar'}
            onClick={p.running ? p.pause : p.start}
          />
          <Button size="lg" style={BUTTON_48} icon={<SkipForward />} aria-label="Saltar" onClick={p.skip} />
        </div>
      </div>

      <Section title="Tarea en foco" className="[&>.ios-group]:overflow-visible" footer="Cada sesión de enfoque completada suma un pomodoro a la tarea.">
        <div className="ios-row">
          <span className="ios-icon">
            <ListTodo aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className={`block truncate ${focusedTask ? '' : 'text-label-2'}`}>{focusedTask?.title ?? 'Sin tarea'}</span>
            {focusedTask && (
              <span className="block text-footnote tabular-nums text-label-2">
                {focusedTask.pomodoros}
                {focusedTask.estimate ? ` de ${focusedTask.estimate}` : ''} pomodoros
              </span>
            )}
          </span>
          <Menu
            aria-label="Elegir tarea"
            align="end"
            icon={<ChevronsUpDown />}
            style={BUTTON_44}
            className="-my-2"
            items={[
              ...pending.slice(0, 30).map((t) => ({ label: t.title, icon: t.id === p.taskId ? <CheckCheck /> : <ListTodo />, onSelect: () => p.setTask(t.id) })),
              ...(pending.length ? (['separator'] as const) : []),
              { label: 'Sin tarea', icon: <X />, onSelect: () => p.setTask(null) }
            ]}
          />
        </div>
      </Section>

      <Section title="Estadísticas">
        <Tiles
          items={[
            { label: 'Sesiones', value: todayLog.sessions, note: 'hoy' },
            { label: 'Minutos', value: todayLog.minutes, note: 'hoy' },
            { label: 'Semana', value: weekMinutes, note: 'minutos' }
          ]}
        />
      </Section>

      <Section title="Ajustes del Pomodoro">
        {stepRow('Enfoque', 'focus', 'min', 5, 90, 5)}
        {stepRow('Descanso corto', 'short', 'min', 1, 30)}
        {stepRow('Descanso largo', 'long', 'min', 5, 60, 5)}
        {stepRow('Descanso largo cada', 'every', 'ses.', 2, 8)}
        {switchRow('Empezar descansos solos', 'autoBreaks')}
        {switchRow('Empezar enfoque solo', 'autoFocus')}
        {switchRow('Sonido al terminar', 'sound')}
      </Section>
    </>
  );
}
