// ─────────────────────────────────────────────────────────────
// useToolState — generic per-hunter JSON state for small tools.
//
// Signed in: one row in public.user_tool_state (user_id, tool_key, state).
// Guests: this browser (localStorage key `fg-tool-state:<toolKey>`).
// On sign-in, if the account has no row yet, the browser copy is uploaded
// (unless the tool passes { importLocal: false }).
//
// Writes are optimistic and debounced, so ticking boxes quickly sends one
// request. Any tool can reuse this: pick a new tool_key and a state shape
// with a `version` number so old saves can be upgraded.
// ─────────────────────────────────────────────────────────────
import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';

const SAVE_DELAY_MS = 600;
const localKey = (toolKey: string) => `fg-tool-state:${toolKey}`;

function readLocal(toolKey: string): unknown {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(localKey(toolKey));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeLocal(toolKey: string, state: unknown) {
  try {
    localStorage.setItem(localKey(toolKey), JSON.stringify(state));
  } catch {
    /* storage unavailable */
  }
}

/**
 * @param toolKey  e.g. 'seasonal-objectives'
 * @param normalize turns whatever was saved (or null) into a valid state
 */
export function useToolState<T>(toolKey: string, normalize: (raw: unknown) => T, options?: { importLocal?: boolean }) {
  const importLocal = options?.importLocal ?? true;
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();
  const normalizeRef = useRef(normalize);
  normalizeRef.current = normalize;

  const [state, setStateRaw] = useState<T>(() => normalize(readLocal(toolKey)));
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pending = useRef<T | null>(null);
  const loadedFor = useRef<string | null>(null);
  /** The account copy has been loaded (always true for guests) */
  const [readyFor, setReadyFor] = useState<string | null>(null);

  const { data: remote, isLoading } = useQuery({
    queryKey: ['user-tool-state', toolKey, user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('user_tool_state')
        .select('state')
        .eq('user_id', user.id)
        .eq('tool_key', toolKey)
        .maybeSingle();
      if (error) throw error;
      return { exists: Boolean(data), state: (data?.state as unknown) ?? null };
    },
    enabled: Boolean(user),
    staleTime: Infinity,
  });

  const flush = useCallback(async () => {
    const next = pending.current;
    if (!user || next === null) return;
    pending.current = null;
    setSaving(true);
    const { error } = await supabase
      .from('user_tool_state')
      .upsert({ user_id: user.id, tool_key: toolKey, state: next, updated_at: new Date().toISOString() }, { onConflict: 'user_id,tool_key' });
    setSaving(false);
    setSaveError(error ? error.message : null);
    if (!error) qc.setQueryData(['user-tool-state', toolKey, user.id], { exists: true, state: next });
  }, [user, toolKey, qc]);

  // Load the account copy once per user (or upload the browser copy if the account has none)
  useEffect(() => {
    if (!user) {
      loadedFor.current = null;
      setStateRaw(normalizeRef.current(readLocal(toolKey)));
      return;
    }
    if (!remote || loadedFor.current === user.id) return;
    loadedFor.current = user.id;
    setReadyFor(user.id);
    if (remote.exists) {
      setStateRaw(normalizeRef.current(remote.state));
    } else if (!importLocal) {
      // The account starts fresh; the browser copy stays for when they log out
      setStateRaw(normalizeRef.current(null));
    } else {
      const local = readLocal(toolKey);
      if (local) {
        const s = normalizeRef.current(local);
        setStateRaw(s);
        pending.current = s;
        void flush();
      }
    }
  }, [user, remote, toolKey, flush, importLocal]);

  // Save whatever is pending when the page closes
  useEffect(() => {
    const onHide = () => {
      if (pending.current !== null) void flush();
    };
    window.addEventListener('pagehide', onHide);
    return () => {
      window.removeEventListener('pagehide', onHide);
      clearTimeout(timer.current);
      if (pending.current !== null) void flush();
    };
  }, [flush]);

  const setState = useCallback(
    (update: T | ((prev: T) => T)) => {
      setStateRaw((prev) => {
        const next = typeof update === 'function' ? (update as (p: T) => T)(prev) : update;
        if (user) {
          pending.current = next;
          clearTimeout(timer.current);
          timer.current = setTimeout(() => void flush(), SAVE_DELAY_MS);
        } else {
          writeLocal(toolKey, next);
        }
        return next;
      });
    },
    [user, toolKey, flush],
  );

  const ready = !user || readyFor === user.id;
  return { state, setState, isLoading: Boolean(user) && isLoading, ready, saving, saveError, signedIn: Boolean(user) };
}
