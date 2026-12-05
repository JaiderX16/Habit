import { MercadoPagoConfig, PreApproval, Preference, Payment } from 'mercadopago';

let mpClient: MercadoPagoConfig | null = null;

export const CURRENCY = process.env.MERCADOPAGO_CURRENCY || 'PEN';

export function getMercadoPagoClient(): MercadoPagoConfig {
  const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!accessToken) {
    throw new Error('MERCADOPAGO_ACCESS_TOKEN no está configurado.');
  }
  if (!mpClient) {
    mpClient = new MercadoPagoConfig({
      accessToken: accessToken.trim(),
      options: { timeout: 10000 },
    });
  }
  return mpClient;
}

export const getPreApprovalClient = () => new PreApproval(getMercadoPagoClient());
export const getPreferenceClient = () => new Preference(getMercadoPagoClient());
export const getPaymentClient = () => new Payment(getMercadoPagoClient());
