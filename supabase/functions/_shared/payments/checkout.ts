import { CURRENCY, getPaymentClient, getPreApprovalClient, getPreferenceClient } from './client.ts';
import type { CheckoutInput, CheckoutResult } from './types.ts';

// En sandbox Mercado Pago exige un email de test_user; en producción se usa el del cliente.
function payerEmail(email?: string): string {
  if (email && email.includes('@')) return email;
  const fallback = Deno.env.get('MERCADOPAGO_TEST_PAYER_EMAIL');
  if (!fallback) throw new Error('Falta email del pagador (o MERCADOPAGO_TEST_PAYER_EMAIL).');
  return fallback;
}

// Mercado Pago rechaza 'localhost' en back_urls, pero acepta 127.0.0.1.
function cleanOrigin(origin: string): string {
  return origin.replace('localhost', '127.0.0.1').replace(/\/$/, '');
}

/**
 * Suscripción recurrente con tarjeta (PreApproval). Con cardToken se cobra al instante y queda 'authorized';
 * sin él devuelve un checkout de Mercado Pago que obliga al pagador a iniciar sesión.
 */
export async function createCardSubscription(input: CheckoutInput): Promise<CheckoutResult> {
  const { item, userId } = input;
  const origin = cleanOrigin(input.origin);
  const isYearly = item.interval === 'year';

  const res = await getPreApprovalClient().create({
    body: {
      reason: `${item.title} (${isYearly ? 'Anual' : 'Mensual'})`,
      auto_recurring: {
        frequency: isYearly ? 12 : 1,
        frequency_type: 'months',
        transaction_amount: item.amount,
        currency_id: CURRENCY,
        ...(input.trialDays && { free_trial: { frequency: input.trialDays, frequency_type: 'days' } }),
      },
      back_url: `${origin}${input.successPath ?? '/success'}`,
      payer_email: payerEmail(input.email),
      status: input.cardToken ? 'authorized' : 'pending',
      ...(input.cardToken && { card_token_id: input.cardToken }),
      external_reference: userId,
    },
  });

  if (input.cardToken) {
    if (!res.id) throw new Error('Mercado Pago no creó la suscripción.');
    return { id: res.id, method: 'card_subscription', status: res.status, nextPaymentDate: (res as any).next_payment_date };
  }
  const url = res.init_point || (res as any).sandbox_init_point;
  if (!res.id || !url) throw new Error('Mercado Pago no devolvió el checkout de la suscripción.');
  return { url, id: res.id, method: 'card_subscription' };
}

/** Pago único con Yape (Preference). Solo PEN. Con yapeToken se cobra al instante dentro de la app. */
export async function createYapePayment(input: CheckoutInput): Promise<CheckoutResult> {
  if (CURRENCY !== 'PEN') throw new Error('Yape está disponible únicamente con la moneda PEN.');
  if (input.yapeToken) return payYapeToken(input);

  const { item, userId } = input;
  const origin = cleanOrigin(input.origin);
  const label = item.interval === 'year' ? '1 Año' : '1 Mes';
  const success = `${origin}${input.successPath ?? '/success'}?payment_type=yape&item_id=${encodeURIComponent(item.id)}&interval=${item.interval}`;

  const res = await getPreferenceClient().create({
    body: {
      items: [
        {
          id: item.id,
          title: `${item.title} (${label}) - Yape`,
          quantity: 1,
          unit_price: item.amount,
          currency_id: CURRENCY,
        },
      ],
      payer: { email: payerEmail(input.email) },
      back_urls: {
        success,
        failure: `${origin}${input.failurePath ?? '/cancel'}`,
        pending: `${success}&pending=true`,
      },
      payment_methods: { default_payment_method_id: 'yape' },
      external_reference: userId,
      metadata: { user_id: userId, item_id: item.id, interval: item.interval },
    },
  });

  const url = res.init_point || (res as any).sandbox_init_point;
  if (!res.id || !url) throw new Error('Mercado Pago no devolvió el checkout de Yape.');
  return { url, id: res.id, method: 'yape' };
}

async function payYapeToken(input: CheckoutInput): Promise<CheckoutResult> {
  const { item, userId } = input;
  const res = await getPaymentClient().create({
    body: {
      token: input.yapeToken,
      transaction_amount: item.amount,
      installments: 1,
      payment_method_id: 'yape',
      description: `${item.title} (${item.interval === 'year' ? '1 Año' : '1 Mes'}) - Yape`,
      payer: { email: payerEmail(input.email) },
      external_reference: userId,
      metadata: { user_id: userId, item_id: item.id, interval: item.interval },
    },
    requestOptions: { idempotencyKey: crypto.randomUUID() },
  });
  if (!res.id) throw new Error('Mercado Pago no creó el pago con Yape.');
  return { id: String(res.id), method: 'yape', status: res.status, statusDetail: res.status_detail };
}

/** Pausa, reactiva o cancela una suscripción con tarjeta. */
export async function setSubscriptionStatus(
  preapprovalId: string,
  status: 'paused' | 'cancelled' | 'authorized'
): Promise<string> {
  const res = await getPreApprovalClient().update({ id: preapprovalId, body: { status } });
  return res.status || status;
}
