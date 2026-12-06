import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  BadgeCheck,
  CalendarClock,
  CalendarDays,
  Check,
  Compass,
  Crown,
  CreditCard,
  KeyRound,
  Lock,
  NotebookPen,
  RotateCcw,
  Smartphone,
  Sparkles,
  Target,
  TrendingUp
} from 'lucide-react';
import { Button, Dialog, Input, Progress, SegmentedControl, Select, Sheet, Spinner, type SelectItem } from '../../glisse/src';
// Para que el campo seguro de Mercado Pago tenga el mismo vidrio que un Input de glisse.
import { useRefraction } from '../../glisse/src/internal/refraction';
import { CheckCircle, Section, Tiles } from './ios';
import type { Habit, Logs } from '../utils/types';
// Misma clave que App.tsx: YYYY-MM-DD en hora local.
const formatDateKey = (d: Date) => d.toLocaleDateString('sv-SE');
import { PHILOSOPHIES, type PathContext } from '../utils/philosophies';
import {
  cancelSubscription,
  inTrial,
  MP_PUBLIC_KEY,
  payWithYape,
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
  sub: Subscription | null;
  onError: (message: string) => void;
  /** Tras pagar o cancelar: muestra el aviso y vuelve a leer la suscripción. */
  onSuccess: (message: string) => void;
}

export function ProView({ isPro, loading, habits, logs, userId, sub, onError, onSuccess }: Props) {
  const ctx = usePathContext(habits, logs);
  if (loading) {
    return (
      <div className="grid place-items-center py-16">
        <Spinner aria-label="Cargando" />
      </div>
    );
  }
  return isPro ? (
    <>
      <PathView ctx={ctx} userId={userId} />
      {sub && <SubscriptionSection sub={sub} onError={onError} onSuccess={onSuccess} />}
    </>
  ) : (
    // Sin fila previa hay prueba gratis; quien ya se suscribió alguna vez no la repite (lo decide el servidor).
    <Paywall ctx={ctx} trial={!sub} onError={onError} onSuccess={onSuccess} />
  );
}

function Paywall({
  ctx,
  trial,
  onError,
  onSuccess
}: {
  ctx: PathContext;
  trial: boolean;
  onError: (message: string) => void;
  onSuccess: (message: string) => void;
}) {
  const [plan, setPlan] = useState<ProInterval>('year');
  const [busy, setBusy] = useState<ProMethod | null>(null);
  const [sheet, setSheet] = useState<ProMethod | null>(null);
  const saving = Math.round((1 - PRO_PRICES.year / (PRO_PRICES.month * 12)) * 100);

  const pay = async (method: ProMethod) => {
    // Sin public key (p. ej. un build viejo) se usa el checkout de Mercado Pago, que sale de la app.
    if (MP_PUBLIC_KEY) return setSheet(method);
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
        <p className="text-title-2">Tu coach de hábitos</p>
        <p className="text-subhead text-label-2">
          Registrar no basta. Pro lee tus datos, te dice qué hacer hoy y te guía con un plan de 7 días.
        </p>
      </div>

      <Section title="Lo que Pro ve en tus datos" footer="Calculado con tus registros. Con Pro lo ves todo, cada día.">
        <div className="ios-row !items-start">
          <span className="ios-icon text-accent">
            <CalendarDays aria-hidden />
          </span>
          <p className="flex-1 text-subhead">
            {ctx.bestDay
              ? `Tu mejor día es el ${ctx.bestDay.name}: completas el ${ctx.bestDay.pct} % de tus hábitos.`
              : 'Registra unos días y Pro te dirá qué día de la semana rindes más.'}
          </p>
        </div>
        {[
          ctx.weakest ? `“${ctx.weakest.title}” es el hábito que más se te cae. Esto es lo que te conviene hacer hoy…` : 'Tu hábito más frágil y qué hacer con él hoy…',
          `Esta semana vas al ${ctx.weekPct} %. Tu plan para la próxima empieza por…`
        ].map((t) => (
          <div key={t} className="ios-row !items-start">
            <span className="ios-icon">
              <Lock aria-hidden />
            </span>
            <p className="flex-1 select-none text-subhead blur-[5px]" aria-hidden>
              {t}
            </p>
            <span className="sr-only">Disponible con Pro</span>
          </div>
        ))}
      </Section>

      <Section title="Qué incluye">
        {[
          { icon: <Target aria-hidden />, title: 'Programas de 7 días', text: 'Un paso concreto cada día, según la filosofía que elijas.' },
          { icon: <Sparkles aria-hidden />, title: 'Coach diario', text: 'Un consejo con tus datos reales: qué hacer hoy y por qué.' },
          { icon: <TrendingUp aria-hidden />, title: 'Informe semanal', text: 'Tu mejor día, tu hábito más constante y el que hay que reforzar.' },
          { icon: <NotebookPen aria-hidden />, title: 'Diario guiado', text: 'Una pregunta cada día y el historial de lo que escribiste.' }
        ].map((b) => (
          <div key={b.title} className="ios-row !items-start">
            <span className="ios-icon text-accent">{b.icon}</span>
            <div className="min-w-0 flex-1">
              <p>{b.title}</p>
              <p className="text-footnote text-label-2">{b.text}</p>
            </div>
          </div>
        ))}
      </Section>

      <Section title={`${PHILOSOPHIES.length} filosofías para elegir`}>
        <div className="flex flex-wrap gap-2 p-4">
          {PHILOSOPHIES.map((p) => (
            <span key={p.id} className="rounded-full bg-fill px-3 py-1.5 text-footnote">
              {p.name}
            </span>
          ))}
        </div>
      </Section>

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
        <Button variant="filled" size="lg" className="w-full" icon={<CreditCard />} loading={busy === 'card'} disabled={!!busy} onClick={() => pay('card')}>
          {trial ? `Probar ${TRIAL_DAYS} días gratis` : 'Suscribirme con tarjeta'}
        </Button>
        <Button size="lg" className="w-full" icon={<Smartphone />} loading={busy === 'yape'} disabled={!!busy} onClick={() => pay('yape')}>
          Pagar con Yape
        </Button>
        <p className="ios-section-footer">
          Tarjeta: {trial ? `no se cobra nada durante ${TRIAL_DAYS} días; ` : ''}se renueva cada {plan === 'year' ? 'año' : 'mes'} y la
          cancelas cuando quieras desde la app. Yape: pago único por{' '}
          {plan === 'year' ? '1 año' : '1 mes'}. Pagos procesados por Mercado Pago.
        </p>
      </section>

      <PaySheet
        open={sheet === 'card'}
        onOpenChange={(o) => !o && setSheet(null)}
        title={trial ? `${TRIAL_DAYS} días gratis` : 'Pagar con tarjeta'}
        onSuccess={onSuccess}
      >
        {(api) => <CardForm interval={plan} trial={trial} {...api} />}
      </PaySheet>
      <PaySheet open={sheet === 'yape'} onOpenChange={(o) => !o && setSheet(null)} title="Pagar con Yape" onSuccess={onSuccess}>
        {(api) => <YapeForm interval={plan} {...api} />}
      </PaySheet>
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

type SecureFieldHandle = { mount: (id: string) => SecureFieldHandle; unmount: () => void; on: (event: string, cb: (data: any) => void) => void; update: (o: object) => void };

const BUTTON_48 = { '--lg-control-size': '48px' } as React.CSSProperties;

/** El vidrio de un Input de glisse alrededor de un campo seguro de Mercado Pago (un iframe: la tarjeta no toca nuestro código). */
function SecureField({ id, label }: { id: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useRefraction(ref);
  return (
    <section className="min-w-0">
      <p id={`${id}-label`} className="ios-section-header">
        {label}
      </p>
      <div ref={ref} role="group" aria-labelledby={`${id}-label`} className="lg-glass lg-input" data-size="lg" style={{ maxWidth: 'none' }}>
        <div id={id} className="h-full min-w-0 flex-1" />
      </div>
    </section>
  );
}

type PayApi = { onLock: (locked: boolean) => void; onSuccess: (m: string) => void };

/** Un pago en un Sheet de glisse. Mientras cobra no se puede cerrar; al cobrar se cierra. */
function PaySheet({
  open,
  onOpenChange,
  title,
  onSuccess,
  children
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  onSuccess: (m: string) => void;
  children: (api: PayApi) => React.ReactNode;
}) {
  const [locked, setLocked] = useState(false);
  return (
    <Sheet open={open} onOpenChange={(o) => !locked && onOpenChange(o)} dismissible={!locked} title={title} closeButton>
      {children({
        onLock: setLocked,
        onSuccess: (m) => {
          onOpenChange(false);
          onSuccess(m);
        }
      })}
    </Sheet>
  );
}

const digits = (v: string, max: number) => v.replace(/\D/g, '').slice(0, max);

/** Yape sin salir de la app: celular y código de aprobación de Yape → token de Mercado Pago → cobro. */
function YapeForm({ interval, onLock, onSuccess }: { interval: ProInterval } & PayApi) {
  const uid = useId().replace(/:/g, '');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const price = soles(PRO_PRICES[interval]);
  const ok = phone.length === 9 && otp.length === 6;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!ok) return;
    setBusy(true);
    onLock(true);
    setProblem('');
    try {
      await loadMercadoPago();
      const yape = new window.MercadoPago(MP_PUBLIC_KEY, { locale: 'es-PE' }).yape({ otp, phoneNumber: phone });
      const token = await yape.create().catch(() => {
        throw new Error('Revisa el celular y el código de aprobación.');
      });
      await payWithYape(interval, token.id);
      onSuccess(`¡Listo! Ya tienes Habits Pro por ${interval === 'year' ? '1 año' : '1 mes'}.`);
    } catch (e) {
      setOtp(''); // un código de aprobación no sirve dos veces
      setProblem(e instanceof Error ? e.message : 'No se pudo completar el pago.');
    } finally {
      setBusy(false);
      onLock(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <p className="text-center">
        <span className="text-title-2 tabular-nums">{price}</span>
        <span className="block text-footnote text-label-2">
          Pago único por {interval === 'year' ? '1 año' : '1 mes'}. No se renueva solo.
        </span>
      </p>

      <section>
        <label htmlFor={`${uid}-phone`} className="ios-section-header block">
          Celular de Yape
        </label>
        <Input
          id={`${uid}-phone`}
          required
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="987 654 321"
          icon={<Smartphone />}
          value={phone}
          onValueChange={(v) => setPhone(digits(v, 9))}
          size="lg"
          style={{ maxWidth: 'none' }}
        />
      </section>

      <section>
        <label htmlFor={`${uid}-otp`} className="ios-section-header block">
          Código de aprobación
        </label>
        <Input
          id={`${uid}-otp`}
          required
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="6 dígitos"
          icon={<KeyRound />}
          value={otp}
          onValueChange={(v) => setOtp(digits(v, 6))}
          size="lg"
          style={{ maxWidth: 'none' }}
        />
        <p className="ios-section-footer">En Yape toca el menú ☰ → Código de aprobación. Dura unos minutos.</p>
      </section>

      {problem && (
        <p role="alert" className="text-center text-footnote text-red">
          {problem}
        </p>
      )}

      <div className="flex flex-col gap-3">
        <Button type="submit" variant="filled" size="lg" style={BUTTON_48} className="w-full" icon={<Lock />} loading={busy} disabled={!ok || busy}>
          Pagar {price}
        </Button>
        <p className="ios-section-footer text-center">Pago seguro con Mercado Pago.</p>
      </div>
    </form>
  );
}

function CardForm({ interval, trial, onLock, onSuccess }: { interval: ProInterval; trial: boolean } & PayApi) {
  const uid = useId().replace(/:/g, '');
  const ids = { number: `${uid}-number`, expiry: `${uid}-expiry`, cvv: `${uid}-cvv` };
  const mp = useRef<any>(null);
  const [ready, setReady] = useState(false);
  const [docTypes, setDocTypes] = useState<SelectItem[]>([{ value: 'DNI', label: 'DNI' }]);
  const [name, setName] = useState('');
  const [docType, setDocType] = useState('DNI');
  const [doc, setDoc] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const price = soles(PRO_PRICES[interval]);
  const per = interval === 'year' ? 'año' : 'mes';

  useEffect(() => {
    let gone = false;
    const fields: SecureFieldHandle[] = [];
    loadMercadoPago()
      .then(async () => {
        if (gone) return;
        const m = (mp.current = new window.MercadoPago(MP_PUBLIC_KEY, { locale: 'es-PE' }));
        // El iframe no hereda estilos: se le pasan los del Input de glisse que lo envuelve.
        const shell = getComputedStyle(document.getElementById(ids.number)!.parentElement!);
        const style = {
          height: '100%',
          padding: '0',
          fontSize: shell.getPropertyValue('--lg-control-font').trim() || '16px',
          fontFamily: shell.fontFamily,
          color: shell.color,
          placeholderColor: shell.getPropertyValue('--lg-placeholder').trim() || 'rgba(127,127,127,0.6)'
        };
        const number = m.fields.create('cardNumber', { placeholder: '1234 1234 1234 1234', style }).mount(ids.number);
        const expiry = m.fields.create('expirationDate', { placeholder: 'MM/AA', mode: 'short', style }).mount(ids.expiry);
        const cvv = m.fields.create('securityCode', { placeholder: '123', style }).mount(ids.cvv);
        fields.push(number, expiry, cvv);
        // Amex pide 4 dígitos de CVV: el largo sale del BIN.
        number.on('binChange', ({ bin }: { bin?: string }) => {
          if (!bin) return;
          m.getPaymentMethods({ bin })
            .then(({ results }: any) => {
              const code = results?.[0]?.settings?.[0]?.security_code;
              if (code) cvv.update({ settings: code });
            })
            .catch(() => {});
        });
        setReady(true);
        const types: { id: string; name: string }[] = await m.getIdentificationTypes().catch(() => []);
        if (!gone && types.length) setDocTypes(types.map((t) => ({ value: t.id, label: t.name })));
      })
      .catch((e) => !gone && setProblem(e instanceof Error ? e.message : 'No se pudo cargar el pago.'));
    return () => {
      gone = true;
      fields.forEach((f) => f.unmount());
    };
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!mp.current) return;
    setBusy(true);
    onLock(true);
    setProblem('');
    try {
      const token = await mp.current.fields
        .createCardToken({ cardholderName: name.trim(), identificationType: docType, identificationNumber: doc.trim() })
        .catch(() => {
          throw new Error('Revisa los datos de la tarjeta.');
        });
      const { trialDays } = await subscribeWithCard(interval, token.id);
      onSuccess(trialDays ? `Prueba gratis activada: ${trialDays} días sin costo.` : '¡Listo! Ya tienes Habits Pro.');
    } catch (e) {
      setProblem(e instanceof Error ? e.message : 'No se pudo completar el pago.');
    } finally {
      setBusy(false);
      onLock(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <p className="text-center">
        <span className="text-title-2 tabular-nums">{trial ? 'S/ 0.00' : price}</span>
        <span className="text-subhead text-label-2"> {trial ? 'hoy' : `/ ${per}`}</span>
        {trial && (
          <span className="block text-footnote text-label-2">
            Luego {price} / {per}. Cancela antes de {TRIAL_DAYS} días y no pagas nada.
          </span>
        )}
      </p>

      <SecureField id={ids.number} label="Número de tarjeta" />
      <div className="grid grid-cols-2 gap-3">
        <SecureField id={ids.expiry} label="Vencimiento" />
        <SecureField id={ids.cvv} label="CVV" />
      </div>

      <section>
        <label htmlFor={`${uid}-name`} className="ios-section-header block">
          Titular
        </label>
        <Input
          id={`${uid}-name`}
          required
          autoComplete="cc-name"
          placeholder="Como aparece en la tarjeta"
          value={name}
          onValueChange={setName}
          size="lg"
          style={{ maxWidth: 'none' }}
        />
      </section>

      <section>
        <label htmlFor={`${uid}-doc`} className="ios-section-header block">
          Documento del titular
        </label>
        <div className="flex gap-2">
          <Select
            aria-label="Tipo de documento"
            items={docTypes}
            value={docType}
            onValueChange={setDocType}
            size="lg"
            style={{ '--lg-control-size': '44px' } as React.CSSProperties}
          />
          <Input
            id={`${uid}-doc`}
            required
            inputMode={docType === 'DNI' ? 'numeric' : 'text'}
            placeholder="Número"
            value={doc}
            onValueChange={setDoc}
            size="lg"
            style={{ maxWidth: 'none' }}
          />
        </div>
      </section>

      {problem && (
        <p role="alert" className="text-center text-footnote text-red">
          {problem}
        </p>
      )}

      <div className="flex flex-col gap-3">
        <Button type="submit" variant="filled" size="lg" style={BUTTON_48} className="w-full" icon={<Lock />} loading={busy} disabled={!ready || busy}>
          {trial ? `Empezar ${TRIAL_DAYS} días gratis` : `Pagar ${price}`}
        </Button>
        <p className="ios-section-footer text-center">Pago seguro con Mercado Pago. Los datos de tu tarjeta no pasan por Habits.</p>
      </div>
    </form>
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

const shortDate = (key: string) =>
  new Date(`${key}T12:00:00`).toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short' });

/** Todo lo que Pro calcula con los registros: consejo, informe y vista previa del paywall. */
function usePathContext(habits: Habit[], logs: Logs): PathContext {
  return useMemo<PathContext>(() => {
    const days = (n: number, offset = 0) =>
      Array.from({ length: n }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - i - offset);
        return formatDateKey(d);
      });
    const done = (k: string, h: Habit) => Boolean(logs[k]?.[h.id]);
    const pctOf = (keys: string[]) => {
      const total = keys.length * habits.length;
      const hits = keys.reduce((s, k) => s + habits.filter((h) => done(k, h)).length, 0);
      return total ? Math.round((hits / total) * 100) : 0;
    };
    const [today, yesterday] = days(2);
    const week = days(7);
    const rate = (h: Habit) => week.filter((k) => done(k, h)).length;

    // Mejor día de la semana en las últimas 4 semanas; solo si hay registros.
    const byWeekday = new Map<number, string[]>();
    for (const k of days(28)) {
      const wd = new Date(`${k}T12:00:00`).getDay();
      byWeekday.set(wd, [...(byWeekday.get(wd) ?? []), k]);
    }
    let bestDay: PathContext['bestDay'] = null;
    for (const [wd, keys] of byWeekday) {
      const pct = pctOf(keys);
      if (pct > 0 && (!bestDay || pct > bestDay.pct)) {
        const name = new Date(2024, 0, 7 + wd).toLocaleDateString('es-PE', { weekday: 'long' }); // 7-ene-2024 fue domingo
        bestDay = { name, pct };
      }
    }
    const strongest = habits.length ? habits.reduce((a, b) => (rate(b) > rate(a) ? b : a)) : null;

    return {
      habits,
      doneToday: habits.filter((h) => done(today, h)),
      pendingToday: habits.filter((h) => !done(today, h)),
      missedTwice: habits.filter((h) => !done(yesterday, h) && !done(today, h)),
      weakest: habits.length ? habits.reduce((a, b) => (rate(b) < rate(a) ? b : a)) : null,
      strongest: strongest && rate(strongest) > 0 ? strongest : null,
      weekPct: pctOf(week),
      prevWeekPct: pctOf(days(7, 7)),
      activeDays30: days(30).filter((k) => habits.some((h) => done(k, h))).length,
      activeDays7: week.filter((k) => habits.some((h) => done(k, h))).length,
      bestDay
    };
  }, [habits, logs]);
}

type ProgramState = { start: string; done: number[] };
const daysBetween = (from: string, to: string) =>
  Math.round((new Date(`${to}T12:00:00`).getTime() - new Date(`${from}T12:00:00`).getTime()) / 864e5);

function PathView({ ctx, userId }: { ctx: PathContext; userId: string }) {
  const philosophyKey = `habits-philosophy_${userId}`;
  // shortcut: diario y programas viven solo en este dispositivo; pasar a Supabase si hay que sincronizarlos.
  const journalKey = `habits-journal_${userId}`;
  const programKey = `habits-program_${userId}`;
  const [activeId, setActiveId] = useState(() => readJSON(philosophyKey, 'kaizen'));
  const [journal, setJournal] = useState<Record<string, string>>(() => readJSON(journalKey, {}));
  const [programs, setPrograms] = useState<Record<string, ProgramState>>(() => readJSON(programKey, {}));
  const active = PHILOSOPHIES.find((p) => p.id === activeId) ?? PHILOSOPHIES[0];
  const todayKey = formatDateKey(new Date());

  const save = (key: string, value: unknown) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // almacenamiento lleno o bloqueado: queda en pantalla
    }
  };
  const choose = (id: string) => {
    setActiveId(id);
    save(philosophyKey, id);
  };
  const write = (text: string) => {
    const next = { ...journal, [todayKey]: text };
    setJournal(next);
    save(journalKey, next);
  };
  const setProgram = (state: ProgramState | null) => {
    const next = { ...programs };
    if (state) next[active.id] = state;
    else delete next[active.id];
    setPrograms(next);
    save(programKey, next);
  };

  const program = programs[active.id];
  const dayIndex = program ? daysBetween(program.start, todayKey) : -1; // 0 = primer día
  const finished = !!program && program.done.length === active.program.length;
  const toggleStep = (i: number) =>
    program &&
    setProgram({ ...program, done: program.done.includes(i) ? program.done.filter((d) => d !== i) : [...program.done, i] });

  const delta = ctx.weekPct - ctx.prevWeekPct;
  const past = Object.entries(journal)
    .filter(([k, t]) => k !== todayKey && t.trim())
    .sort(([a], [b]) => b.localeCompare(a));
  const written = past.length + (journal[todayKey]?.trim() ? 1 : 0);

  return (
    <>
      <section>
        <h2 className="ios-section-header">{active.name} · hoy</h2>
        <div className="ios-group">
          <div className="ios-row !items-start">
            <span className="ios-icon text-accent">
              <Sparkles aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-headline">Tu coach</p>
              <p className="text-subhead">{active.insight(ctx)}</p>
            </div>
          </div>
        </div>
      </section>

      <Section
        title={`Programa de ${active.program.length} días`}
        footer={
          program
            ? finished
              ? undefined
              : 'Marca cada paso cuando lo hagas. Puedes ponerte al día con los pasos anteriores.'
            : active.idea
        }
      >
        {!program ? (
          <div className="flex flex-col items-center gap-3 px-6 py-6 text-center">
            <p className="text-subhead text-label-2">Un paso concreto por día para aplicar {active.name} a tus hábitos.</p>
            <Button variant="filled" size="lg" icon={<Target />} onClick={() => setProgram({ start: todayKey, done: [] })}>
              Empezar hoy
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-2 px-4 py-3.5">
              <div className="flex items-baseline justify-between">
                <span className="text-headline">
                  {finished ? '¡Programa completado!' : `Día ${Math.min(dayIndex + 1, active.program.length)} de ${active.program.length}`}
                </span>
                <span className="text-footnote text-label-2 tabular-nums">
                  {program.done.length}/{active.program.length}
                </span>
              </div>
              <Progress value={program.done.length} max={active.program.length} aria-label="Avance del programa" style={{ maxWidth: 'none' }} />
            </div>
            {active.program.map((step, i) => {
              const open = i <= dayIndex;
              const isDone = program.done.includes(i);
              return (
                <div key={i} className={`ios-row ${open ? '' : 'opacity-40'}`} aria-current={i === dayIndex ? 'step' : undefined}>
                  <span className={`w-12 shrink-0 text-footnote tabular-nums ${i === dayIndex ? 'text-accent' : 'text-label-2'}`}>Día {i + 1}</span>
                  <p className={`min-w-0 flex-1 text-subhead ${isDone ? 'text-label-2 line-through' : ''}`}>{step}</p>
                  {open ? (
                    <CheckCircle done={isDone} label={`${isDone ? 'Desmarcar' : 'Marcar'} día ${i + 1}`} onClick={() => toggleStep(i)} />
                  ) : (
                    <Lock className="size-4 shrink-0 text-label-3" aria-label="Aún no" />
                  )}
                </div>
              );
            })}
            {(finished || dayIndex >= active.program.length) && (
              <button type="button" className="ios-row justify-center text-accent" onClick={() => setProgram({ start: todayKey, done: [] })}>
                <RotateCcw className="size-4" aria-hidden />
                Repetir programa
              </button>
            )}
          </>
        )}
      </Section>

      <Section title="Tu semana" footer="Últimos 7 días frente a los 7 anteriores. El mejor día se calcula con 4 semanas.">
        <Tiles
          items={[
            {
              label: 'Semana',
              value: `${ctx.weekPct}%`,
              note: delta === 0 ? 'igual' : `${delta > 0 ? '+' : ''}${delta} pts`,
              noteClass: delta > 0 ? 'text-green' : delta < 0 ? 'text-red' : 'text-label-2'
            },
            { label: 'Días activos', value: ctx.activeDays7, note: 'de 7' },
            { label: 'Mejor día', value: ctx.bestDay ? ctx.bestDay.name.slice(0, 3) : '—', note: ctx.bestDay ? `${ctx.bestDay.pct}%` : 'sin datos' }
          ]}
        />
        {ctx.strongest && (
          <div className="ios-row">
            <span className="ios-icon text-green">
              <TrendingUp aria-hidden />
            </span>
            <span className="flex-1">Más constante</span>
            <span className="truncate text-label-2">{ctx.strongest.title}</span>
          </div>
        )}
        {ctx.weakest && ctx.weakest.id !== ctx.strongest?.id && (
          <div className="ios-row">
            <span className="ios-icon text-orange">
              <Target aria-hidden />
            </span>
            <span className="flex-1">A reforzar</span>
            <span className="truncate text-label-2">{ctx.weakest.title}</span>
          </div>
        )}
      </Section>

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
        <p className="ios-section-footer">
          Se guarda en este dispositivo{written ? ` · ${written} ${written === 1 ? 'día escrito' : 'días escritos'}` : ''}.
        </p>
      </section>

      {past.length > 0 && (
        <Section title="Entradas anteriores">
          {past.slice(0, 5).map(([k, t]) => (
            <div key={k} className="ios-row !items-start">
              <span className="w-20 shrink-0 text-footnote text-label-2">{shortDate(k)}</span>
              <p className="line-clamp-2 min-w-0 flex-1 text-subhead">{t}</p>
            </div>
          ))}
        </Section>
      )}

      <section>
        <h2 className="ios-section-header">Filosofías</h2>
        <div className="ios-group">
          {PHILOSOPHIES.map((p) => {
            const st = programs[p.id];
            return (
              <button key={p.id} type="button" className="ios-row" aria-pressed={p.id === active.id} onClick={() => choose(p.id)}>
                <span className="ios-icon">
                  <Compass aria-hidden />
                </span>
                <div className="min-w-0 flex-1 text-left">
                  <p className="truncate">{p.name}</p>
                  <p className="truncate text-footnote text-label-2">
                    {st ? `Programa ${st.done.length}/${p.program.length}` : p.origin}
                  </p>
                </div>
                {p.id === active.id && <Check className="size-5 shrink-0 text-accent" aria-hidden />}
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}
