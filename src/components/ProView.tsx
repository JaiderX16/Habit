import React, { useMemo, useState } from 'react';
import { Check, Compass, Crown, CreditCard, Lock, Smartphone, Sparkles } from 'lucide-react';
import { Button, SegmentedControl, Spinner } from '../../glisse/src';
import type { Habit, Logs } from '../utils/types';
// Misma clave que App.tsx: YYYY-MM-DD en hora local.
const formatDateKey = (d: Date) => d.toLocaleDateString('sv-SE');
import { PHILOSOPHIES, type PathContext } from '../utils/philosophies';
import { PRO_PRICES, startCheckout, type ProInterval, type ProMethod } from '../lib/pro';

const soles = (n: number) => `S/ ${n.toFixed(2)}`;
const inset = { '--sep-inset': '58px' } as React.CSSProperties;

interface Props {
  isPro: boolean;
  loading: boolean;
  habits: Habit[];
  logs: Logs;
  userId: string;
  onError: (message: string) => void;
}

export function ProView({ isPro, loading, habits, logs, userId, onError }: Props) {
  if (loading) {
    return (
      <div className="grid place-items-center py-16">
        <Spinner aria-label="Cargando" />
      </div>
    );
  }
  return isPro ? <PathView habits={habits} logs={logs} userId={userId} /> : <Paywall onError={onError} />;
}

function Paywall({ onError }: { onError: (message: string) => void }) {
  const [plan, setPlan] = useState<ProInterval>('year');
  const [busy, setBusy] = useState<ProMethod | null>(null);
  const saving = Math.round((1 - PRO_PRICES.year / (PRO_PRICES.month * 12)) * 100);

  const pay = async (method: ProMethod) => {
    setBusy(method);
    try {
      await startCheckout(method, plan); // navega a Mercado Pago
    } catch (e) {
      onError(e instanceof Error ? e.message : 'No se pudo iniciar el pago.');
      setBusy(null);
    }
  };

  return (
    <>
      <div className="ios-group flex flex-col items-center gap-1 px-6 py-8 text-center">
        <span className="ios-icon mb-3 !size-14 !rounded-2xl text-orange">
          <Crown className="!size-7" aria-hidden />
        </span>
        <p className="text-title-2">Habits Pro</p>
        <p className="text-subhead text-label-2">
          No solo registres hábitos: sigue una filosofía. Consejos diarios con tus datos y un diario guiado.
        </p>
      </div>

      <section>
        <h2 className="ios-section-header">Filosofías incluidas</h2>
        <ul className="ios-group" style={inset}>
          {PHILOSOPHIES.map((p) => (
            <li key={p.id} className="ios-row">
              <span className="ios-icon">
                <Compass aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate">{p.name}</p>
                <p className="truncate text-footnote text-label-2">{p.origin}</p>
              </div>
              <Lock className="size-4 shrink-0 text-label-3" aria-label="Pro" />
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <SegmentedControl
          aria-label="Plan"
          value={plan}
          items={[
            { value: 'month', label: 'Mensual' },
            { value: 'year', label: 'Anual' }
          ]}
          onValueChange={(v) => (v === 'month' || v === 'year') && setPlan(v)}
          className="self-center"
        />
        <p className="text-center">
          <span className="text-title-2 tabular-nums">{soles(PRO_PRICES[plan])}</span>
          <span className="text-subhead text-label-2"> / {plan === 'year' ? 'año' : 'mes'}</span>
          {plan === 'year' && <span className="block text-footnote text-green">Ahorras {saving} % frente al mensual</span>}
        </p>
        <Button variant="filled" size="lg" className="w-full" icon={<CreditCard />} loading={busy === 'card'} disabled={!!busy} onClick={() => pay('card')}>
          Suscribirme con tarjeta
        </Button>
        <Button size="lg" className="w-full" icon={<Smartphone />} loading={busy === 'yape'} disabled={!!busy} onClick={() => pay('yape')}>
          Pagar con Yape
        </Button>
        <p className="ios-section-footer">
          Tarjeta: se renueva cada {plan === 'year' ? 'año' : 'mes'} y puedes cancelarla desde Mercado Pago. Yape: pago único por{' '}
          {plan === 'year' ? '1 año' : '1 mes'}. Pagos procesados por Mercado Pago.
        </p>
      </section>
    </>
  );
}

const readJSON = <T,>(key: string, fallback: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '') ?? fallback;
  } catch {
    return fallback;
  }
};

function PathView({ habits, logs, userId }: { habits: Habit[]; logs: Logs; userId: string }) {
  const philosophyKey = `habits-philosophy_${userId}`;
  // shortcut: el diario vive solo en este dispositivo; pasar a una tabla de Supabase si hay que sincronizarlo.
  const journalKey = `habits-journal_${userId}`;
  const [activeId, setActiveId] = useState(() => readJSON(philosophyKey, 'kaizen'));
  const [journal, setJournal] = useState<Record<string, string>>(() => readJSON(journalKey, {}));
  const active = PHILOSOPHIES.find((p) => p.id === activeId) ?? PHILOSOPHIES[0];
  const todayKey = formatDateKey(new Date());

  const ctx = useMemo<PathContext>(() => {
    const days = (n: number, offset = 0) =>
      Array.from({ length: n }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - i - offset);
        return formatDateKey(d);
      });
    const done = (k: string, h: Habit) => Boolean(logs[k]?.[h.id]);
    const pct = (keys: string[]) => {
      const total = keys.length * habits.length;
      const hits = keys.reduce((s, k) => s + habits.filter((h) => done(k, h)).length, 0);
      return total ? Math.round((hits / total) * 100) : 0;
    };
    const [today, yesterday] = days(2);
    const week = days(7);
    const rate = (h: Habit) => week.filter((k) => done(k, h)).length;
    return {
      habits,
      doneToday: habits.filter((h) => done(today, h)),
      pendingToday: habits.filter((h) => !done(today, h)),
      missedTwice: habits.filter((h) => !done(yesterday, h) && !done(today, h)),
      weakest: habits.length ? habits.reduce((a, b) => (rate(b) < rate(a) ? b : a)) : null,
      weekPct: pct(week),
      prevWeekPct: pct(days(7, 7)),
      activeDays30: days(30).filter((k) => habits.some((h) => done(k, h))).length
    };
  }, [habits, logs]);

  const choose = (id: string) => {
    setActiveId(id);
    localStorage.setItem(philosophyKey, JSON.stringify(id));
  };
  const write = (text: string) => {
    const next = { ...journal, [todayKey]: text };
    setJournal(next);
    try {
      localStorage.setItem(journalKey, JSON.stringify(next));
    } catch {
      // almacenamiento lleno o bloqueado: el texto queda en pantalla
    }
  };

  return (
    <>
      <section>
        <h2 className="ios-section-header">{active.name}</h2>
        <div className="ios-group">
          <div className="ios-row flex-col !items-start !gap-1">
            <span className="flex items-center gap-2 text-headline">
              <Sparkles className="size-4 shrink-0 text-accent" aria-hidden />
              Hoy
            </span>
            <p className="text-subhead">{active.insight(ctx)}</p>
          </div>
          <div className="ios-row flex-col !items-start !gap-2">
            <p className="text-subhead text-label-2">{active.idea}</p>
            <ul className="flex flex-col gap-1.5">
              {active.practices.map((t) => (
                <li key={t} className="flex items-start gap-2 text-subhead">
                  <Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section>
        <label htmlFor="journal" className="ios-section-header block">
          Diario · {active.prompt}
        </label>
        <div className="ios-group">
          <textarea
            id="journal"
            rows={4}
            maxLength={2000}
            value={journal[todayKey] ?? ''}
            onChange={(e) => write(e.target.value)}
            placeholder="Escribe tu reflexión de hoy…"
            className="block w-full resize-none bg-transparent px-4 py-3 outline-none placeholder:text-label-3"
          />
        </div>
        <p className="ios-section-footer">Se guarda en este dispositivo.</p>
      </section>

      <section>
        <h2 className="ios-section-header">Filosofías</h2>
        <div className="ios-group" style={inset}>
          {PHILOSOPHIES.map((p) => (
            <button key={p.id} type="button" className="ios-row" aria-pressed={p.id === active.id} onClick={() => choose(p.id)}>
              <span className="ios-icon">
                <Compass aria-hidden />
              </span>
              <div className="min-w-0 flex-1 text-left">
                <p className="truncate">{p.name}</p>
                <p className="truncate text-footnote text-label-2">{p.origin}</p>
              </div>
              {p.id === active.id && <Check className="size-5 shrink-0 text-accent" aria-hidden />}
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
