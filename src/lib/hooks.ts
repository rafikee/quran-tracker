import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

import { buildPortions, dayString, planToday, totalPages } from './engine';
import { meta } from './quran';
import { useStore } from './store';

/** Today's date as YYYY-MM-DD, kept current when the app comes back to the front. */
export function useToday(): string {
  const [today, setToday] = useState(() => dayString(new Date()));
  useEffect(() => {
    const refresh = () => setToday(dayString(new Date()));
    const sub = AppState.addEventListener('change', (state) => state === 'active' && refresh());
    const timer = setInterval(refresh, 60_000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, []);
  return today;
}

/** Everything the screens need: the portions, today's plan and the totals. */
export function useReview() {
  const memorized = useStore((s) => s.memorized);
  const reviews = useStore((s) => s.reviews);
  const mode = useStore((s) => s.mode);
  const cycleDays = useStore((s) => s.cycleDays);
  const groupShort = useStore((s) => s.groupShort);
  const today = useToday();
  const portions = useMemo(() => buildPortions(meta, memorized, mode, groupShort), [memorized, mode, groupShort]);
  const plan = useMemo(
    () => planToday(meta, portions, reviews, today, cycleDays),
    [portions, reviews, today, cycleDays]
  );
  const pages = useMemo(() => totalPages(portions), [portions]);
  return { portions, plan, pages, today, cycleDays, reviews, mode };
}

/** Tick or untick a portion, with a light tap of feedback on phones. */
export function useToggleReviewed() {
  const markReviewed = useStore((s) => s.markReviewed);
  const unmark = useStore((s) => s.unmark);
  return (segs: number[], done: boolean) => {
    if (done) unmark(segs);
    else markReviewed(segs, dayString(new Date()));
    if (process.env.EXPO_OS !== 'web') {
      import('expo-haptics')
        .then((h) => h.impactAsync(h.ImpactFeedbackStyle.Light))
        .catch(() => {});
    }
  };
}
