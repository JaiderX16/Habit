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

export async function startCheckout(method: ProMethod, interval: ProInterval) {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data, error } = await supabase.functions.invoke('checkout', { body: { method, interval } });
  if (error || !data?.url) {
    const body = await error?.context?.json?.().catch(() => null);
    throw new Error(body?.error || 'No se pudo iniciar el pago.');
  }
  // En Android, Capacitor abre las URLs externas en el navegador del sistema.
  window.location.assign(data.url);
}
