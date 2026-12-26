import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, View } from 'react-native';

import { ActionSheet, UndoToast } from '@/components/Overlays';
import { ReviewRow, rowsOf, useBlockName } from '@/components/ReviewRow';
import { Screen, TAB_BAR_SPACE } from '@/components/Screen';
import { Button, Txt } from '@/components/ui';
import { toBlocks, type Block, type Row } from '@/lib/blocks';
import { dayString, lastReviewed, statusOf, type Status } from '@/lib/engine';
import { useReview } from '@/lib/hooks';
import { useI18n } from '@/lib/i18n';
import { openPortions } from '@/lib/nav';
import { meta } from '@/lib/quran';
import { useStore } from '@/lib/store';
import { radius, space, statusColor, useTheme } from '@/lib/theme';

/** Everything the person holds, in mushaf order, coloured by how fresh it is. */
export default function MyQuran() {
  const theme = useTheme();
  const i18n = useI18n();
  const { t } = i18n;
  const { portions, reviews, today, pages, cycleDays, mode } = useReview();
  const blockName = useBlockName();
  const markReviewed = useStore((s) => s.markReviewed);
  const [picked, setPicked] = useState<Block | null>(null);

  const { sections, counts } = useMemo(() => {
    const counts: Record<Status, number> = { fresh: 0, due: 0, late: 0, new: 0 };
    const byJuz = new Map<number, Row[]>();
    for (const portion of portions) {
      const last = lastReviewed(meta, portion, reviews);
      counts[statusOf(last, today, cycleDays)] += 1;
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

  const pickedRows: Row[] = picked ? rowsOf(picked) : [];
  const pickedSegs = pickedRows.flatMap((r) => r.portion.segs);
  const allOn = (day: string) => pickedRows.length > 0 && pickedRows.every((r) => r.last === day);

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
          </Txt>
          <View style={styles.legend}>
            {(['fresh', 'due', 'late', 'new'] as const).map((s) =>
              // The three colours always show. The grey one only when something has never been reviewed.
              s !== 'new' || counts.new > 0 ? (
                <View key={s} style={styles.legendItem}>
                  <View style={[styles.dot, { backgroundColor: statusColor(theme, s) }]} />
                  <Txt variant="small" color="textSoft">
                    {t[s]}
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
        renderItem={({ item, index, section }) => (
          // Each juz is one white card: the first and last rows carry its corners.
          <View
            style={[
              styles.item,
              { backgroundColor: theme.card },
              index === 0 && styles.first,
              index === section.data.length - 1 && styles.last,
            ]}>
            {index > 0 && <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: theme.line }} />}
            <ReviewRow block={item} today={today} onLongPress={() => setPicked(item)} />
          </View>
        )}
      />
      <UndoToast bottom={TAB_BAR_SPACE} />
      <ActionSheet
        title={picked ? blockName(picked) : null}
        onClose={() => setPicked(null)}
        actions={
          picked
            ? [
                { label: t.open, onPress: () => openPortions(pickedRows.map((r) => r.portion)) },
                { label: t.setToday, checked: allOn(today), onPress: () => markReviewed(pickedSegs, today) },
                { label: t.setYesterday, checked: allOn(yesterday()), onPress: () => markReviewed(pickedSegs, yesterday()) },
                {
                  label: t.setClear,
                  destructive: true,
                  checked: pickedRows.every((r) => r.last === null),
                  onPress: () => markReviewed(pickedSegs, null),
                },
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
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.l, rowGap: space.xs },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  section: { marginTop: space.xl, marginBottom: space.s, marginStart: space.xs },
  item: { paddingHorizontal: space.l },
  first: { borderTopLeftRadius: radius.l, borderTopRightRadius: radius.l, paddingTop: space.xs },
  last: { borderBottomLeftRadius: radius.l, borderBottomRightRadius: radius.l, paddingBottom: space.xs },
  empty: { paddingTop: space.xxl, gap: space.l },
});
