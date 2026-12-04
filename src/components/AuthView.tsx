import React, { useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { AlertCircle, Apple, Check, CheckCircle2, Lock, Mail, Moon, Sun } from 'lucide-react';
import { useTheme } from '../lib/use-theme';
import { Button, Input, SegmentedControl } from '../../glisse/src';

interface AuthViewProps {
  onSuccess?: () => void;
}

const GoogleMark = () => (
  <svg className="size-5 shrink-0" viewBox="0 0 24 24" aria-hidden>
    <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.4 9 5 12 5z" />
    <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5.1 3.7-8.9z" />
    <path fill="#FBBC05" d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 12 0 14.5s.7 4.8 1.9 7.2l3.7-2.9c-.2-.7-.4-1.5-.4-2.3z" />
    <path fill="#34A853" d="M12 23.5c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2-6.4-4.8L1.9 16.9C3.7 20.6 7.5 23.5 12 23.5z" />
  </svg>
);

export const AuthView: React.FC<AuthViewProps> = ({ onSuccess }) => {
  const { theme, toggleTheme } = useTheme();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [appleLoading, setAppleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    if (!supabase) return;
    setErrorMsg(null);
    setGoogleLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin
        }
      });
      if (error) throw error;
    } catch (err: any) {
      setErrorMsg(err.message || 'Error al iniciar sesión con Google.');
      setGoogleLoading(false);
    }
  };

  const handleAppleSignIn = async () => {
    if (!supabase) return;
    setErrorMsg(null);
    setAppleLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'apple',
        options: {
          redirectTo: window.location.origin
        }
      });
      if (error) throw error;
    } catch (err: any) {
      setErrorMsg(err.message || 'Error al iniciar sesión con Apple.');
      setAppleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      setErrorMsg('La autenticación no está disponible. Configura las variables de Supabase.');
      return;
    }
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!email.trim() || !password.trim()) {
      setErrorMsg('Por favor completa todos los campos.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setLoading(true);

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: password.trim()
        });

        if (error) throw error;

        if (data.session) {
          setSuccessMsg('¡Cuenta creada y sesión iniciada con éxito!');
          onSuccess?.();
        } else if (data.user && data.user.identities && data.user.identities.length === 0) {
          setErrorMsg('Este correo ya está registrado. Intenta iniciar sesión.');
        } else {
          setSuccessMsg('Cuenta creada. Revisa tu correo electrónico para confirmar el registro.');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: password.trim()
        });

        if (error) {
          if (error.message.includes('Invalid login credentials')) {
            throw new Error('Credenciales inválidas. Revisa tu correo y contraseña.');
          }
          if (error.message.includes('Email not confirmed')) {
            throw new Error('Tu correo aún no ha sido confirmado. Revisa tu bandeja de entrada.');
          }
          throw error;
        }

        onSuccess?.();
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Ocurrió un error inesperado al autenticar.');
    } finally {
      setLoading(false);
    }
  };

  const notice = !isSupabaseConfigured
    ? { error: true, text: 'Faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY. Usa .env.local en desarrollo y configúralas en Vercel para producción.' }
    : errorMsg || successMsg
    ? { error: Boolean(errorMsg), text: errorMsg || successMsg }
    : null;

  const handleAccessModeChange = (value: string) => {
    setIsSignUp(value === 'register');
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const busy = !isSupabaseConfigured || loading || appleLoading || googleLoading;

  return (
    <main
      className="relative flex min-h-[100svh] flex-col items-center px-5 text-label md:justify-center md:px-6 md:py-16"
      style={{
        paddingTop: 'max(env(safe-area-inset-top), 16px)',
        paddingBottom: 'max(env(safe-area-inset-bottom), 24px)'
      }}
    >
      <Button
        size="lg"
        icon={theme === 'dark' ? <Sun /> : <Moon />}
        onClick={toggleTheme}
        aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
        className="!absolute right-4 top-4 md:right-6 md:top-6"
      />

      <div className="flex w-full max-w-sm flex-1 flex-col md:flex-none md:rounded-[32px] md:bg-card md:p-8 md:[corner-shape:squircle]">
        <div className="flex flex-1 flex-col items-center justify-center pb-8 pt-16 text-center md:flex-none md:pt-0">
          <span className="mb-5 grid size-[72px] place-items-center rounded-[18px] bg-label text-bg [corner-shape:squircle]">
            <Check className="size-9" strokeWidth={2.75} aria-hidden />
          </span>
          <h1 className="text-title-1">Habits</h1>
          <p className="mt-1 text-subhead text-label-2">Construye hábitos, un día a la vez.</p>
        </div>

        <div className="flex flex-col gap-3">
          <SegmentedControl
            aria-label="Modo de acceso"
            value={isSignUp ? 'register' : 'login'}
            items={[
              { value: 'login', label: 'Iniciar sesión' },
              { value: 'register', label: 'Registrarse' }
            ]}
            onValueChange={handleAccessModeChange}
            className="mb-1 self-center"
          />

          <Button size="lg" icon={<Apple className="fill-current" />} disabled={busy} loading={appleLoading} onClick={handleAppleSignIn} className="w-full">
            Continuar con Apple
          </Button>
          <Button size="lg" icon={<GoogleMark />} disabled={busy} loading={googleLoading} onClick={handleGoogleSignIn} className="w-full">
            Continuar con Google
          </Button>

          <div className="flex items-center gap-3 py-1" aria-hidden>
            <span className="h-px flex-1 scale-y-50 bg-separator" />
            <span className="text-footnote text-label-2">o con correo</span>
            <span className="h-px flex-1 scale-y-50 bg-separator" />
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <Input
              type="email"
              autoComplete="email"
              required
              value={email}
              onValueChange={setEmail}
              placeholder="Correo electrónico"
              aria-label="Correo electrónico"
              icon={<Mail />}
              size="lg"
              style={{ maxWidth: 'none' }}
            />
            <Input
              type="password"
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              required
              value={password}
              onValueChange={setPassword}
              placeholder="Contraseña"
              aria-label="Contraseña"
              icon={<Lock />}
              size="lg"
              style={{ maxWidth: 'none' }}
            />

            {notice && (
              <p
                role={notice.error ? 'alert' : 'status'}
                className={`flex items-start gap-2 px-1 text-footnote ${notice.error ? 'text-red' : 'text-green'}`}
              >
                {notice.error ? <AlertCircle className="mt-px size-4 shrink-0" aria-hidden /> : <CheckCircle2 className="mt-px size-4 shrink-0" aria-hidden />}
                <span>{notice.text}</span>
              </p>
            )}

            <Button type="submit" variant="filled" size="lg" disabled={!isSupabaseConfigured || loading} loading={loading} className="mt-1 w-full">
              {isSignUp ? 'Crear cuenta' : 'Iniciar sesión'}
            </Button>
          </form>
        </div>
      </div>
    </main>
  );
};
