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
import { MUSHAF_FONT, space, statusColor, useTheme } from '@/lib/theme';

import { naskh, ReadIcon, SurahName } from './SurahName';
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
 * One surah (or juz): a circle that ticks all of it, its name, a book that
 * opens it, and, when it is reviewed page by page, one square per page under
 * the name. The short line in a square is the only sign of how long that page
 * has waited. No sentences.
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

  const open = () => openPortions(portions, (waiting[0] ?? rows[0]).portion.firstPage);

  return (
    <View style={chips.length > 0 && styles.block}>
      <View style={styles.head}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: allDone }}
          accessibilityLabel={`${t.markReviewed}: ${name}`}
          hitSlop={10}
          onPress={() =>
            toggle(
              (allDone ? rows : waiting).flatMap((r) => r.portion.segs),
              allDone
            )
          }
          style={({ pressed }) => [styles.check, pressed && { opacity: 0.5 }]}>
          <CheckCircle on={allDone} part={part} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={name}
          accessibilityHint={t.open}
          onPress={open}
          onLongPress={onLongPress}
          style={({ pressed }) => [styles.name, i18n.rtl && styles.nameAr, pressed && { opacity: 0.6 }]}>
          <SurahName name={name} surah={surahOf(block)} />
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
          accessibilityRole="button"
          accessibilityLabel={`${t.read}: ${name}`}
          hitSlop={8}
          onPress={open}
          style={({ pressed }) => [styles.read, pressed && { opacity: 0.5 }]}>
          <ReadIcon />
        </Pressable>
      </View>
      {chips.length > 0 && (
        <View style={styles.under}>
          <View style={styles.indent} />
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
                      opacity: pressed ? 0.6 : 1,
                    },
                  ]}>
                  <Txt
                    variant="small"
                    center
                    style={[
                      {
                        fontWeight: '600',
                        color: done ? theme.onAccent : theme.text,
                      },
                      bySurah &&
                        i18n.rtl && {
                          fontFamily: MUSHAF_FONT,
                          fontSize: 20,
                          fontWeight: '400',
                          lineHeight: 30,
                        },
                    ]}>
                    {bySurah && i18n.rtl ? naskh(label, 20) : label}
                  </Txt>
                  {!done && (
                    <View
                      style={[
                        styles.wait,
                        {
                          backgroundColor: statusColor(theme, statusOf(r.last, today, cycleDays)),
                        },
                      ]}
                    />
                  )}
                </Pressable>
              );
            })}
          </View>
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
        accessibilityRole="checkbox"
        accessibilityState={{ checked: true }}
        accessibilityLabel={`${t.markReviewed}: ${name}`}
        hitSlop={10}
        onPress={() =>
          toggle(
            portions.flatMap((p) => p.segs),
            true
          )
        }
        style={({ pressed }) => [styles.check, pressed && { opacity: 0.5 }]}>
        <CheckCircle on />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={name}
        accessibilityHint={t.open}
        onPress={() => openPortions(portions)}
        style={({ pressed }) => [styles.name, styles.nameWide, i18n.rtl && styles.nameAr, pressed && { opacity: 0.6 }]}>
        <SurahName name={name} surah={surahOf(block)} color="textSoft" bold={false} />
        <ReadIcon faint />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { paddingBottom: space.m + 2 },
  // `gap`, not start and end padding: it follows the row's direction on every platform.
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    gap: space.m,
  },
  name: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space.m,
  },
  // A finished row is one button: the book sits at its far end.
  nameWide: { justifyContent: 'space-between', gap: space.m },
  // The naskh names stand taller, so the row gives back some of its padding.
  nameAr: { paddingVertical: space.s },
  check: { paddingVertical: space.s },
  more: {
    minWidth: 30,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  read: {
    minWidth: 30,
    minHeight: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  wide: { paddingHorizontal: space.m, height: 48 },
  // Under the name, clear of the tick.
  under: { flexDirection: 'row', gap: space.m },
  indent: { width: 30 },
  pages: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: {
    minWidth: 46,
    height: 40,
    paddingHorizontal: space.s,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  wait: { width: 14, height: 3, borderRadius: 2 },
});
