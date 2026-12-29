// Which languages' dictionaries have been downloaded (see translate.ts), so
// components using t() re-render when one arrives.
import { create } from 'zustand';
import type { Locale } from './locales';

export const useMessagesStore = create<{ loaded: Partial<Record<Locale, boolean>> }>(() => ({ loaded: {} }));
