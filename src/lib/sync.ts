import { useEffect } from 'react';

import { emptyWirdProps, type WirdWidgetItem, type WirdWidgetProps } from '@/widgets/types';

import { toBlocks, type Block } from './blocks';
import { buildPortions, dayCounts, dayString, planToday } from './engine';
import { useToday } from './hooks';
import { makeI18n, resolveLang } from './i18n';
import { meta } from './quran';
import { useStore } from './store';

type WidgetHandle = {
  updateSnapshot: (props: WirdWidgetProps) => void;
  updateTimeline?: (entries: { date: Date; props: WirdWidgetProps }[]) => void;
};

// The widget module only exists in a real build of the app (not on the web,
// and not in Expo Go), so reach for it carefully.
let widget: WidgetHandle | null | undefined;
function getWidget(): WidgetHandle | null {
  if (widget !== undefined) return widget;
  try {
    widget = process.env.EXPO_OS === 'web' ? null : (require('@/widgets/WirdWidget').default as WidgetHandle | null);
  } catch {
    widget = null;
  }
  return widget;
}

const SCHEME = 'muraja3a://';

/**
 * What the widget shows on a given day. `evening` is the nudge that takes the
 * place of the next surah when the day is ending and nothing has been ticked.
 */
function widgetProps(day: string, evening = false): WirdWidgetProps {
  const s = useStore.getState();
  const i18n = makeI18n(resolveLang(s.language));
  const { t } = i18n;
  const portions = buildPortions(meta, s.memorized, s.mode, s.groupShort);
  const base = { ...emptyWirdProps, rtl: i18n.rtl, title: t.widgetTitle };
  if (portions.length === 0) {
    return { ...base, state: 'empty', headline: t.widgetEmpty, inline: t.widgetEmpty, rect: t.widgetEmpty };
  }

  const plan = planToday(meta, portions, s.reviews, day, s.cycleDays);
  const { planned, done, left, complete } = dayCounts(plan);
  const waiting = toBlocks(plan.items.filter((x) => !x.done));
  const finished = toBlocks(plan.items.filter((x) => x.done));
  const rows = (block: Block) => block.run ?? [block.row!];
  const item = (block: Block, isDone: boolean): WirdWidgetItem => {
    const first = rows(block)[0].portion;
    const last = rows(block)[rows(block).length - 1].portion;
    const bySurah = block.run !== null || first.kind === 'surah';
    return {
      name: bySurah ? i18n.surahName(first.surah) : i18n.portionTitle(first),
      naskh: bySurah && i18n.rtl,
      // Juz and the short-surah group have no page worth naming; everything else does.
      pages: bySurah ? (first.firstPage === last.lastPage ? `${first.firstPage}` : `${first.firstPage}–${last.lastPage}`) : '',
      done: isDone,
    };
  };
  const counts = { left, done, total: planned };
  const items = [...waiting.map((b) => item(b, false)), ...finished.map((b) => item(b, true))];

  const next = waiting[0];
  if (complete || !next) {
    return {
      ...base,
      ...counts,
      state: 'done',
      headline: t.widgetDone,
      sub: t.widgetDoneSub,
      items,
      inline: t.widgetDone,
      rect: t.widgetDone,
    };
  }

  const first = rows(next)[0].portion;
  const all = rows(next).map((r) => r.portion);
  const head = item(next, false);
  const page = next.run ? t.page(i18n.n(first.firstPage)) : '';
  // Arabic says only the amount; the word for "left" was what read badly.
  const count = i18n.rtl ? i18n.amount(left) : i18n.left(left);
  const url =
    `${SCHEME}reader?from=${Math.min(...all.map((p) => p.firstPage))}&to=${Math.max(...all.map((p) => p.lastPage))}` +
    `&ids=${all.map((p) => p.id).join(',')}&start=${first.firstPage}`;
  const shared = {
    ...base,
    ...counts,
    url,
    items,
    // Arabic marks the number as a page (ص), so it is not read as a verse.
    inline: `${head.name}${next.run ? ` ${i18n.rtl ? 'ص ' : ''}${i18n.n(first.firstPage)}` : ''} · ${count}`,
    rect: next.run ? `${head.name}${i18n.rtl ? '،' : ','} ${page.toLowerCase()}` : head.name,
  };
  if (evening && done === 0) {
    return { ...shared, state: 'waiting', headline: t.widgetWaiting, sub: i18n.amount(left), count: '' };
  }
  return { ...shared, state: 'next', headline: head.name, naskh: head.naskh, sub: page, count };
}

/** The hour after which an untouched day shows the nudge. */
const EVENING = 18;

/** Push today's state to the widget, and on iOS also what it should show after midnight. */
export function syncWidget() {
  const w = getWidget();
  if (!w) return;
  try {
    const now = new Date();
    if (process.env.EXPO_OS === 'ios' && w.updateTimeline) {
      // Today, then the next three days, each with its own evening entry, so
      // the widget keeps turning over without the app being opened.
      const entries: { date: Date; props: WirdWidgetProps }[] = [];
      for (let i = 0; i <= 3; i++) {
        const start = i === 0 ? now : new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
        const evening = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, EVENING);
        const day = dayString(start);
        if (start < evening) {
          entries.push({ date: start, props: widgetProps(day) });
          entries.push({ date: evening, props: widgetProps(day, true) });
        } else {
          entries.push({ date: start, props: widgetProps(day, true) });
        }
      }
      w.updateTimeline(entries);
    } else {
      w.updateSnapshot(widgetProps(dayString(now), now.getHours() >= EVENING));
    }
  } catch {
    // A widget that cannot be updated must never get in the way of the app.
  }
}

/** Set, move or remove the one daily reminder. Returns false if the phone refused permission. */
export async function applyReminder(askPermission: boolean): Promise<boolean> {
  if (process.env.EXPO_OS === 'web') return true;
  try {
    const N = await import('expo-notifications');
    const { reminder, language } = useStore.getState();
    await N.cancelAllScheduledNotificationsAsync();
    if (!reminder.on) return true;
    if (process.env.EXPO_OS === 'android') {
      await N.setNotificationChannelAsync('reminder', {
        name: 'Daily reminder',
        importance: N.AndroidImportance.DEFAULT,
      });
    }
    let permission = await N.getPermissionsAsync();
    if (!permission.granted && askPermission) permission = await N.requestPermissionsAsync();
    if (!permission.granted) return false;
    const { t } = makeI18n(resolveLang(language));
    await N.scheduleNotificationAsync({
      content: { title: t.reminderTitle, body: t.reminderBody },
      trigger: {
        type: N.SchedulableTriggerInputTypes.DAILY,
        hour: reminder.hour,
        minute: reminder.minute,
        channelId: 'reminder',
      },
    });
    return true;
  } catch {
    return false;
  }
}

/** Keeps the widget in step with the app whenever anything it shows changes. */
export function useKeepInSync(ready: boolean) {
  const today = useToday();
  const reviews = useStore((s) => s.reviews);
  const memorized = useStore((s) => s.memorized);
  const mode = useStore((s) => s.mode);
  const cycleDays = useStore((s) => s.cycleDays);
  const groupShort = useStore((s) => s.groupShort);
  const language = useStore((s) => s.language);
  useEffect(() => {
    if (ready) syncWidget();
  }, [ready, today, reviews, memorized, mode, cycleDays, groupShort, language]);
}
