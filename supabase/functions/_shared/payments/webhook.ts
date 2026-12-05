import { getPaymentClient, getPreApprovalClient } from './client.ts';
import type { PaymentEvent, PaymentStatus, PlanInterval } from './types.ts';

const asInterval = (v: unknown): PlanInterval | undefined =>
  v === 'year' || v === 'month' ? v : undefined;

/**
 * Procesa una notificación de Mercado Pago. Consulta el recurso en la API
 * (no confía en el body) y devuelve un evento normalizado, o null si no aplica.
 * @param query  searchParams de la URL del webhook
 * @param body   JSON del webhook (puede ser {})
 */
export async function parseWebhook(
  query: URLSearchParams,
  body: any = {}
): Promise<PaymentEvent | null> {
  const topic = query.get('topic') || query.get('type') || body.type;
  const id = query.get('id') || query.get('data.id') || body.data?.id;
  if (!id) return null;

  // Suscripción con tarjeta
  if (topic === 'preapproval' || topic === 'subscription_preapproval') {
    const sub = await getPreApprovalClient().get({ id });
    if (!sub?.external_reference) return null;
    return {
      userId: sub.external_reference,
      method: 'card_subscription',
      status: (sub.status as PaymentStatus) || 'pending',
      isRecurring: true,
      resourceId: id,
      payerId: sub.payer_id ? String(sub.payer_id) : undefined,
      nextPaymentDate: (sub as any).next_payment_date,
    };
  }

  // Pago único con Yape
  if (topic === 'payment' || body.action?.startsWith('payment.')) {
    const pay = await getPaymentClient().get({ id });
    if (pay?.status !== 'approved' || pay.payment_method_id !== 'yape' || !pay.external_reference) {
      return null;
    }
    const meta = (pay.metadata || {}) as { item_id?: string; interval?: string };
    const interval = asInterval(meta.interval) ?? 'month';
    const expires = new Date();
    expires.setDate(expires.getDate() + (interval === 'year' ? 365 : 30));
    return {
      userId: pay.external_reference,
      method: 'yape',
      status: 'authorized',
      isRecurring: false,
      resourceId: String(id),
      itemId: meta.item_id,
      interval,
      nextPaymentDate: expires.toISOString(),
    };
  }

  return null;
}
