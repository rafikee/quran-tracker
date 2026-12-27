import { useEffect } from 'react';

import type { WirdWidgetProps } from '@/widgets/types';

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

// The widget keeps its earlier Arabic wording until its redesign is agreed.
const widgetLeft = (i18n: ReturnType<typeof makeI18n>, pages: number) =>
  i18n.rtl ? `بقيت ${i18n.amount(pages)}` : i18n.left(pages);

function widgetProps(day: string): WirdWidgetProps {
  const s = useStore.getState();
  const i18n = makeI18n(resolveLang(s.language));
  const portions = buildPortions(meta, s.memorized, s.mode, s.groupShort);
  const plan = planToday(meta, portions, s.reviews, day, s.cycleDays);
  const next = plan.items.find((x) => !x.done);
  const { planned, done, left, complete } = dayCounts(plan);
  return {
    title: i18n.t.todayTitle,
    // Whole pages, the same numbers the Today screen shows.
    done: portions.length === 0 ? 0 : done,
    total: portions.length === 0 ? 0 : planned,
    status: portions.length === 0 ? i18n.t.emptyTitle : complete ? i18n.t.complete : widgetLeft(i18n, left),
    next: next && !complete ? i18n.portionTitle(next.portion) : '',
    rtl: i18n.rtl,
  };
}

/** Push today's state to the widget, and on iOS also what it should show after midnight. */
export function syncWidget() {
  const w = getWidget();
  if (!w) return;
  try {
    const now = new Date();
    if (process.env.EXPO_OS === 'ios' && w.updateTimeline) {
      const entries = [{ date: now, props: widgetProps(dayString(now)) }];
      for (let i = 1; i <= 3; i++) {
        const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
        entries.push({ date: midnight, props: widgetProps(dayString(midnight)) });
      }
      w.updateTimeline(entries);
    } else {
      w.updateSnapshot(widgetProps(dayString(now)));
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
