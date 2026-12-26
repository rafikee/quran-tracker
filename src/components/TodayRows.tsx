import { Pressable, StyleSheet, View } from 'react-native';

import type { Block, Row } from '@/lib/blocks';
import { statusOf } from '@/lib/engine';
import { useToggleReviewed } from '@/lib/hooks';
import { useI18n } from '@/lib/i18n';
import { openPortions } from '@/lib/nav';
import { useStore } from '@/lib/store';
import { radius, space, statusColor, useTheme } from '@/lib/theme';

import { CheckCircle, Txt } from './ui';

const rowsOf = (block: Block): Row[] => block.run ?? [block.row!];

/**
 * One surah (or juz) still to review today: its name, a circle that ticks all
 * of it, and under the name one square per page. The line under a square is
 * the only sign of how long that page has waited; there are no sentences.
 */
export function WaitingRow({ block, today }: { block: Block; today: string }) {
  const theme = useTheme();
  const i18n = useI18n();
  const { t } = i18n;
  const cycleDays = useStore((s) => s.cycleDays);
  const toggle = useToggleReviewed();
  const rows = rowsOf(block);
  const portions = rows.map((r) => r.portion);
  const name = block.run ? i18n.surahName(portions[0].surah) : i18n.portionTitle(portions[0]);

  return (
    <View style={block.run && styles.block}>
      <View style={styles.head}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={name}
          accessibilityHint={t.open}
          onPress={() => openPortions(portions)}
          style={({ pressed }) => [styles.name, pressed && { opacity: 0.6 }]}>
          {!block.run && (
            // A portion reviewed whole has no page squares, so a dot carries the colour.
            <View style={[styles.dot, { backgroundColor: statusColor(theme, statusOf(rows[0].last, today, cycleDays)) }]} />
          )}
          <Txt variant="bodyBold" numberOfLines={1} style={{ flexShrink: 1 }}>
            {name}
          </Txt>
        </Pressable>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: false }}
          accessibilityLabel={`${t.markReviewed}: ${name}`}
          hitSlop={10}
          onPress={() => toggle(portions.flatMap((p) => p.segs), false)}
          style={({ pressed }) => [styles.check, pressed && { opacity: 0.5 }]}>
          <CheckCircle on={false} />
        </Pressable>
      </View>
      {block.run && (
        <View style={styles.pages}>
          {rows.map((r) => (
            <Pressable
              key={r.portion.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: false }}
              accessibilityLabel={`${t.page(i18n.n(r.portion.firstPage))}, ${i18n.ago(r.last, today)}`}
              onPress={() => toggle(r.portion.segs, false)}
              onLongPress={() => openPortions(portions, r.portion.firstPage)}
              style={({ pressed }) => [
                styles.chip,
                {
                  backgroundColor: theme.cardAlt,
                  borderBottomColor: statusColor(theme, statusOf(r.last, today, cycleDays)),
                  opacity: pressed ? 0.6 : 1,
                },
              ]}>
              <Txt variant="small" center style={{ fontWeight: '600' }}>
                {i18n.n(r.portion.firstPage)}
              </Txt>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

/** Something finished today: its name and a filled tick, which takes it back. */
export function DoneRow({ block }: { block: Block }) {
  const i18n = useI18n();
  const { t } = i18n;
  const toggle = useToggleReviewed();
  const portions = rowsOf(block).map((r) => r.portion);
  const name = block.run ? i18n.surahName(portions[0].surah) : i18n.portionTitle(portions[0]);
  return (
    <View style={styles.head}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={name}
        accessibilityHint={t.open}
        onPress={() => openPortions(portions)}
        style={({ pressed }) => [styles.name, pressed && { opacity: 0.6 }]}>
        <Txt color="textSoft" numberOfLines={1}>
          {name}
        </Txt>
      </Pressable>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: true }}
        accessibilityLabel={`${t.markReviewed}: ${name}`}
        hitSlop={10}
        onPress={() => toggle(portions.flatMap((p) => p.segs), true)}
        style={({ pressed }) => [styles.check, pressed && { opacity: 0.5 }]}>
        <CheckCircle on />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { paddingBottom: space.m },
  head: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
  name: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.s, paddingVertical: space.m },
  dot: { width: 8, height: 8, borderRadius: 4 },
  check: { paddingStart: space.m, paddingVertical: space.s },
  pages: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: {
    minWidth: 46,
    height: 44,
    paddingHorizontal: space.s,
    borderRadius: radius.s,
    borderBottomWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
