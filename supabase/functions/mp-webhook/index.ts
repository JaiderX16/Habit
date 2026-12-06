// Webhook de Mercado Pago. Desplegar con --no-verify-jwt.
// parseWebhook vuelve a consultar el recurso en la API de Mercado Pago, así que un aviso falso no activa Pro.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { parseWebhook } from '../_shared/payments/index.ts';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

Deno.serve(async (req) => {
  try {
    const body = await req.json().catch(() => ({}));
    const event = await parseWebhook(new URL(req.url).searchParams, body);
    // 'pending' llega al crear un checkout: no debe pisar una suscripción activa.
    if (event && event.status !== 'pending') {
      const { error } = await admin.from('subscriptions').upsert({
        user_id: event.userId,
        status: event.status,
        method: event.method,
        resource_id: event.resourceId,
        // Solo lo que el aviso trae: un preapproval no trae interval y uno cancelado puede no traer fecha.
        ...(event.interval && { interval: event.interval }),
        ...(event.nextPaymentDate && { next_payment_date: event.nextPaymentDate }),
        updated_at: new Date().toISOString()
      });
      if (error) throw new Error(error.message);
    }
    return new Response('ok');
  } catch (e) {
    console.error('mp-webhook', e);
    return new Response('error', { status: 500 }); // Mercado Pago reintenta
  }
});
