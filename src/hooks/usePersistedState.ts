// ─────────────────────────────────────────────────────────────
// usePersistedState — useState that remembers its value on this device (localStorage),
// e.g. the filter a hunter last used on a page. Falls back to plain state when storage
// is unavailable (private mode, the page being pre-rendered, or a full quota).
// ─────────────────────────────────────────────────────────────
import { useCallback, useState } from 'react';

function read<T>(key: string, initial: T): T {
  try {
    if (typeof window === 'undefined') return initial;
    const raw = window.localStorage.getItem(key);
    if (raw === null) return initial;
    const parsed = JSON.parse(raw) as unknown;
    // Only take a saved value of the same kind as the default
    return typeof parsed === typeof initial ? (parsed as T) : initial;
  } catch {
    return initial;
  }
}

export function usePersistedState<T extends string | number | boolean>(
  key: string,
  initial: T,
): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(() => read(key, initial));
  const set = useCallback(
    (next: T) => {
      setValue(next);
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Storage unavailable: keep it for this visit only
      }
    },
    [key],
  );
  return [value, set];
}
