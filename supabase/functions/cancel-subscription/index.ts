// Cancela la suscripción con tarjeta del usuario. Mantiene Pro hasta la fecha ya pagada (next_payment_date).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { setSubscriptionStatus } from '../_shared/payments/index.ts';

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

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: sub } = await admin.from('subscriptions').select('status, method, resource_id').eq('user_id', user.id).maybeSingle();
  if (!sub || sub.method !== 'card_subscription' || sub.status !== 'authorized') {
    return json({ error: 'No tienes una suscripción con tarjeta activa.' }, 400);
  }

  try {
    await setSubscriptionStatus(sub.resource_id, 'cancelled');
    // next_payment_date se queda: es hasta cuándo ya pagó.
    const { error } = await admin
      .from('subscriptions')
      .update({ status: 'cancelled', updated_at: new Date().toISOString() })
      .eq('user_id', user.id);
    if (error) throw new Error(error.message);
    return json({ status: 'cancelled' });
  } catch (e) {
    console.error('cancel-subscription', e);
    return json({ error: 'No se pudo cancelar. Inténtalo de nuevo.' }, 500);
  }
});
