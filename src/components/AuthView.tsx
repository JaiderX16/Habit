import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Mail, Lock, Loader2, AlertCircle, CheckCircle2, Sun, Moon } from 'lucide-react';
import { useTheme } from '../lib/use-theme';
import { T1, T3, INSET, HAIR, RING, METRIC_LABEL, PRIMARY_BTN, SECONDARY_BTN, INPUT, SIGNAL_TEXT } from '../lib/ui';

interface AuthViewProps {
  onSuccess?: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({ onSuccess }) => {
  const { theme, toggleTheme } = useTheme();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

  return (
    <div className={`min-h-screen flex items-center justify-center p-4 relative antialiased ${T1}`}>
      <div aria-hidden className="pointer-events-none fixed -top-40 -left-40 size-[500px] rounded-full bg-white/30 dark:bg-white/5 blur-3xl" />
      <div aria-hidden className="pointer-events-none fixed -bottom-40 -right-40 size-[500px] rounded-full bg-white/30 dark:bg-white/5 blur-3xl" />

      {/* pad 6 + 44px button r22 = 28 (.dock) */}
      <div className="absolute top-4 right-4 md:top-6 md:right-6 z-20 glass dock">
        <button
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
          className="pill-btn"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      {/* Form card: pad 12 + 48px field r24 = 36 */}
      <div className="relative z-10 w-full max-w-sm glass glass-strong rounded-[36px] p-3 flex flex-col gap-2">
        <div className="flex items-center gap-3 px-2 pt-2 pb-1">
          <span className={`size-11 shrink-0 rounded-full ${INSET} grid place-items-center`}>
            <span className="size-2.5 rounded-full bg-gradient-to-br from-sky-500 to-fuchsia-500" />
          </span>
          <div className="min-w-0">
            <h1 className="text-sm font-semibold uppercase tracking-wider">Habits // OS</h1>
            <p className={`text-[11px] ${T3}`}>
              {isSignUp ? 'Crea tu cuenta y sincroniza en la nube' : 'Accede a tus hábitos y registros'}
            </p>
          </div>
        </div>

        {/* pad 6 + 32px pill r16 = 22 */}
        <div role="radiogroup" aria-label="Modo de acceso" className={`grid grid-cols-2 gap-1 rounded-[22px] ${INSET} p-1.5`}>
          {[
            { up: false, label: 'Iniciar sesión' },
            { up: true, label: 'Registrarse' }
          ].map((m) => (
            <button
              key={m.label}
              type="button"
              role="radio"
              aria-checked={isSignUp === m.up}
              aria-pressed={isSignUp === m.up}
              onClick={() => {
                setIsSignUp(m.up);
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`pill w-full ${RING}`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {(errorMsg || successMsg) && (
          <div role="status" className={`rounded-[24px] ${INSET} border ${HAIR} px-4 py-3 text-xs flex items-start gap-2.5 ${errorMsg ? SIGNAL_TEXT.danger : SIGNAL_TEXT.success}`}>
            {errorMsg ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{errorMsg || successMsg}</span>
          </div>
        )}

        <button type="button" disabled={loading || googleLoading} onClick={handleGoogleSignIn} className={`${SECONDARY_BTN} w-full !normal-case !tracking-normal !text-sm !font-medium ${T1}`}>
          {googleLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden>
                <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.4 9 5 12 5z" />
                <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5.1 3.7-8.9z" />
                <path fill="#FBBC05" d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 12 0 14.5s.7 4.8 1.9 7.2l3.7-2.9c-.2-.7-.4-1.5-.4-2.3z" />
                <path fill="#34A853" d="M12 23.5c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2-6.4-4.8L1.9 16.9C3.7 20.6 7.5 23.5 12 23.5z" />
              </svg>
              <span>Continuar con Google</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-3 px-3 py-1" aria-hidden>
          <span className="h-px flex-1 bg-black/[0.08] dark:bg-white/[0.14]" />
          <span className={`text-[10px] font-bold uppercase tracking-[0.15em] ${T3}`}>o con correo</span>
          <span className="h-px flex-1 bg-black/[0.08] dark:bg-white/[0.14]" />
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          <label htmlFor="auth-email" className={`px-3 ${METRIC_LABEL}`}>Correo electrónico</label>
          <div className="relative">
            <Mail className={`w-4 h-4 absolute left-5 top-1/2 -translate-y-1/2 pointer-events-none ${T3}`} />
            <input id="auth-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" className={`${INPUT} !pl-11`} />
          </div>

          <label htmlFor="auth-password" className={`px-3 pt-1 ${METRIC_LABEL}`}>Contraseña</label>
          <div className="relative">
            <Lock className={`w-4 h-4 absolute left-5 top-1/2 -translate-y-1/2 pointer-events-none ${T3}`} />
            <input
              id="auth-password"
              type="password"
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className={`${INPUT} !pl-11`}
            />
          </div>

          <button type="submit" disabled={loading} className={`${PRIMARY_BTN} w-full mt-2`}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : isSignUp ? 'Crear cuenta' : 'Iniciar sesión'}
          </button>
        </form>
      </div>
    </div>
  );
};
