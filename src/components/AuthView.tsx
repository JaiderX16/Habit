import React, { useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { AlertCircle, Apple, ArrowLeft, Check, CheckCircle2, Lock, Mail, Moon, Sun } from 'lucide-react';
import { useTheme } from '../lib/use-theme';
import { T1, T3, INSET, HAIR, METRIC_LABEL, RING, SIGNAL_TEXT } from '../lib/ui';
import { Button, Glass, Input as GlassInput, SegmentedControl } from '../../glisse/src';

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
  const [showEmailForm, setShowEmailForm] = useState(false);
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

  const renderNotice = () => {
    if (!isSupabaseConfigured) {
      return (
        <div role="alert" className={`rounded-2xl ${INSET} border ${HAIR} px-4 py-3 text-xs flex items-start gap-2.5 ${SIGNAL_TEXT.warn}`}>
          <AlertCircle className="size-4 shrink-0" />
          <span>Autenticación no configurada. Añade las variables de entorno de Supabase.</span>
        </div>
      );
    }
    if (errorMsg || successMsg) {
      return (
        <div role="status" className={`rounded-2xl ${INSET} border ${HAIR} px-4 py-3 text-xs flex items-start gap-2.5 ${errorMsg ? SIGNAL_TEXT.danger : SIGNAL_TEXT.success}`}>
          {errorMsg ? <AlertCircle className="size-4 shrink-0" /> : <CheckCircle2 className="size-4 shrink-0" />}
          <span>{errorMsg || successMsg}</span>
        </div>
      );
    }
    return null;
  };

  const handleAccessModeChange = (value: string) => {
    setIsSignUp(value === 'register');
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  return (
    <main className={`auth-backdrop relative isolate min-h-[100svh] overflow-hidden antialiased ${T1}`}>
      <div aria-hidden className="pointer-events-none absolute inset-0 auth-mobile-halo" />

      <Glass className="!absolute top-4 right-4 md:top-6 md:right-6 z-20 rounded-full p-1.5">
        <Button
          icon={theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
          className="!h-11 !w-11 !p-0"
        />
      </Glass>

      <div className="relative z-10 hidden min-h-[100svh] items-center justify-center px-6 py-16 md:flex">
        <Glass
          role="dialog"
          aria-modal="true"
          aria-labelledby="desktop-auth-title"
          className="w-full max-w-md rounded-[32px] p-4 flex flex-col gap-3"
        >
          <div className="flex items-center gap-3 px-2 pt-1">
            <span className={`size-11 shrink-0 rounded-2xl ${INSET} grid place-items-center`}>
              <Check className="size-5" />
            </span>
            <div className="min-w-0">
              <h1 id="desktop-auth-title" className="text-sm font-semibold uppercase tracking-[0.14em]">Habits // OS</h1>
              <p className={`text-xs mt-0.5 ${T3}`}>Construye hábitos, un día a la vez.</p>
            </div>
          </div>

          <SegmentedControl
            aria-label="Modo de acceso"
            value={isSignUp ? 'register' : 'login'}
            items={[
              { value: 'login', label: 'Iniciar sesión' },
              { value: 'register', label: 'Registrarse' }
            ]}
            onValueChange={handleAccessModeChange}
            className="self-center"
          />

          {renderNotice()}

          <Button
            type="button"
            disabled={!isSupabaseConfigured || loading || googleLoading}
            loading={googleLoading}
            onClick={handleGoogleSignIn}
            icon={<GoogleMark />}
            className="w-full"
          >
            Continuar con Google
          </Button>

          <div className="flex items-center gap-3 px-3 py-1" aria-hidden>
            <span className="h-px flex-1 bg-black/10 dark:bg-white/15" />
            <span className={`text-[10px] font-bold uppercase tracking-[0.15em] ${T3}`}>o con correo</span>
            <span className="h-px flex-1 bg-black/10 dark:bg-white/15" />
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-2">
            <label htmlFor="desktop-auth-email" className={`px-3 ${METRIC_LABEL}`}>Correo electrónico</label>
            <GlassInput
              id="desktop-auth-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onValueChange={setEmail}
              placeholder="tu@correo.com"
              icon={<Mail />}
              size="lg"
              className="!max-w-none"
            />

            <label htmlFor="desktop-auth-password" className={`px-3 pt-1 ${METRIC_LABEL}`}>Contraseña</label>
            <GlassInput
              id="desktop-auth-password"
              type="password"
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              required
              value={password}
              onValueChange={setPassword}
              placeholder="••••••••"
              icon={<Lock />}
              size="lg"
              className="!max-w-none"
            />

            <Button
              type="submit"
              variant="filled"
              tint="var(--lg-fill)"
              disabled={!isSupabaseConfigured || loading}
              loading={loading}
              className="w-full mt-1"
            >
              {isSignUp ? 'Crear cuenta' : 'Iniciar sesión'}
            </Button>
          </form>
        </Glass>
      </div>

      <section
        aria-labelledby="mobile-auth-title"
        className="relative z-10 flex min-h-[100svh] flex-col px-6 md:hidden"
        style={{
          paddingTop: 'max(5rem, env(safe-area-inset-top))',
          paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))'
        }}
      >
        {showEmailForm ? (
          <div className="mx-auto flex w-full max-w-sm flex-1 flex-col pt-5">
            <button
              type="button"
              onClick={() => {
                setShowEmailForm(false);
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`mb-7 inline-flex min-h-11 w-fit items-center gap-2 rounded-full px-3 text-sm font-medium ${T3} hover:text-neutral-950 dark:hover:text-white ${RING}`}
            >
              <ArrowLeft className="size-4" />
              Volver
            </button>
            <div className="mb-6">
              <h1 id="mobile-auth-title" className="text-3xl font-semibold tracking-tight">
                {isSignUp ? 'Crear cuenta' : 'Iniciar sesión'}
              </h1>
              <p className={`mt-2 text-sm ${T3}`}>Accede a tus hábitos y registros.</p>
            </div>

            <SegmentedControl
              aria-label="Modo de acceso"
              value={isSignUp ? 'register' : 'login'}
              items={[
                { value: 'login', label: 'Iniciar sesión' },
                { value: 'register', label: 'Registrarse' }
              ]}
              onValueChange={handleAccessModeChange}
              className="mb-5 self-center"
            />

            {renderNotice()}

            <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-2">
              <label htmlFor="mobile-auth-email" className={`px-3 ${METRIC_LABEL}`}>Correo electrónico</label>
              <GlassInput
                id="mobile-auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onValueChange={setEmail}
                placeholder="tu@correo.com"
                icon={<Mail />}
                size="lg"
                className="!max-w-none"
              />

              <label htmlFor="mobile-auth-password" className={`px-3 pt-2 ${METRIC_LABEL}`}>Contraseña</label>
              <GlassInput
                id="mobile-auth-password"
                type="password"
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                required
                value={password}
                onValueChange={setPassword}
                placeholder="••••••••"
                icon={<Lock />}
                size="lg"
                className="!max-w-none"
              />

              <button
                type="submit"
                disabled={!isSupabaseConfigured || loading}
                className={`mt-4 inline-flex h-14 w-full items-center justify-center rounded-2xl bg-neutral-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-neutral-800 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-40 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-white ${RING}`}
              >
                {loading ? 'Un momento…' : isSignUp ? 'Crear cuenta' : 'Iniciar sesión'}
              </button>
            </form>
          </div>
        ) : (
          <>
            <div className="flex flex-1 flex-col items-center justify-center pb-10 text-center">
              <div className="relative mb-7">
                <div aria-hidden className="absolute -inset-12 rounded-full bg-white/10 blur-3xl" />
                <span className="relative grid size-16 place-items-center rounded-[22px] bg-white text-neutral-950 shadow-[0_8px_32px_rgba(255,255,255,0.12)] dark:bg-neutral-100">
                  <Check className="size-7" strokeWidth={2.5} />
                </span>
              </div>
              <h1 id="mobile-auth-title" className="text-3xl font-semibold tracking-tight">Habits // OS</h1>
              <p className={`mt-2 max-w-xs text-sm ${T3}`}>Construye hábitos, un día a la vez.</p>
            </div>

            <div className="mx-auto flex w-full max-w-sm flex-col gap-3">
              <button
                type="button"
                disabled={!isSupabaseConfigured || loading || appleLoading || googleLoading}
                onClick={handleAppleSignIn}
                className={`inline-flex h-14 w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-neutral-200 bg-white px-3 text-[13px] font-semibold text-neutral-950 shadow-sm shadow-black/5 transition-colors hover:bg-neutral-200 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-40 ${RING}`}
              >
                <Apple className="size-5 fill-current" />
                {appleLoading ? 'Conectando…' : 'Continuar con Apple'}
              </button>
              <button
                type="button"
                disabled={!isSupabaseConfigured || loading || appleLoading || googleLoading}
                onClick={handleGoogleSignIn}
                className={`inline-flex h-14 w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-neutral-200 bg-white px-3 text-[13px] font-semibold text-neutral-950 shadow-sm shadow-black/5 transition-colors hover:bg-neutral-200 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-40 ${RING}`}
              >
                <GoogleMark />
                {googleLoading ? 'Conectando…' : 'Continuar con Google'}
              </button>
              <button
                type="button"
                onClick={() => setShowEmailForm(true)}
                className={`inline-flex h-14 w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-neutral-300 bg-transparent px-3 text-[13px] font-medium text-neutral-800 transition-colors hover:bg-neutral-200/60 active:scale-[0.99] dark:border-white/20 dark:text-neutral-100 dark:hover:bg-white/10 ${RING}`}
              >
                <Mail className="size-5" />
                Continuar con correo
              </button>
              {renderNotice()}
            </div>
          </>
        )}
      </section>
    </main>
  );
};
