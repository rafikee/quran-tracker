import { Pressable, StyleSheet, View } from 'react-native';

import type { Block, Row } from '@/lib/blocks';
import { statusOf } from '@/lib/engine';
import { useToggleReviewed } from '@/lib/hooks';
import { useI18n } from '@/lib/i18n';
import { openPortions } from '@/lib/nav';
import { useStore } from '@/lib/store';
import { radius, space, statusColor, useTheme } from '@/lib/theme';

import { CheckCircle, Txt } from './ui';

export const rowsOf = (block: Block): Row[] => block.run ?? [block.row!];

/** The name a block goes by: its surah, or its juz when reviewing by juz. */
export function useBlockName() {
  const i18n = useI18n();
  return (block: Block) => {
    const first = rowsOf(block)[0].portion;
    return block.run ? i18n.surahName(first.surah) : i18n.portionTitle(first);
  };
}

type Props = {
  block: Block;
  today: string;
  /** Long press on the name, for the menu of dates. */
  onLongPress?: () => void;
};

/**
 * One surah (or juz): its name, a circle that ticks all of it, and, when it is
 * reviewed page by page, one square per page under the name. The line under a
 * square is the only sign of how long that page has waited. No sentences.
 */
export function ReviewRow({ block, today, onLongPress }: Props) {
  const theme = useTheme();
  const i18n = useI18n();
  const { t } = i18n;
  const cycleDays = useStore((s) => s.cycleDays);
  const toggle = useToggleReviewed();
  const rows = rowsOf(block);
  const portions = rows.map((r) => r.portion);
  const name = useBlockName()(block);
  const isDone = (r: Row) => r.last !== null && r.last >= today;
  const waiting = rows.filter((r) => !isDone(r));
  const allDone = waiting.length === 0;

  return (
    <View style={block.run && styles.block}>
      <View style={styles.head}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={name}
          accessibilityHint={t.open}
          onPress={() => openPortions(portions, (waiting[0] ?? rows[0]).portion.firstPage)}
          onLongPress={onLongPress}
          style={({ pressed }) => [styles.name, pressed && { opacity: 0.6 }]}>
          <Txt variant="bodyBold" numberOfLines={1}>
            {name}
          </Txt>
        </Pressable>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: allDone }}
          accessibilityLabel={`${t.markReviewed}: ${name}`}
          hitSlop={10}
          onPress={() => toggle((allDone ? rows : waiting).flatMap((r) => r.portion.segs), allDone)}
          style={({ pressed }) => [styles.check, pressed && { opacity: 0.5 }]}>
          <CheckCircle on={allDone} />
        </Pressable>
      </View>
      {block.run && (
        <View style={styles.pages}>
          {rows.map((r) => {
            const done = isDone(r);
            return (
              <Pressable
                key={r.portion.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: done }}
                accessibilityLabel={`${t.page(i18n.n(r.portion.firstPage))}, ${i18n.ago(r.last, today)}`}
                onPress={() => toggle(r.portion.segs, done)}
                onLongPress={() => openPortions(portions, r.portion.firstPage)}
                style={({ pressed }) => [
                  styles.chip,
                  {
                    backgroundColor: done ? theme.accent : theme.cardAlt,
                    borderBottomColor: done ? theme.accent : statusColor(theme, statusOf(r.last, today, cycleDays)),
                    opacity: pressed ? 0.6 : 1,
                  },
                ]}>
                <Txt variant="small" center style={{ fontWeight: '600', color: done ? theme.onAccent : theme.text }}>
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

/** Something finished today: its name and a filled tick, which takes it back. */
export function DoneRow({ block }: { block: Block }) {
  const { t } = useI18n();
  const toggle = useToggleReviewed();
  const portions = rowsOf(block).map((r) => r.portion);
  const name = useBlockName()(block);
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
  name: { flex: 1, paddingVertical: space.m },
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
