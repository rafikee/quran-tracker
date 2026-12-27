import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { getMushaf, meta, segmentsByPage, type MushafLine } from '@/lib/quran';
import { MUSHAF_FONT, type Theme } from '@/lib/theme';

import { SurahBanner } from './SurahBanner';

// How the 15 lines are fitted. Widths are in ems of the mushaf typeface and
// come measured with the data, so nothing has to be drawn twice.
const LINE_EMS = 18.8; // nine lines in ten are no wider than this with normal gaps
const GAP = 0.25; // the usual space between words
const MIN_GAP = 0.15; // below this a line is set slightly smaller instead
const LOOSE_GAP = 1.1; // above this a line is short, and is centred instead of stretched
const MARGIN = 14;
const AYAH_END = /^[\u0660-\u0669]+$/;

type Props = {
  page: number;
  width: number;
  height: number;
  theme: Theme;
  hidden: boolean;
  revealed: Record<number, boolean>;
  onPeek: (ayah: number) => void;
  /** Segments that were opened for review. Anything else on the page is shown faint. */
  active: Set<number> | null;
  /** A tap on the page that is not on a hidden verse. */
  onTap: () => void;
};

const FAINT = 0.28;

/**
 * One page of the Madinah mushaf, line for line: the same words on the same
 * lines as the printed book, stretched to the margins the way it is. It is
 * still text, so a verse can be covered and tapped.
 */
export const MushafPage = memo(function MushafPage({ page, width, height, theme, hidden, revealed, onPeek, active, onTap }: Props) {
  const mushaf = getMushaf();
  const lines = mushaf.pages[page] ?? [];
  const widest = Math.min(width, 520) - MARGIN * 2;
  // Pages 1 and 2 hold eight short lines in the middle of an ornamental frame.
  const opening = page <= 2;
  const lineHeight = Math.max(24, Math.min((height - 16) / 15, (widest / LINE_EMS) * 2.5));
  const base = Math.min(widest / LINE_EMS, lineHeight / 1.85);
  // On a short screen the height sets the type size, and the text block narrows
  // with it so the lines stay justified the way they are printed.
  const inner = Math.min(widest, base * LINE_EMS);
  const size = base * (opening ? 1.15 : 1);

  // Which verses and which surah openings on this page are part of the review.
  const mine = segmentsByPage[page].filter((i) => !active || active.has(i)).map((i) => meta.segments[i]);
  const inReview = (ayah: number) => !active || mine.some((g) => g.a0 <= ayah && ayah <= g.a1);
  const surahInReview = (surah: number) => !active || mine.some((g) => g.s === surah);
  let headingSurah = 0;

  const row = (line: MushafLine, key: number) => {
    if (line[0] === 's') {
      headingSurah = line[1];
      return (
        <View key={key} style={[styles.line, { height: lineHeight }, !surahInReview(line[1]) && { opacity: FAINT }]}>
          <SurahBanner name={meta.surahs[line[1] - 1].ar} width={inner} height={lineHeight * 0.82} fontSize={size * 0.82} theme={theme} />
        </View>
      );
    }
    if (line[0] === 'b') {
      return (
        <View key={key} style={[styles.line, { height: lineHeight }, !surahInReview(headingSurah) && { opacity: FAINT }]}>
          <Text style={{ fontFamily: MUSHAF_FONT, fontSize: size, lineHeight, color: theme.text, writingDirection: 'rtl' }}>
            {mushaf.basmala}
          </Text>
        </View>
      );
    }
    const [, ems, count, ...groups] = line;
    let font = size;
    let gap = count > 1 ? (inner - ems * font) / (count - 1) : 0;
    const centred = opening || count === 1 || gap > LOOSE_GAP * font;
    if (centred) {
      gap = GAP * font;
    } else if (gap < MIN_GAP * font) {
      font = inner / (ems + (count - 1) * MIN_GAP);
      gap = MIN_GAP * font;
    }
    if (!centred) gap = Math.max(0, (inner - ems * font) / (count - 1));
    // Runs of words that are shown, and runs that are covered. A covered run is
    // one bar, so a hidden verse does not give away its word lengths.
    const runs: { covered: boolean; ayah: number; words: { text: string; end: boolean; key: string }[] }[] = [];
    for (const [ayah, text] of groups) {
      text.split('\t').forEach((word, i) => {
        const end = AYAH_END.test(word);
        const covered = hidden && !revealed[ayah] && !end;
        const last = runs[runs.length - 1];
        const item = { text: word, end, key: `${ayah}.${i}` };
        if (last && last.covered === covered && (!covered || last.ayah === ayah)) last.words.push(item);
        else runs.push({ covered, ayah, words: [item] });
      });
    }
    return (
      <View key={key} style={[styles.line, styles.words, { height: lineHeight, gap }]}>
        {runs.map((run) => (
          <View
            key={run.words[0].key}
            style={[
              styles.words,
              { gap, height: lineHeight - 8, alignItems: 'center' },
              // The typeface sits low in its line, so the bar is dropped to meet the verse markers.
              run.covered && { backgroundColor: theme.hidden, borderRadius: 6, top: font * 0.2 },
            ]}>
            {run.words.map((w) => (
              <Text
                key={w.key}
                onPress={hidden ? () => onPeek(run.ayah) : undefined}
                suppressHighlighting
                accessibilityElementsHidden={run.covered}
                style={{
                  fontFamily: MUSHAF_FONT,
                  fontSize: font,
                  lineHeight,
                  color: run.covered ? 'transparent' : w.end ? theme.accent : theme.text,
                  // The verse marker is drawn a little larger without moving the words beside it.
                  transform: w.end ? [{ scale: 1.22 }] : undefined,
                  opacity: inReview(run.ayah) ? 1 : FAINT,
                }}>
                {w.text}
              </Text>
            ))}
          </View>
        ))}
      </View>
    );
  };

  return (
    <Pressable onPress={onTap} accessible={false} style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: inner }}>{lines.map(row)}</View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  line: { alignItems: 'center', justifyContent: 'center' },
  // Words run right to left whatever the app language.
  words: { flexDirection: 'row-reverse', direction: 'ltr' },
});
