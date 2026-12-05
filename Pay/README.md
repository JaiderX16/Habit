# Módulo de pago — Mercado Pago (tarjeta + Yape)

Carpeta autocontenida `payments/`. Sin UI, sin base de datos, sin framework: tú decides dónde guardar el estado.

- **Tarjeta**: suscripción recurrente mensual/anual (PreApproval).
- **Yape**: pago único (Preference), solo PEN.
- **Webhook**: consulta el recurso en la API de Mercado Pago y te devuelve un evento normalizado.

## Integrar en otro proyecto

1. Copia la carpeta `payments/`.
2. `npm install mercadopago`
3. Variables de entorno (ver `.env.example`):

```
MERCADOPAGO_ACCESS_TOKEN=TEST-...
MERCADOPAGO_CURRENCY=PEN
MERCADOPAGO_TEST_PAYER_EMAIL=test_user_xxx@testuser.com   # solo sandbox
```

## API

```ts
import {
  createCardSubscription, // (CheckoutInput) => { url, id, method }
  createYapePayment,      // (CheckoutInput) => { url, id, method }
  setSubscriptionStatus,  // (preapprovalId, 'paused' | 'cancelled' | 'authorized')
  parseWebhook,           // (URLSearchParams, body) => PaymentEvent | null
} from '@/payments';
```

`CheckoutInput`: `{ item: { id, title, amount, interval: 'month'|'year' }, userId, email?, origin, successPath?, failurePath? }`

Redirige al usuario a `url`. **El acceso se activa solo con el webhook**, no con el retorno a `/success`.

## Ejemplo Next.js (App Router)

```ts
// app/api/checkout/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createCardSubscription, createYapePayment } from '@/payments';

export async function POST(req: NextRequest) {
  const { method, planId, interval, email } = await req.json();
  const plan = MY_PLANS[planId]; // tus planes; nunca confíes en el precio del cliente
  if (!plan) return NextResponse.json({ error: 'Plan inválido' }, { status: 400 });

  const input = {
    item: { id: planId, title: plan.name, amount: interval === 'year' ? plan.yearly : plan.monthly, interval },
    userId: session.userId, // de tu auth
    email,
    origin: req.headers.get('origin') ?? process.env.APP_URL!,
  };
  try {
    const res = method === 'yape' ? await createYapePayment(input) : await createCardSubscription(input);
    await db.savePending(input.userId, res); // guarda res.id
    return NextResponse.json(res);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
```

```ts
// app/api/webhook/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { parseWebhook } from '@/payments';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const event = await parseWebhook(new URL(req.url).searchParams, body);
    if (event) await db.upsertSubscription(event); // userId, status, method, nextPaymentDate...
    return NextResponse.json({ received: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 }); // MP reintenta
  }
}
```

```ts
// app/api/cancel-subscription/route.ts
const status = await setSubscriptionStatus(user.mpPreapprovalId, 'cancelled'); // o 'paused'
```

Configura la URL del webhook en el panel de Mercado Pago: `https://tu-dominio.com/api/webhook`.
