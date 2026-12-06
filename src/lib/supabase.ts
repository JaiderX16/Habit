import { createClient } from '@supabase/supabase-js';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    'Supabase: faltan VITE_SUPABASE_URL y/o VITE_SUPABASE_ANON_KEY. En desarrollo usa .env.local; en Vercel configura ambas variables y vuelve a desplegar.'
  );
}

export const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null;

export const isSupabaseConfigured = Boolean(supabase);

// En el APK, Google vuelve a la app por este deep link (registrado en AndroidManifest.xml).
export const NATIVE_AUTH_REDIRECT = 'com.jaiderx.habits://login';

const handleAuthUrl = async (url?: string | null) => {
  if (!supabase || !url?.startsWith(NATIVE_AUTH_REDIRECT)) return;
  const params = new URLSearchParams(url.split('#')[1] ?? url.split('?')[1] ?? '');
  const access_token = params.get('access_token');
  const refresh_token = params.get('refresh_token');
  const code = params.get('code');
  if (code) await supabase.auth.exchangeCodeForSession(code);
  else if (access_token && refresh_token) await supabase.auth.setSession({ access_token, refresh_token });
};

if (supabase && Capacitor.isNativePlatform()) {
  App.addListener('appUrlOpen', ({ url }) => handleAuthUrl(url));
  App.getLaunchUrl().then((launch) => handleAuthUrl(launch?.url));
}
