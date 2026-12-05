import { useCallback, useEffect, useState } from 'react';

const read = <T,>(key: string | null, fallback: T): T => {
  if (!key) return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

// Estado guardado en localStorage bajo `key`; al cambiar la clave (otro usuario) se vuelve a leer.
export function useStored<T>(key: string | null, fallback: T) {
  const [state, setState] = useState(() => ({ key, value: read(key, fallback) }));
  let current = state;
  if (state.key !== key) {
    current = { key, value: read(key, fallback) };
    setState(current);
  }

  useEffect(() => {
    if (key) localStorage.setItem(key, JSON.stringify(current.value));
  }, [key, current.value]);

  const set = useCallback(
    (next: T | ((prev: T) => T)) =>
      setState((s) => ({ key: s.key, value: typeof next === 'function' ? (next as (prev: T) => T)(s.value) : next })),
    []
  );
  return [current.value, set] as const;
}
