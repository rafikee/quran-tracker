import { Pressable, StyleSheet, View } from 'react-native';

import type { Row } from '@/lib/blocks';
import { statusOf, type Status } from '@/lib/engine';
import { useToggleReviewed } from '@/lib/hooks';
import { useI18n } from '@/lib/i18n';
import { openPortions } from '@/lib/nav';
import { useStore } from '@/lib/store';
import { radius, space, statusColor, useTheme } from '@/lib/theme';

import { CheckCircle, Txt } from './ui';

const RANK: Record<Status, number> = { fresh: 0, new: 1, due: 2, late: 3 };

/**
 * A stretch of pages from one surah. The header opens the reader and its
 * circle ticks the whole stretch; each numbered square ticks one page.
 */
export function PageRun({ rows, today }: { rows: Row[]; today: string }) {
  const theme = useTheme();
  const i18n = useI18n();
  const { t } = i18n;
  const cycleDays = useStore((s) => s.cycleDays);
  const toggle = useToggleReviewed();

  const isDone = (r: Row) => r.last !== null && r.last >= today;
  const waiting = rows.filter((r) => !isDone(r));
  const allDone = waiting.length === 0;
  const first = rows[0].portion;
  const last = rows[rows.length - 1].portion;
  const surah = i18n.surahName(first.surah);
  const range =
    rows.length === 1 ? t.page(i18n.n(first.firstPage)) : t.pages(i18n.n(first.firstPage), i18n.n(last.lastPage));

  // The header speaks for the page that has waited longest.
  let worst: Row = rows[0];
  for (const r of rows) {
    if (RANK[statusOf(r.last, today, cycleDays)] > RANK[statusOf(worst.last, today, cycleDays)]) worst = r;
    else if (statusOf(r.last, today, cycleDays) === statusOf(worst.last, today, cycleDays) && (r.last ?? '') < (worst.last ?? ''))
      worst = r;
  }
  const worstStatus = statusOf(worst.last, today, cycleDays);
  const state = worstStatus === 'fresh' || worstStatus === 'new' ? '' : `${i18n.sep}${t[worstStatus]}`;
  const detail = allDone ? `${range}${i18n.sep}${t.today}` : `${range}${i18n.sep}${i18n.ago(worst.last, today)}${state}`;

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${surah}, ${detail}`}
          accessibilityHint={t.open}
          onPress={() => openPortions(rows.map((r) => r.portion), (waiting[0] ?? rows[0]).portion.firstPage)}
          style={({ pressed }) => [styles.main, pressed && { opacity: 0.6 }]}>
          <View style={[styles.bar, { backgroundColor: statusColor(theme, allDone ? 'fresh' : worstStatus) }]} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="bodyBold" numberOfLines={1}>
              {surah}
            </Txt>
            <Txt variant="small" color="textSoft" numberOfLines={1}>
              {detail}
            </Txt>
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: allDone }}
          accessibilityLabel={`${t.markReviewed}: ${surah}, ${range}`}
          hitSlop={10}
          onPress={() => toggle((allDone ? rows : waiting).flatMap((r) => r.portion.segs), allDone)}
          style={({ pressed }) => [styles.check, pressed && { opacity: 0.5 }]}>
          <CheckCircle on={allDone} />
        </Pressable>
      </View>
      {rows.length > 1 && (
        <View style={styles.pages}>
          {rows.map((r) => {
            const done = isDone(r);
            const status = statusOf(r.last, today, cycleDays);
            const color = statusColor(theme, status);
            return (
              <Pressable
                key={r.portion.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: done }}
                accessibilityLabel={`${t.page(i18n.n(r.portion.firstPage))}, ${i18n.ago(r.last, today)}`}
                onPress={() => toggle(r.portion.segs, done)}
                onLongPress={() => openPortions(rows.map((x) => x.portion), r.portion.firstPage)}
                style={({ pressed }) => [
                  styles.pageChip,
                  {
                    backgroundColor: done ? theme.accent : theme.cardAlt,
                    borderBottomColor: done ? theme.accent : color,
                    opacity: pressed ? 0.6 : 1,
                  },
                ]}>
                <Txt variant="small" center style={{ color: done ? theme.onAccent : theme.text, fontWeight: '600' }}>
                  {i18n.n(r.portion.firstPage)}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingBottom: space.m },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 64 },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.m },
  bar: { width: 4, alignSelf: 'stretch', borderRadius: 2 },
  check: { paddingStart: space.m, paddingVertical: space.m },
  pages: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, paddingStart: space.l },
  pageChip: {
    minWidth: 46,
    height: 44,
    paddingHorizontal: space.s,
    borderRadius: radius.s,
    borderBottomWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
