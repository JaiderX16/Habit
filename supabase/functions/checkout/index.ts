// Crea el checkout de Mercado Pago para Habits Pro. Requiere sesión de Supabase.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { createCardSubscription, createYapePayment } from '../_shared/payments/index.ts';

// Precios en PEN. La app muestra los mismos en src/lib/pro.ts; los que cuentan son estos.
const PRICES = { month: 4.9, year: 39 } as const;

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

  const { method, interval } = await req.json().catch(() => ({}));
  if ((method !== 'card' && method !== 'yape') || (interval !== 'month' && interval !== 'year')) {
    return json({ error: 'Método o plan inválido.' }, 400);
  }

  // Pruebas: pagador y vendedor deben ser test users. Con MERCADOPAGO_TEST_PAYER_EMAIL puesto se usa ese
  // (el token del vendedor de prueba también empieza con APP_USR). En producción, borrar ese secreto.
  const live = !Deno.env.get('MERCADOPAGO_TEST_PAYER_EMAIL');
  const input = {
    item: { id: 'pro', title: 'Habits Pro', amount: PRICES[interval as 'month' | 'year'], interval },
    userId: user.id,
    email: live ? user.email : undefined,
    // APP_URL para Android (su origen https://localhost no es alcanzable desde Mercado Pago).
    origin: Deno.env.get('APP_URL') || req.headers.get('origin') || '',
    successPath: '/',
    failurePath: '/'
  };
  if (!input.origin) return json({ error: 'Falta APP_URL.' }, 500);

  try {
    const res = method === 'yape' ? await createYapePayment(input) : await createCardSubscription(input);
    return json(res);
  } catch (e) {
    console.error('checkout', e);
    return json({ error: e instanceof Error ? e.message : 'No se pudo crear el pago.' }, 500);
  }
});
