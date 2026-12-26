import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, View } from 'react-native';

import { ActionSheet, UndoToast } from '@/components/Overlays';
import { PageRun } from '@/components/PageRun';
import { PortionRow } from '@/components/PortionRow';
import { Screen, TAB_BAR_SPACE } from '@/components/Screen';
import { Button, Txt } from '@/components/ui';
import { toBlocks, type Block, type Row } from '@/lib/blocks';
import { dayString, lastReviewed, statusOf, type Status } from '@/lib/engine';
import { useReview, useToggleReviewed } from '@/lib/hooks';
import { useI18n } from '@/lib/i18n';
import { openPortion } from '@/lib/nav';
import { meta } from '@/lib/quran';
import { useStore } from '@/lib/store';
import { space, statusColor, useTheme } from '@/lib/theme';

/** Everything the person holds, in mushaf order, coloured by how fresh it is. */
export default function MyQuran() {
  const theme = useTheme();
  const i18n = useI18n();
  const { t } = i18n;
  const { portions, reviews, today, pages, cycleDays, mode } = useReview();
  const toggle = useToggleReviewed();
  const markReviewed = useStore((s) => s.markReviewed);
  const [picked, setPicked] = useState<Row | null>(null);

  const { sections, counts } = useMemo(() => {
    const counts: Record<Status, number> = { fresh: 0, due: 0, late: 0, new: 0 };
    const byJuz = new Map<number, Row[]>();
    for (const portion of portions) {
      const last = lastReviewed(meta, portion, reviews);
      counts[statusOf(last, today, cycleDays)] += portion.size;
      if (!byJuz.has(portion.juz)) byJuz.set(portion.juz, []);
      byJuz.get(portion.juz)!.push({ portion, last });
    }
    const sections: { juz: number; data: Block[] }[] =
      mode === 'juz'
        ? [{ juz: 0, data: toBlocks([...byJuz.values()].flat()) }]
        : [...byJuz.entries()].map(([juz, data]) => ({ juz, data: toBlocks(data) }));
    return { sections, counts };
  }, [portions, reviews, today, cycleDays, mode]);

  const yesterday = () => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return dayString(d);
  };

  const header = (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <Txt variant="title" accessibilityRole="header" style={{ flex: 1 }}>
          {t.tabQuran}
        </Txt>
        {portions.length > 0 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t.edit}: ${t.memorized}`}
            hitSlop={10}
            onPress={() => router.push('/setup')}
            style={({ pressed }) => [styles.edit, { backgroundColor: theme.accentSoft }, pressed && { opacity: 0.6 }]}>
            <Txt variant="small" color="accent" style={{ fontWeight: '600' }}>
              {t.edit}
            </Txt>
          </Pressable>
        )}
      </View>
      {portions.length > 0 && (
        <>
          <Txt variant="small" color="textSoft">
            {i18n.amount(pages)}
            {i18n.sep}
            {t.everyDays(i18n.days(cycleDays))}
          </Txt>
          {/* How fresh the whole of it is, by share of pages. */}
          <View style={[styles.meter, { backgroundColor: theme.cardAlt }]} accessible={false}>
            {(['fresh', 'due', 'late', 'new'] as const).map((s) =>
              counts[s] > 0 ? <View key={s} style={{ flex: counts[s], backgroundColor: statusColor(theme, s) }} /> : null
            )}
          </View>
          <View style={styles.legend}>
            {(['fresh', 'due', 'late', 'new'] as const).map((s) =>
              counts[s] > 0 ? (
                <View key={s} style={styles.legendItem}>
                  <View style={[styles.dot, { backgroundColor: statusColor(theme, s) }]} />
                  <Txt variant="small" color="textSoft">
                    {t[s]} {i18n.n(Math.round(counts[s]))}
                  </Txt>
                </View>
              ) : null
            )}
          </View>
        </>
      )}
    </View>
  );

  return (
    <Screen>
      <SectionList
        sections={sections}
        keyExtractor={(block) => block.key}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Txt color="textSoft" center>
              {t.emptyBody}
            </Txt>
            <Button label={t.choose} onPress={() => router.push('/setup')} />
          </View>
        }
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: TAB_BAR_SPACE + 72 }}
        renderSectionHeader={({ section }) =>
          section.juz > 0 ? (
            <Txt variant="label" color="textSoft" style={styles.section}>
              {t.juz(i18n.n(section.juz))}
            </Txt>
          ) : (
            <View style={{ height: space.l }} />
          )
        }
        ItemSeparatorComponent={() => <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: theme.line }} />}
        renderItem={({ item }) =>
          item.run ? (
            <PageRun rows={item.run} today={today} />
          ) : (
            <PortionRow
              portion={item.row!.portion}
              last={item.row!.last}
              today={today}
              onOpen={() => openPortion(item.row!.portion)}
              onToggle={() => toggle(item.row!.portion.segs, item.row!.last !== null && item.row!.last >= today)}
              onLongPress={() => setPicked(item.row)}
            />
          )
        }
      />
      <UndoToast bottom={TAB_BAR_SPACE} />
      <ActionSheet
        title={picked ? [i18n.portionTitle(picked.portion), i18n.portionSub(picked.portion)].filter(Boolean).join(i18n.sep) : null}
        onClose={() => setPicked(null)}
        actions={
          picked
            ? [
                { label: t.open, onPress: () => openPortion(picked.portion) },
                { label: t.setToday, onPress: () => markReviewed(picked.portion.segs, today) },
                { label: t.setYesterday, onPress: () => markReviewed(picked.portion.segs, yesterday()) },
                { label: t.setClear, destructive: true, onPress: () => markReviewed(picked.portion.segs, null) },
              ]
            : []
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: space.l, gap: space.s },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  edit: { minHeight: 36, paddingHorizontal: space.l, borderRadius: 18, justifyContent: 'center' },
  meter: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', marginTop: space.s },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.l },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  section: { marginTop: space.xl, marginBottom: space.xs },
  empty: { paddingTop: space.xxl, gap: space.l },
});
