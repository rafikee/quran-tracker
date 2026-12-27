import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { Block, Row } from '@/lib/blocks';
import { lastReviewed, statusOf } from '@/lib/engine';
import { useToggleReviewed } from '@/lib/hooks';
import { useI18n } from '@/lib/i18n';
import { openPortions } from '@/lib/nav';
import { meta } from '@/lib/quran';
import { useStore } from '@/lib/store';
import { MUSHAF_FONT, radius, space, statusColor, useTheme } from '@/lib/theme';

import { naskh, ReadHint, SurahName } from './SurahName';
import { CheckCircle, Txt } from './ui';

/** The surah a block's name opens with, if it is named after one. */
const surahOf = (block: Block) => {
  const p = rowsOf(block)[0].portion;
  return block.run || p.kind === 'page' || p.kind === 'surah' ? p.surah : undefined;
};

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

  // The short surahs group opens into one square per surah, so a single one
  // can be ticked. Closed, it is only a name and a tick.
  const reviews = useStore((s) => s.reviews);
  const parts: Row[] = (block.row?.portion.parts ?? []).map((portion) => ({
    portion,
    last: lastReviewed(meta, portion, reviews),
  }));
  const someDone = parts.some(isDone) && !parts.every(isDone);
  const [opened, setOpened] = useState(someDone);
  const chips = block.run ? rows : opened ? parts : [];
  // How much of the row is done today, for the ring around the tick.
  const pieces = block.run ? rows : parts;
  const part = pieces.length > 0 ? pieces.filter(isDone).length / pieces.length : 0;

  return (
    <View style={chips.length > 0 && styles.block}>
      <View style={styles.head}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={name}
          accessibilityHint={t.open}
          onPress={() => openPortions(portions, (waiting[0] ?? rows[0]).portion.firstPage)}
          onLongPress={onLongPress}
          style={({ pressed }) => [styles.name, i18n.rtl && styles.nameAr, pressed && { opacity: 0.6 }]}>
          <SurahName name={name} surah={surahOf(block)} />
          <ReadHint />
        </Pressable>
        {parts.length > 0 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={opened ? t.hideSurahs : t.showSurahs}
            accessibilityState={{ expanded: opened }}
            hitSlop={10}
            onPress={() => setOpened(!opened)}
            style={({ pressed }) => [styles.more, pressed && { opacity: 0.5 }]}>
            <Svg width={16} height={10} viewBox="0 0 16 10">
              <Path
                d={opened ? 'M2 8l6-6 6 6' : 'M2 2l6 6 6-6'}
                stroke={theme.textFaint}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </Svg>
          </Pressable>
        )}
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: allDone }}
          accessibilityLabel={`${t.markReviewed}: ${name}`}
          hitSlop={10}
          onPress={() => toggle((allDone ? rows : waiting).flatMap((r) => r.portion.segs), allDone)}
          style={({ pressed }) => [styles.check, pressed && { opacity: 0.5 }]}>
          <CheckCircle on={allDone} part={part} />
        </Pressable>
      </View>
      {chips.length > 0 && (
        <View style={styles.pages}>
          {chips.map((r) => {
            const done = isDone(r);
            const bySurah = !block.run;
            const label = bySurah ? i18n.surahName(r.portion.surah) : i18n.n(r.portion.firstPage);
            return (
              <Pressable
                key={r.portion.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: done }}
                accessibilityLabel={`${bySurah ? label : t.page(label)}, ${i18n.ago(r.last, today)}`}
                onPress={() => toggle(r.portion.segs, done)}
                onLongPress={() => openPortions(portions, r.portion.firstPage)}
                style={({ pressed }) => [
                  styles.chip,
                  bySurah && styles.wide,
                  {
                    backgroundColor: done ? theme.accent : theme.cardAlt,
                    borderBottomColor: done ? theme.accent : statusColor(theme, statusOf(r.last, today, cycleDays)),
                    opacity: pressed ? 0.6 : 1,
                  },
                ]}>
                <Txt
                  variant="small"
                  center
                  style={[
                    { fontWeight: '600', color: done ? theme.onAccent : theme.text },
                    bySurah && i18n.rtl && { fontFamily: MUSHAF_FONT, fontSize: 20, fontWeight: '400', lineHeight: 30 },
                  ]}>
                  {bySurah && i18n.rtl ? naskh(label, 20) : label}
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
/** `partial`: the pages done are only some of the surah's, so the row says which. */
export function DoneRow({ block, partial = false }: { block: Block; partial?: boolean }) {
  const i18n = useI18n();
  const { t } = i18n;
  const toggle = useToggleReviewed();
  const portions = rowsOf(block).map((r) => r.portion);
  const whole = useBlockName()(block);
  const name =
    partial && block.run
      ? i18n.pagesTitle(portions[0].surah, portions[0].firstPage, portions[portions.length - 1].lastPage)
      : whole;
  return (
    <View style={styles.head}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={name}
        accessibilityHint={t.open}
        onPress={() => openPortions(portions)}
        style={({ pressed }) => [styles.name, i18n.rtl && styles.nameAr, pressed && { opacity: 0.6 }]}>
        <SurahName name={name} surah={surahOf(block)} color="textSoft" bold={false} />
        <ReadHint faint />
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
  name: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.m },
  // The naskh names stand taller, so the row gives back some of its padding.
  nameAr: { paddingVertical: space.s },
  check: { paddingStart: space.m, paddingVertical: space.s },
  more: { minWidth: 36, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  wide: { paddingHorizontal: space.m },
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
