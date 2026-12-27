import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { segKey, type Mode } from './engine';
import { meta } from './quran';

export type Language = 'system' | 'en' | 'ar';
export type Appearance = 'system' | 'light' | 'dark';

type Undo = { keys: string[]; previous: (string | undefined)[] };

type State = {
  /** True once the store has been read from the device. */
  hydrated: boolean;
  onboarded: boolean;
  /** Segment key -> memorized. */
  memorized: Record<string, boolean | undefined>;
  /** Segment key -> the day it was last reviewed (YYYY-MM-DD). */
  reviews: Record<string, string | undefined>;
  /** Segment key -> the day before the latest one, so a tick can be taken back. */
  before: Record<string, string | undefined>;
  mode: Mode;
  /** Review everything once every this many days. */
  cycleDays: number;
  /** Review the short surahs (Ad-Duha to An-Nas) as one portion. */
  groupShort: boolean;
  language: Language;
  appearance: Appearance;
  reminder: { on: boolean; hour: number; minute: number };
  /** Reader: start with the text hidden, for reciting from memory. */
  hideText: boolean;
  fontScale: number;
  /** Reader: the printed mushaf page line for line, or text that flows and can be resized. */
  readerLayout: 'mushaf' | 'flow';
  /**
   * Mushaf page fonts: download what is memorized, the whole mushaf, or
   * (after freeing space) only the pages that are opened.
   */
  pageFonts: 'auto' | 'all' | 'onOpen';
  /** Not saved. Lets the last marking be undone. */
  undo: Undo | null;

  setMemorized: (keys: string[], value: boolean) => void;
  markReviewed: (segs: number[], day: string | null) => void;
  /** Take back a tick: each segment returns to the day it had before. */
  unmark: (segs: number[]) => void;
  undoLast: () => void;
  clearUndo: () => void;
  set: (patch: Partial<Pick<State, 'mode' | 'cycleDays' | 'groupShort' | 'language' | 'appearance' | 'reminder' | 'hideText' | 'fontScale' | 'readerLayout' | 'pageFonts' | 'onboarded'>>) => void;
  reset: () => void;
};

const defaults = {
  onboarded: false,
  memorized: {},
  reviews: {},
  before: {},
  mode: 'page' as Mode,
  cycleDays: 7,
  groupShort: true,
  language: 'system' as Language,
  appearance: 'system' as Appearance,
  reminder: { on: false, hour: 20, minute: 0 },
  hideText: false,
  fontScale: 1,
  readerLayout: 'mushaf' as 'mushaf' | 'flow',
  pageFonts: 'auto' as 'auto' | 'all' | 'onOpen',
};

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...defaults,
      hydrated: false,
      undo: null,

      setMemorized: (keys, value) =>
        set((s) => {
          const memorized = { ...s.memorized };
          for (const k of keys) {
            if (value) memorized[k] = true;
            else delete memorized[k];
          }
          // Adding to what is memorized starts the page downloads again after space was freed.
          return value && s.pageFonts === 'onOpen' ? { memorized, pageFonts: 'auto' as const } : { memorized };
        }),

      markReviewed: (segs, day) =>
        set((s) => {
          const keys = segs.map((i) => segKey(meta.segments[i]));
          const reviews = { ...s.reviews };
          const before = { ...s.before };
          const previous = keys.map((k) => reviews[k]);
          for (const k of keys) {
            if (reviews[k] !== day) {
              if (reviews[k]) before[k] = reviews[k];
              else delete before[k];
            }
            if (day) reviews[k] = day;
            else delete reviews[k];
          }
          return { reviews, before, undo: { keys, previous } };
        }),

      unmark: (segs) =>
        set((s) => {
          const reviews = { ...s.reviews };
          for (const i of segs) {
            const k = segKey(meta.segments[i]);
            const earlier = s.before[k];
            if (earlier) reviews[k] = earlier;
            else delete reviews[k];
          }
          return { reviews, undo: null };
        }),

      undoLast: () => {
        const { undo, reviews } = get();
        if (!undo) return;
        const next = { ...reviews };
        undo.keys.forEach((k, i) => {
          const before = undo.previous[i];
          if (before) next[k] = before;
          else delete next[k];
        });
        set({ reviews: next, undo: null });
      },

      clearUndo: () => set({ undo: null }),
      set: (patch) => set(patch),
      reset: () => set({ ...defaults, undo: null }),
    }),
    {
      name: 'muraja3a-v3',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ hydrated, undo, ...rest }) =>
        Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== 'function')),
      onRehydrateStorage: () => () => {
        migrateLegacy().finally(() => useStore.setState({ hydrated: true }));
      },
    }
  )
);

/**
 * Versions 1 and 2 of the app kept a list of surahs or juz, each with a
 * "review" switch and the date of the last review. Carry that over once, so
 * nobody who updates loses their history.
 */
async function migrateLegacy() {
  try {
    if (useStore.getState().onboarded) return;
    const format = JSON.parse((await AsyncStorage.getItem('format')) ?? '0');
    if (format !== 0 && format !== 1) return;
    const raw = await AsyncStorage.getItem('chapters');
    if (!raw) return;
    const list = JSON.parse(raw) as { id: number; review: boolean; date: string }[];
    const memorized: Record<string, boolean> = {};
    const reviews: Record<string, string> = {};
    for (const item of list) {
      if (!item.review) continue;
      const date = new Date(item.date);
      const day = Number.isNaN(date.getTime())
        ? null
        : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      for (const g of meta.segments) {
        if ((format === 0 ? g.s : g.j) !== item.id) continue;
        memorized[segKey(g)] = true;
        if (day) reviews[segKey(g)] = day;
      }
    }
    if (Object.keys(memorized).length === 0) return;
    const days = JSON.parse((await AsyncStorage.getItem('days')) ?? 'null') as { orange?: number } | null;
    useStore.setState({
      memorized,
      reviews,
      mode: format === 0 ? 'surah' : 'juz',
      cycleDays: Math.min(60, Math.max(1, days?.orange ?? 7)),
      onboarded: true,
    });
  } catch {
    // Old data that cannot be read is left alone; the person just sets up again.
  }
}
