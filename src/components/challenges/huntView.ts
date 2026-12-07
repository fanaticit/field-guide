// Whether Hunting Targets shows monster icons on wide screens too (narrow screens always do).
// Kept per device in localStorage; every panel using it updates together.
import { useCallback, useSyncExternalStore } from 'react';

const KEY = 'fg-hunt-targets-icons';
const EVENT = 'fg-hunt-view-change';

function read(): boolean {
  try {
    return window.localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}

/** [iconsOnWideScreens, setIconsOnWideScreens] */
export function useHuntIconsPreference(): [boolean, (on: boolean) => void] {
  const on = useSyncExternalStore(subscribe, read, () => false);
  const set = useCallback((next: boolean) => {
    try {
      window.localStorage.setItem(KEY, next ? '1' : '0');
    } catch {
      /* storage unavailable: the switch just won't be remembered */
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return [on, set];
}
