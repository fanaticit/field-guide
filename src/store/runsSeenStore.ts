// ─────────────────────────────────────────────────────────────
// runsSeenStore — which rivals a hunter has already been told about on the
// speed run boards. Kept in this browser only.
// A rival is stored with the date of the hunter's own best run at the time, so
// a hunter who takes their place back is told if the same rival beats them again.
// ─────────────────────────────────────────────────────────────
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { RunMode } from '../lib/runs';

interface RunsSeenState {
  /** Speed run notifications for visitors who aren't signed in (hooks/useRunNotifications) */
  notify: boolean;
  /** Rival key (starts with the mode) → date of the hunter's run it beat */
  seen: Record<string, string>;
  /** Replaces what has been seen on one mode */
  setSeen: (mode: RunMode, rivals: Record<string, string>) => void;
}

export const useRunsSeenStore = create<RunsSeenState>()(
  persist(
    (set) => ({
      notify: true,
      seen: {},
      setSeen: (mode, rivals) =>
        set((s) => ({
          seen: { ...Object.fromEntries(Object.entries(s.seen).filter(([key]) => !key.startsWith(`${mode}|`))), ...rivals },
        })),
    }),
    { name: 'field-guide-runs-seen', storage: createJSONStorage(() => localStorage) }
  )
);
