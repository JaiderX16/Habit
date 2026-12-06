import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';

// Solo para mostrar; el cobro usa los precios de supabase/functions/checkout.
// shortcut: Pro gratis para todos mientras el pago no funciona; ponlo en false para volver a cobrar.
export const PRO_FREE_FOR_ALL = false;

export const PRO_PRICES = { month: 4.9, year: 39 } as const;
export type ProInterval = keyof typeof PRO_PRICES;
export type ProMethod = 'card' | 'yape';

type Subscription = { status: string; method: string; next_payment_date: string | null };

// Tarjeta: activa mientras Mercado Pago la tenga 'authorized'. Yape: hasta la fecha pagada.
export const isActive = (s: Subscription | null, now = new Date()) =>
  !!s && s.status === 'authorized' && (s.method !== 'yape' || (!!s.next_payment_date && new Date(s.next_payment_date) > now));

export function usePro(userId?: string) {
  const [sub, setSub] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!supabase || !userId) return setLoading(false);
    const { data } = await supabase
      .from('subscriptions')
      .select('status, method, next_payment_date')
      .eq('user_id', userId)
      .maybeSingle();
    setSub(data);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    refresh();
    // Al volver de Mercado Pago (pestaña o navegador del sistema en Android) el webhook ya puede haber llegado.
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [refresh]);

  return { isPro: PRO_FREE_FOR_ALL || isActive(sub), sub, loading: !PRO_FREE_FOR_ALL && loading, refresh };
}

async function invokeCheckout(body: Record<string, string>) {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data, error } = await supabase.functions.invoke('checkout', { body });
  if (error || !data) {
    const res = await error?.context?.json?.().catch(() => null);
    throw new Error(res?.error || 'No se pudo iniciar el pago.');
  }
  return data as { url?: string; status?: string };
}

export async function startCheckout(method: ProMethod, interval: ProInterval) {
  const data = await invokeCheckout({ method, interval });
  if (!data.url) throw new Error('No se pudo iniciar el pago.');
  // En Android, Capacitor abre las URLs externas en el navegador del sistema.
  window.location.assign(data.url);
}

/** Tarjeta escrita en la app (Card Payment Brick): crea la suscripción ya cobrada, sin iniciar sesión en Mercado Pago. */
export async function subscribeWithCard(interval: ProInterval, cardToken: string) {
  const data = await invokeCheckout({ method: 'card', interval, card_token: cardToken });
  if (data.status !== 'authorized') throw new Error('La tarjeta no fue aprobada.');
}

export const MP_PUBLIC_KEY = import.meta.env.VITE_MERCADOPAGO_PUBLIC_KEY as string | undefined;
