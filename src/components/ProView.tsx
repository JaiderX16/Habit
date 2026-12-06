import React, { useEffect, useId, useMemo, useState } from 'react';
import { BadgeCheck, CalendarClock, Check, Compass, Crown, CreditCard, Lock, Smartphone, Sparkles } from 'lucide-react';
import { Button, Dialog, SegmentedControl, Spinner } from '../../glisse/src';
import { Section } from './ios';
import type { Habit, Logs } from '../utils/types';
// Misma clave que App.tsx: YYYY-MM-DD en hora local.
const formatDateKey = (d: Date) => d.toLocaleDateString('sv-SE');
import { PHILOSOPHIES, type PathContext } from '../utils/philosophies';
import {
  cancelSubscription,
  inTrial,
  MP_PUBLIC_KEY,
  PRO_PRICES,
  startCheckout,
  subscribeWithCard,
  TRIAL_DAYS,
  type ProInterval,
  type ProMethod,
  type Subscription
} from '../lib/pro';

const soles = (n: number) => `S/ ${n.toFixed(2)}`;
const longDate = (iso: string) => new Date(iso).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' });

interface Props {
  isPro: boolean;
  loading: boolean;
  habits: Habit[];
  logs: Logs;
  userId: string;
  email: string;
  sub: Subscription | null;
  onError: (message: string) => void;
  /** Tras pagar o cancelar: muestra el aviso y vuelve a leer la suscripción. */
  onSuccess: (message: string) => void;
}

export function ProView({ isPro, loading, habits, logs, userId, email, sub, onError, onSuccess }: Props) {
  if (loading) {
    return (
      <div className="grid place-items-center py-16">
        <Spinner aria-label="Cargando" />
      </div>
    );
  }
  return isPro ? (
    <>
      <PathView habits={habits} logs={logs} userId={userId} />
      {sub && <SubscriptionSection sub={sub} onError={onError} onSuccess={onSuccess} />}
    </>
  ) : (
    // Sin fila previa hay prueba gratis; quien ya se suscribió alguna vez no la repite (lo decide el servidor).
    <Paywall email={email} trial={!sub} onError={onError} onSuccess={onSuccess} />
  );
}

function Paywall({
  email,
  trial,
  onError,
  onSuccess
}: {
  email: string;
  trial: boolean;
  onError: (message: string) => void;
  onSuccess: (message: string) => void;
}) {
  const [plan, setPlan] = useState<ProInterval>('year');
  const [busy, setBusy] = useState<ProMethod | null>(null);
  const [cardOpen, setCardOpen] = useState(false);
  const saving = Math.round((1 - PRO_PRICES.year / (PRO_PRICES.month * 12)) * 100);

  const pay = async (method: ProMethod) => {
    // Sin public key (p. ej. un build viejo) se usa el checkout de Mercado Pago, que pide iniciar sesión.
    if (method === 'card' && MP_PUBLIC_KEY) return setCardOpen(true);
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
        <ul className="ios-group">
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
          {trial && <span className="block text-footnote text-accent">{TRIAL_DAYS} días gratis con tarjeta, luego se cobra</span>}
          {plan === 'year' && <span className="block text-footnote text-green">Ahorras {saving} % frente al mensual</span>}
        </p>
        {cardOpen ? (
          <CardForm key={plan} interval={plan} email={email} onError={onError} onSuccess={onSuccess} />
        ) : (
          <Button variant="filled" size="lg" className="w-full" icon={<CreditCard />} loading={busy === 'card'} disabled={!!busy} onClick={() => pay('card')}>
            {trial ? `Probar ${TRIAL_DAYS} días gratis` : 'Suscribirme con tarjeta'}
          </Button>
        )}
        <Button size="lg" className="w-full" icon={<Smartphone />} loading={busy === 'yape'} disabled={!!busy} onClick={() => pay('yape')}>
          Pagar con Yape
        </Button>
        <p className="ios-section-footer">
          Tarjeta: {trial ? `no se cobra nada durante ${TRIAL_DAYS} días; ` : ''}se renueva cada {plan === 'year' ? 'año' : 'mes'} y la
          cancelas cuando quieras desde la app. Yape: pago único por{' '}
          {plan === 'year' ? '1 año' : '1 mes'}. Pagos procesados por Mercado Pago.
        </p>
      </section>
    </>
  );
}

declare global {
  interface Window {
    MercadoPago?: any;
  }
}

let sdk: Promise<void> | undefined;
const loadMercadoPago = () =>
  (sdk ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://sdk.mercadopago.com/js/v2';
    s.onload = () => resolve();
    s.onerror = () => {
      sdk = undefined;
      reject(new Error('No se pudo cargar Mercado Pago. Revisa tu conexión.'));
    };
    document.head.appendChild(s);
  }));

/** Card Payment Brick: la tarjeta se escribe aquí y Mercado Pago la tokeniza; los datos nunca pasan por nuestro servidor. */
function CardForm({
  interval,
  email,
  onError,
  onSuccess
}: {
  interval: ProInterval;
  email: string;
  onError: (m: string) => void;
  onSuccess: (m: string) => void;
}) {
  const id = `mp-card-${useId().replace(/:/g, '')}`;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let controller: { unmount: () => void } | undefined;
    let gone = false;
    loadMercadoPago()
      .then(() =>
        new window.MercadoPago(MP_PUBLIC_KEY, { locale: 'es-PE' }).bricks().create('cardPayment', id, {
          initialization: { amount: PRO_PRICES[interval], payer: { email } },
          customization: {
            visual: { style: { theme: document.documentElement.classList.contains('dark') ? 'dark' : 'default' } },
            paymentMethods: { maxInstallments: 1 }
          },
          callbacks: {
            onReady: () => setReady(true),
            // Si la promesa falla, el Brick deja el formulario listo para reintentar.
            onSubmit: ({ token }: { token: string }) =>
              subscribeWithCard(interval, token).then(
                ({ trialDays }) =>
                  onSuccess(trialDays ? `Prueba gratis activada: ${trialDays} días sin costo.` : '¡Listo! Ya tienes Habits Pro.'),
                (e) => {
                  onError(e instanceof Error ? e.message : 'No se pudo completar el pago.');
                  throw e;
                }
              ),
            onError: (e: unknown) => console.error('card brick', e)
          }
        })
      )
      .then((c: { unmount: () => void }) => (gone ? c.unmount() : (controller = c)))
      .catch((e) => onError(e instanceof Error ? e.message : 'No se pudo cargar el pago.'));
    return () => {
      gone = true;
      controller?.unmount();
    };
  }, [id, interval, email]);

  return (
    <div>
      {!ready && (
        <div className="grid place-items-center py-8">
          <Spinner aria-label="Cargando pago" />
        </div>
      )}
      <div id={id} />
    </div>
  );
}

/** Estado de la suscripción y cancelación. */
function SubscriptionSection({
  sub,
  onError,
  onSuccess
}: {
  sub: Subscription;
  onError: (m: string) => void;
  onSuccess: (m: string) => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const card = sub.method !== 'yape';
  const cancelled = sub.status === 'cancelled';
  const trial = inTrial(sub);
  const renews = card && !cancelled;
  const date = sub.next_payment_date ? longDate(sub.next_payment_date) : null;
  const until = date ? `el ${date}` : 'el final del periodo pagado';

  const status = cancelled
    ? { label: 'Cancelada', dot: 'bg-orange' }
    : trial
      ? { label: 'Prueba gratis', dot: 'bg-accent' }
      : { label: 'Activa', dot: 'bg-green' };
  const footer = cancelled
    ? `No se te volverá a cobrar. Mantienes Pro hasta ${until}.`
    : trial
      ? `No se te cobra nada hasta ${until}. Si cancelas antes, no pagas.`
      : card
        ? `Se renueva cada ${sub.interval === 'year' ? 'año' : 'mes'}. Puedes cancelar cuando quieras.`
        : 'Pago único con Yape: no se renueva solo.';

  const cancel = async () => {
    setBusy(true);
    try {
      await cancelSubscription();
      setConfirm(false);
      onSuccess('Suscripción cancelada. No se te volverá a cobrar.');
    } catch (e) {
      onError(e instanceof Error ? e.message : 'No se pudo cancelar.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Section title="Suscripción" footer={footer}>
        <div className="ios-row">
          <span className="ios-icon text-orange">
            <Crown aria-hidden />
          </span>
          <span className="flex-1">Plan</span>
          <span className="text-label-2 tabular-nums">
            {sub.interval ? `${sub.interval === 'year' ? 'Anual' : 'Mensual'} · ${soles(PRO_PRICES[sub.interval])}` : 'Habits Pro'}
          </span>
        </div>
        <div className="ios-row">
          <span className="ios-icon">
            <BadgeCheck aria-hidden />
          </span>
          <span className="flex-1">Estado</span>
          <span className="flex items-center gap-2 text-label-2">
            <span className={`size-2 rounded-full ${status.dot}`} />
            {status.label}
          </span>
        </div>
        {date && (
          <div className="ios-row">
            <span className="ios-icon">
              <CalendarClock aria-hidden />
            </span>
            <span className="flex-1">{renews ? (trial ? 'Primer cobro' : 'Próximo cobro') : 'Pro hasta'}</span>
            <span className="text-label-2">{date}</span>
          </div>
        )}
        <div className="ios-row">
          <span className="ios-icon">{card ? <CreditCard aria-hidden /> : <Smartphone aria-hidden />}</span>
          <span className="flex-1">Método de pago</span>
          <span className="text-label-2">{card ? 'Tarjeta' : 'Yape'}</span>
        </div>
      </Section>

      {renews && (
        <div className="ios-group">
          <button type="button" onClick={() => setConfirm(true)} className="ios-row justify-center text-red">
            Cancelar suscripción
          </button>
        </div>
      )}

      <Dialog
        open={confirm}
        onOpenChange={(open) => !busy && setConfirm(open)}
        title="¿Cancelar Habits Pro?"
        description={
          trial
            ? `No se te cobrará nada. Sigues con Pro hasta ${until}.`
            : `No se te volverá a cobrar. Mantienes Pro hasta ${until}.`
        }
        actions={
          <>
            <Button disabled={busy} onClick={() => setConfirm(false)}>
              Volver
            </Button>
            <Button destructive loading={busy} onClick={cancel}>
              Cancelar suscripción
            </Button>
          </>
        }
      />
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
        <div className="ios-group">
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
