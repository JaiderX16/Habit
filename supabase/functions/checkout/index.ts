// Crea el checkout de Mercado Pago para Habits Pro. Requiere sesión de Supabase.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { createCardSubscription, createYapePayment, type CheckoutInput } from '../_shared/payments/index.ts';

// Precios en PEN. La app muestra los mismos en src/lib/pro.ts; los que cuentan son estos.
const PRICES = { month: 4.9, year: 39 } as const;
// Motivos de rechazo de Yape, en palabras del usuario.
const YAPE_REJECTED: Record<string, string> = {
  cc_rejected_call_for_authorize: 'Yape pidió autorizar el pago. Revisa tu app de Yape e inténtalo de nuevo.',
  cc_rejected_insufficient_amount: 'No te alcanza el saldo o el límite diario de Yape.',
  cc_rejected_bad_filled_security_code: 'El código de aprobación no es válido o ya venció. Genera uno nuevo en Yape.',
  cc_rejected_form_error: 'El código de aprobación no es válido o ya venció. Genera uno nuevo en Yape.',
  cc_rejected_max_attempts: 'Demasiados intentos. Espera un momento y genera un código nuevo.'
};

// Prueba gratis con tarjeta, solo la primera vez (quien ya tuvo una fila en subscriptions no la repite).
const TRIAL_DAYS = 7;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } }
  });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return json({ error: 'Inicia sesión para continuar.' }, 401);

  const { method, interval, card_token, yape_token } = await req.json().catch(() => ({}));
  if ((method !== 'card' && method !== 'yape') || (interval !== 'month' && interval !== 'year')) {
    return json({ error: 'Método o plan inválido.' }, 400);
  }

  // Pruebas: pagador y vendedor deben ser test users. Con MERCADOPAGO_TEST_PAYER_EMAIL puesto se usa ese
  // (el token del vendedor de prueba también empieza con APP_USR). En producción, borrar ese secreto.
  const live = !Deno.env.get('MERCADOPAGO_TEST_PAYER_EMAIL');
  const input: CheckoutInput = {
    item: { id: 'pro', title: 'Habits Pro', amount: PRICES[interval as 'month' | 'year'], interval: interval as 'month' | 'year' },
    userId: user.id,
    email: live ? user.email : undefined,
    cardToken: method === 'card' && typeof card_token === 'string' ? card_token : undefined,
    yapeToken: method === 'yape' && typeof yape_token === 'string' ? yape_token : undefined,
    // APP_URL para Android (su origen https://localhost no es alcanzable desde Mercado Pago).
    origin: Deno.env.get('APP_URL') || req.headers.get('origin') || '',
    successPath: '/',
    failurePath: '/'
  };
  if (!input.origin) return json({ error: 'Falta APP_URL.' }, 500);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  if (input.cardToken) {
    const { data: prev } = await admin.from('subscriptions').select('user_id').eq('user_id', user.id).maybeSingle();
    if (!prev) input.trialDays = TRIAL_DAYS;
  }

  try {
    const res = method === 'yape' ? await createYapePayment(input) : await createCardSubscription(input);
    if (input.yapeToken && res.status !== 'approved') {
      return json({ error: YAPE_REJECTED[res.statusDetail ?? ''] ?? 'Yape rechazó el pago. Inténtalo de nuevo.' }, 402);
    }
    // Yape aprobado: Pro por el periodo pagado, sin esperar al webhook (que luego escribe lo mismo).
    if (input.yapeToken) {
      const { error } = await admin.from('subscriptions').upsert({
        user_id: user.id,
        status: 'authorized',
        method: 'yape',
        resource_id: res.id,
        interval,
        next_payment_date: new Date(Date.now() + (interval === 'year' ? 365 : 30) * 864e5).toISOString(),
        updated_at: new Date().toISOString()
      });
      if (error) console.error('checkout upsert', error.message);
    }
    // Tarjeta desde la app: ya está cobrada, se activa Pro sin esperar al webhook (que luego escribe lo mismo).
    if (res.status === 'authorized') {
      const trialEnds = input.trialDays ? new Date(Date.now() + input.trialDays * 864e5).toISOString() : null;
      const { error } = await admin.from('subscriptions').upsert({
        user_id: user.id,
        status: res.status,
        method: res.method,
        resource_id: res.id,
        interval,
        next_payment_date: res.nextPaymentDate ?? trialEnds,
        trial_ends_at: trialEnds,
        updated_at: new Date().toISOString()
      });
      if (error) console.error('checkout upsert', error.message);
    }
    return json({ ...res, trialDays: input.trialDays ?? 0 });
  } catch (e) {
    console.error('checkout', e);
    // Con token, un 400 de Mercado Pago son datos que el usuario puede corregir.
    if ((e as { status?: number })?.status === 400 && (input.cardToken || input.yapeToken)) {
      const msg = input.yapeToken
        ? 'Revisa el celular y el código de aprobación, o genera uno nuevo en Yape.'
        : 'La tarjeta fue rechazada. Revisa los datos o prueba con otra.';
      return json({ error: msg }, 402);
    }
    return json({ error: e instanceof Error ? e.message : 'No se pudo crear el pago.' }, 500);
  }
});
