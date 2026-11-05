import { createClient } from '@supabase/supabase-js';

// Valores por defecto seguros para evitar que la aplicación colapse en Vercel si no se configuran las variables de entorno
const DEFAULT_SUPABASE_URL = 'https://aizkwhuvviaubzjiawbx.supabase.co';
const DEFAULT_SUPABASE_KEY = 'sb_publishable_KWOBWomIwRwdUmc1Ym2sfQ_XvUQ_IuI';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_KEY;

if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) {
  console.info('Usando configuración por defecto de Supabase.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

