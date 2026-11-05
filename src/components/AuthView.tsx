import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Layers, Mail, Lock, Loader2, AlertCircle, CheckCircle2, Sun, Moon } from 'lucide-react';
import { useTheme } from '../lib/use-theme';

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
    <div className="min-h-screen bg-[#f1f3f9] dark:bg-[#070709] text-neutral-900 dark:text-white flex items-center justify-center p-4 relative overflow-hidden font-sans antialiased transition-colors duration-200">
      {/* Fondo con iluminación ambiental */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-[650px] h-[350px] bg-indigo-500/15 dark:bg-indigo-500/10 blur-[140px] rounded-full" />
        <div className="absolute bottom-10 right-10 w-[450px] h-[350px] bg-orange-400/10 dark:bg-orange-500/5 blur-[140px] rounded-full" />
      </div>

      {/* Botón flotante para Theme Toggle */}
      <div className="absolute top-6 right-6 z-20">
        <button
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          className="p-2.5 rounded-full glass hover:bg-black/5 dark:hover:bg-white/10 transition-all flex items-center justify-center text-neutral-700 dark:text-neutral-200 shadow-sm"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-indigo-600" />
          )}
        </button>
      </div>

      <div className="relative z-10 w-full max-w-md p-[24px] sm:p-[28px] rounded-[36px] glass-strong shadow-2xl space-y-6">
        {/* Header con marca */}
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="w-12 h-12 rounded-[16px] bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 text-white flex items-center justify-center shadow-[0_0_25px_rgba(99,102,241,0.35)]">
            <Layers className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center justify-center gap-2">
              <span className="text-[11px] uppercase tracking-[0.24em] text-indigo-600 dark:text-indigo-400 font-bold">
                HABITS // OS
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20">
                Memoria Spot UI
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-white mt-1">
              {isSignUp ? 'Crear Cuenta' : 'Iniciar Sesión'}
            </h1>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">
              {isSignUp
                ? 'Empieza tu arquitectura de hábitos sincronizada en la nube'
                : 'Accede a tus hábitos y registros personales'}
            </p>
          </div>
        </div>

        {/* Selector de modo (Pills) */}
        <div className="p-1 rounded-full bg-black/5 dark:bg-white/[0.04] border border-black/5 dark:border-white/10 flex">
          <button
            type="button"
            onClick={() => {
              setIsSignUp(false);
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-full transition-all ${
              !isSignUp
                ? 'bg-white dark:bg-white text-black shadow-sm'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            Iniciar Sesión
          </button>
          <button
            type="button"
            onClick={() => {
              setIsSignUp(true);
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-full transition-all ${
              isSignUp
                ? 'bg-white dark:bg-white text-black shadow-sm'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            Registrarse
          </button>
        </div>

        {/* Alertas */}
        {errorMsg && (
          <div className="p-3.5 rounded-[16px] bg-red-500/10 border border-red-500/25 text-red-700 dark:text-red-300 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 rounded-[16px] bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Botón de Google OAuth */}
        <button
          type="button"
          disabled={loading || googleLoading}
          onClick={handleGoogleSignIn}
          className="w-full py-2.5 px-4 rounded-full glass hover:bg-black/5 dark:hover:bg-white/10 text-neutral-800 dark:text-white border border-black/10 dark:border-white/15 font-semibold text-xs transition-all flex items-center justify-center gap-3 disabled:opacity-50 active:scale-[0.98]"
        >
          {googleLoading ? (
            <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
          ) : (
            <>
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#EA4335"
                  d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.4 9 5 12 5z"
                />
                <path
                  fill="#4285F4"
                  d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5.1 3.7-8.9z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 12 0 14.5s.7 4.8 1.9 7.2l3.7-2.9c-.2-.7-.4-1.5-.4-2.3z"
                />
                <path
                  fill="#34A853"
                  d="M12 23.5c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2-6.4-4.8L1.9 16.9C3.7 20.6 7.5 23.5 12 23.5z"
                />
              </svg>
              <span>Continuar con Google</span>
            </>
          )}
        </button>

        {/* Separador */}
        <div className="relative flex items-center justify-center my-2">
          <div className="border-t border-black/10 dark:border-white/10 w-full" />
          <span className="bg-[#f8f9fc] dark:bg-[#14141a] px-3 text-[10px] text-neutral-500 uppercase tracking-widest relative">
            o con correo
          </span>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-600 dark:text-neutral-400 block ml-1">
              Correo Electrónico
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-[16px] bg-black/5 dark:bg-white/[0.04] border border-black/10 dark:border-white/10 text-neutral-900 dark:text-white placeholder-neutral-400 text-sm focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-600 dark:text-neutral-400 block ml-1">
              Contraseña
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-[16px] bg-black/5 dark:bg-white/[0.04] border border-black/10 dark:border-white/10 text-neutral-900 dark:text-white placeholder-neutral-400 text-sm focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-semibold text-xs tracking-wide uppercase hover:brightness-110 transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-[0_0_20px_rgba(99,102,241,0.35)] mt-2 active:scale-[0.98]"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin text-white" />
            ) : isSignUp ? (
              'Crear Cuenta Gratuita'
            ) : (
              'Iniciar Sesión'
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
