// Filosofías de Habits Pro: cada una da una idea, prácticas, una pregunta para el diario
// y un consejo calculado con los datos reales del usuario.
import type { Habit } from './types';

export interface PathContext {
  habits: Habit[];
  pendingToday: Habit[];
  doneToday: Habit[];
  missedTwice: Habit[]; // fallados ayer y todavía pendientes hoy
  weakest: Habit | null; // menor cumplimiento en 7 días
  weekPct: number;
  prevWeekPct: number;
  activeDays30: number; // días con al menos un hábito hecho
}

export interface Philosophy {
  id: string;
  name: string;
  origin: string;
  idea: string;
  practices: string[];
  prompt: string;
  insight: (c: PathContext) => string;
}

const names = (hs: Habit[]) => hs.map((h) => h.title).join(', ');

export const PHILOSOPHIES: Philosophy[] = [
  {
    id: 'kaizen',
    name: 'Kaizen',
    origin: 'Japón · mejora continua',
    idea: 'Mejora un poco cada día. Pasos tan pequeños que no generan resistencia y, sumados, transforman.',
    practices: ['Sube un 1 % un solo hábito', 'Mide antes de cambiar', 'Una mejora a la vez'],
    prompt: '¿Qué cambio diminuto harás mañana?',
    insight: ({ weekPct, prevWeekPct, weakest }) => {
      const d = weekPct - prevWeekPct;
      if (d > 0) return `Subiste ${d} puntos frente a la semana pasada. Repite lo que funcionó.`;
      if (d < 0) return `Bajaste ${-d} puntos. Elige un solo hábito y hazlo un poco más fácil.`;
      return weakest ? `Igual que la semana pasada. Añade un 1 % a “${weakest.title}”.` : 'Empieza con un hábito y mejora un 1 % cada día.';
    }
  },
  {
    id: 'estoicismo',
    name: 'Estoicismo',
    origin: 'Grecia y Roma · dicotomía del control',
    idea: 'Distingue lo que depende de ti de lo que no. Actúa sobre lo primero y revisa tu día cada noche.',
    practices: ['Por la mañana, anticipa obstáculos', 'Actúa solo sobre lo que controlas', 'Por la noche, examina tu día sin culparte'],
    prompt: '¿Qué dependía de ti hoy y cómo respondiste?',
    insight: ({ pendingToday, habits }) =>
      habits.length === 0
        ? 'Crea un hábito: es lo primero que depende de ti.'
        : pendingToday.length === 0
        ? 'Hiciste hoy todo lo que dependía de ti.'
        : `Te quedan ${pendingToday.length} hábitos hoy. Solo dependen de ti.`
  },
  {
    id: 'nunca-dos',
    name: 'Nunca falles dos veces',
    origin: 'Regla de recuperación',
    idea: 'Fallar un día es un accidente; fallar dos seguidos es el inicio de otro hábito. Vuelve rápido.',
    practices: ['Si fallaste ayer, hoy es prioridad', 'Mejor la versión mínima que cero', 'No compenses: recupera el ritmo'],
    prompt: '¿Qué harás para no fallar mañana?',
    insight: ({ missedTwice }) =>
      missedTwice.length
        ? `Ayer fallaste ${names(missedTwice)}. Hazlo hoy, aunque sea en versión mínima.`
        : 'Sin fallos dobles. Sigue así.'
  },
  {
    id: 'dos-minutos',
    name: 'Regla de los 2 minutos',
    origin: 'Empezar es lo difícil',
    idea: 'Reduce cada hábito a una versión de dos minutos. Domina el inicio antes de crecer.',
    practices: ['Reduce el hábito a 2 minutos', 'Domina el inicio antes de crecer', 'Prepara el entorno la noche anterior'],
    prompt: '¿Cuál es la versión de 2 minutos de tu hábito más difícil?',
    insight: ({ weakest }) =>
      weakest ? `“${weakest.title}” es tu hábito más débil esta semana. Hazlo en 2 minutos hoy.` : 'Crea un hábito y empieza por su versión de 2 minutos.'
  },
  {
    id: 'ikigai',
    name: 'Ikigai',
    origin: 'Okinawa · razón de ser',
    idea: 'Une lo que amas, lo que haces bien, lo que el mundo necesita y lo que te sostiene. Cada hábito necesita un porqué.',
    practices: ['Conecta cada hábito con un porqué', 'Busca fluidez, no presión', 'Suelta los hábitos que no te acercan a tu propósito'],
    prompt: '¿Qué hábito de hoy te acercó a tu propósito?',
    insight: ({ doneToday }) =>
      doneToday.length ? `Hoy completaste ${names(doneToday)}. ¿Cuál tuvo más sentido para ti?` : '¿Qué hábito de hoy tiene el porqué más fuerte? Empieza por ese.'
  },
  {
    id: 'wabi-sabi',
    name: 'Wabi-sabi',
    origin: 'Japón · belleza en lo imperfecto',
    idea: 'Un día parcial también cuenta. La constancia imperfecta vale más que la perfección ocasional.',
    practices: ['Celebra los días incompletos', 'Constancia antes que perfección', 'Sin culpa por los días al 0 %'],
    prompt: '¿Qué salió imperfecto hoy y aun así valió la pena?',
    insight: ({ activeDays30 }) => `Actuaste en ${activeDays30} de los últimos 30 días. Eso construye el hábito, no la perfección.`
  },
  {
    id: 'esencialismo',
    name: 'Esencialismo',
    origin: 'Menos, pero mejor',
    idea: 'Concentra tu energía en pocos hábitos que importan de verdad y suelta el resto.',
    practices: ['Máximo 3 hábitos prioritarios', 'Di no a lo que no suma', 'Elimina antes de añadir'],
    prompt: '¿Qué hábito puedes soltar para hacer mejor otro?',
    insight: ({ habits }) =>
      habits.length > 3
        ? `Tienes ${habits.length} hábitos. Elige 3 prioritarios esta semana.`
        : `Con ${habits.length} hábitos tienes foco. Hazlos bien.`
  }
];
