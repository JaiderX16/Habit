export type PlanInterval = 'month' | 'year';

export type PaymentStatus = 'authorized' | 'paused' | 'cancelled' | 'pending' | 'none';

export type PaymentMethod = 'card_subscription' | 'yape';

/** Lo que se cobra. Tu proyecto define sus planes y pasa solo esto. */
export interface CheckoutItem {
  id: string;
  title: string;
  amount: number;
  interval: PlanInterval;
}

export interface CheckoutInput {
  item: CheckoutItem;
  userId: string;
  email?: string;
  /** Token de tarjeta del Card Payment Brick: la suscripción queda autorizada sin salir de la app. */
  cardToken?: string;
  /** Token de mp.yape() (celular + código de aprobación): pago Yape sin salir de la app. */
  yapeToken?: string;
  /** Días gratis antes del primer cobro (solo tarjeta). */
  trialDays?: number;
  /** URL base de tu app (ej. https://miapp.com). Se usa para back_urls. */
  origin: string;
  successPath?: string; // default /success
  failurePath?: string; // default /cancel
}

export interface CheckoutResult {
  url?: string; // solo en checkouts que redirigen a Mercado Pago
  id: string;
  method: PaymentMethod;
  status?: string;
  statusDetail?: string;
  nextPaymentDate?: string;
}

/** Evento normalizado del webhook. Guárdalo en tu base de datos. */
export interface PaymentEvent {
  userId: string;
  method: PaymentMethod;
  status: PaymentStatus;
  isRecurring: boolean;
  resourceId: string; // preapproval id (tarjeta) o payment id (Yape)
  itemId?: string;
  interval?: PlanInterval;
  nextPaymentDate?: string;
  payerId?: string;
}
