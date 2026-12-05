// Temporizador Pomodoro. Guarda la hora de fin, no un contador: sigue bien tras recargar o volver a la app.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useStored } from './storage';
import { dateKey } from './tasks';

export type PomodoroMode = 'focus' | 'short' | 'long';
export interface PomodoroSettings {
  focus: number; // minutos
  short: number;
  long: number;
  every: number; // sesiones de enfoque antes del descanso largo
  autoBreaks: boolean;
  autoFocus: boolean;
  sound: boolean;
}
interface TimerState {
  mode: PomodoroMode;
  endAt: number | null; // ms epoch mientras corre
  left: number; // ms restantes mientras está en pausa
  cycle: number; // sesiones de enfoque completadas en la serie actual
  taskId: string | null;
}
export type FocusLog = Record<string, { sessions: number; minutes: number }>;

export const POMODORO_DEFAULTS: PomodoroSettings = { focus: 25, short: 5, long: 15, every: 4, autoBreaks: true, autoFocus: false, sound: true };
export const MODE_LABEL: Record<PomodoroMode, string> = { focus: 'Enfoque', short: 'Descanso corto', long: 'Descanso largo' };

let audio: AudioContext | null = null;
const unlockAudio = () => {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  audio ??= new Ctx();
  if (audio.state === 'suspended') audio.resume();
};
const chime = () => {
  if (!audio) return;
  [0, 0.25, 0.5].forEach((t, i) => {
    const osc = audio!.createOscillator();
    const gain = audio!.createGain();
    osc.frequency.value = i === 2 ? 1046 : 784;
    gain.gain.setValueAtTime(0.0001, audio!.currentTime + t);
    gain.gain.exponentialRampToValueAtTime(0.25, audio!.currentTime + t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio!.currentTime + t + 0.22);
    osc.connect(gain).connect(audio!.destination);
    osc.start(audio!.currentTime + t);
    osc.stop(audio!.currentTime + t + 0.24);
  });
};

export const formatClock = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

// shortcut: aviso al terminar solo con la app abierta (o Notification API en web); para avisos con la app cerrada en Android, usar @capacitor/local-notifications.
export function usePomodoro(userId: string | undefined, onFocusDone: (taskId: string | null) => void) {
  const k = (name: string) => (userId ? `habits-${name}_${userId}` : null);
  const [stored, setSettings] = useStored<PomodoroSettings>(k('pomodoro-settings'), POMODORO_DEFAULTS);
  const settings = { ...POMODORO_DEFAULTS, ...stored };
  const duration = (m: PomodoroMode) => settings[m] * 60000;
  const [timer, setTimer] = useStored<TimerState>(k('pomodoro'), { mode: 'focus', endAt: null, left: duration('focus'), cycle: 0, taskId: null });
  const [log, setLog] = useStored<FocusLog>(k('focus-log'), {});
  const [now, setNow] = useState(Date.now());

  const running = timer.endAt !== null;
  const remaining = running ? Math.min(duration(timer.mode), Math.max(0, timer.endAt! - now)) : timer.left;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [running]);

  const doneRef = useRef(onFocusDone);
  doneRef.current = onFocusDone;

  // Fin de un periodo: registra, avisa y pasa al siguiente.
  const handledEnd = useRef<number | null>(null);
  useEffect(() => {
    if (!running || remaining > 0 || handledEnd.current === timer.endAt) return;
    handledEnd.current = timer.endAt; // evita contar dos veces el mismo final (StrictMode, renders seguidos)
    const t = Date.now();
    let next: PomodoroMode = 'focus';
    let cycle = timer.cycle;
    let auto = settings.autoFocus;
    if (timer.mode === 'focus') {
      cycle += 1;
      next = cycle % settings.every === 0 ? 'long' : 'short';
      auto = settings.autoBreaks;
      const day = dateKey();
      setLog((l) => ({ ...l, [day]: { sessions: (l[day]?.sessions ?? 0) + 1, minutes: (l[day]?.minutes ?? 0) + settings.focus } }));
      doneRef.current(timer.taskId);
    } else if (timer.mode === 'long') {
      cycle = 0;
    }
    if (settings.sound) chime();
    navigator.vibrate?.([200, 100, 200]);
    if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
      new Notification(timer.mode === 'focus' ? '¡Sesión de enfoque terminada!' : 'Descanso terminado', {
        body: timer.mode === 'focus' ? `Toca un ${MODE_LABEL[next].toLowerCase()}.` : 'Vuelve al enfoque.'
      });
    }
    setTimer({ ...timer, mode: next, cycle, endAt: auto ? t + duration(next) : null, left: duration(next) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, remaining]);

  // Título de la pestaña con la cuenta atrás.
  useEffect(() => {
    if (!running) return;
    const base = document.title;
    document.title = `${formatClock(remaining)} · ${MODE_LABEL[timer.mode]}`;
    return () => {
      document.title = base;
    };
  }, [running, remaining, timer.mode]);

  const start = useCallback(() => {
    unlockAudio();
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
    setTimer((s) => (s.endAt ? s : { ...s, endAt: Date.now() + s.left }));
    setNow(Date.now());
  }, [setTimer]);

  const pause = useCallback(() => setTimer((s) => (s.endAt ? { ...s, endAt: null, left: Math.max(0, s.endAt - Date.now()) } : s)), [setTimer]);

  const setMode = (mode: PomodoroMode) => setTimer((s) => ({ ...s, mode, endAt: null, left: duration(mode) }));
  const reset = () => setMode(timer.mode);
  const skip = () => {
    const next: PomodoroMode = timer.mode === 'focus' ? ((timer.cycle + 1) % settings.every === 0 ? 'long' : 'short') : 'focus';
    setTimer((s) => ({ ...s, mode: next, cycle: s.mode === 'focus' ? s.cycle + 1 : s.mode === 'long' ? 0 : s.cycle, endAt: null, left: duration(next) }));
  };
  const setTask = (taskId: string | null) => setTimer((s) => ({ ...s, taskId }));

  const updateSettings = (patch: Partial<PomodoroSettings>) => {
    const merged = { ...settings, ...patch };
    setSettings(merged);
    // En pausa y sin empezar: el reloj adopta la nueva duración.
    if (!running && timer.left === duration(timer.mode)) setTimer((s) => ({ ...s, left: merged[s.mode] * 60000 }));
  };

  return {
    settings,
    updateSettings,
    mode: timer.mode,
    cycle: timer.cycle,
    taskId: timer.taskId,
    running,
    remaining,
    total: duration(timer.mode),
    log,
    start,
    pause,
    reset,
    skip,
    setMode,
    setTask
  };
}
export type Pomodoro = ReturnType<typeof usePomodoro>;
