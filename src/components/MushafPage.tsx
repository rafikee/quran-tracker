import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import ink from '@/data/page-ink.json';
import { PAGE_FONT_OVERRIDE, PAGE_FONT_VERSION } from '@/lib/pageFontVersion';
import { basmalaGlyphs, glyphTable, typicalLineEms, usePageFont, type GlyphLine } from '@/lib/pageFonts';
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
// The page fonts are drawn for a line spacing of about one and a half times their size.
const GLYPH_LINE = 1.55;
// A line this close to the full width is set to meet both margins exactly.
const GLYPH_FULL = 0.97;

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

// Every size on this page is worked out from the width of the screen, so that each
// line meets both margins. The phone's own text size setting must not be applied on
// top: with larger text switched on, every line grew past the margins and ran over
// the pages on either side. So each piece of text here has allowFontScaling off.

// iOS cuts a piece of text off at the edge of its box, and in a mushaf typeface a
// word's ink often reaches past its box: an alif tucked over the end of the word
// before it, a tail under the next line. So every word is drawn in a box with room
// around it, and the box is pulled back in by the same amount so nothing moves.
// The room each word needs is measured (scripts/build-page-ink.py).
type Ink = { below: number; above: number; words: Record<string, Record<string, number[]>> };
const INK = ink as unknown as { pad: number; v1: Ink; v2: Ink; plain: Ink };

/**
 * A word's glyph codes as they are handed to the text engine. The older print's codes
 * sit in an Arabic block of Unicode, so iOS treats them as right-to-left text, and in
 * right-to-left text it swaps any glyph the font marks as a bracket for its partner.
 * Eight of the page fonts carry such marks, left over from the font they were built
 * from, and there the swap put one word's shape in another word's place (69 words).
 * Behind a left-to-right override nothing is swapped, so the codes are given in reverse
 * and come out in the same places. scripts/build-page-ink.py checks every word this way.
 */
const drawn = (codes: string) => (PAGE_FONT_OVERRIDE ? '\u202D' + [...codes].reverse().join('') : codes);

const PAGE_INK = (PAGE_FONT_VERSION as string) === 'v2' ? INK.v2 : INK.v1;

/** The style that gives a word its room: `left` and `right` are in ems of `font`. */
function room(table: Ink, page: number, line: number, word: number, font: number) {
  const more = table.words[page]?.[`${line}.${word}`];
  const left = (more ? Math.max(INK.pad, more[0]) : INK.pad) * font;
  const right = (more ? Math.max(INK.pad, more[1]) : INK.pad) * font;
  const upright = table.below * font;
  return {
    paddingLeft: left,
    marginLeft: -left,
    paddingRight: right,
    marginRight: -right,
    paddingVertical: upright,
    marginVertical: -upright,
  };
}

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
  // The newer print carries a few verses over to the next page, so there the whole review counts.
  const opened = active ? [...active].map((i) => meta.segments[i]) : null;
  const glyphInReview = (ayah: number) => !opened || opened.some((g) => g.a0 <= ayah && ayah <= g.a1);

  // The page's own font, once it is on the phone and has passed its check.
  const families = usePageFont(page);
  const glyphs = families ? glyphTable().pages[page] : null;
  const surahInReview = (surah: number) => !active || mine.some((g) => g.s === surah);
  let headingSurah = 0;
  // A surah's heading can sit at the foot of the page before, with its basmala at the top of this one.
  // Then the basmala belongs to the surah of the verse that follows it.
  const basmalaSurah = (firstAyahAfter: number | undefined) =>
    headingSurah || (firstAyahAfter === undefined ? 0 : meta.surahs.findLastIndex((x) => x.start <= firstAyahAfter) + 1);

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
      const next = lines[key + 1];
      const surah = basmalaSurah(next?.[0] === 't' ? (next[3] as [number, string])[0] : undefined);
      return (
        <View key={key} style={[styles.line, { height: lineHeight }, !surahInReview(surah) && { opacity: FAINT }]}>
          <Text allowFontScaling={false} style={{ fontFamily: MUSHAF_FONT, fontSize: size, lineHeight, color: theme.text, writingDirection: 'rtl' }}>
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
    const runs: { covered: boolean; ayah: number; words: { text: string; end: boolean; key: string; n: number }[] }[] = [];
    let n = 0;
    for (const [ayah, text] of groups) {
      text.split('\t').forEach((word, i) => {
        const end = AYAH_END.test(word);
        const covered = hidden && !revealed[ayah] && !end;
        const last = runs[runs.length - 1];
        const item = { text: word, end, key: `${ayah}.${i}`, n: n++ };
        if (last && last.covered === covered && (!covered || last.ayah === ayah)) last.words.push(item);
        else runs.push({ covered, ayah, words: [item] });
      });
    }
    return (
      <View key={key} style={[styles.line, styles.words, { height: lineHeight, gap }]}>
        {runs.map((run) => (
          <Pressable
            key={run.words[0].key}
            // The press belongs to the run, whose box is the words' own width. The words' boxes overlap.
            onPress={hidden ? () => onPeek(run.ayah) : onTap}
            accessible={hidden}
            style={[
              styles.words,
              { gap, height: lineHeight - 8, alignItems: 'center' },
              // The typeface sits low in its line, so the bar is dropped to meet the verse markers.
              run.covered && { backgroundColor: theme.hidden, borderRadius: 6, top: font * 0.2 },
            ]}>
            {run.words.map((w) => (
              <Text
                key={w.key}
                allowFontScaling={false}
                pointerEvents="none"
                accessibilityElementsHidden={run.covered}
                style={[
                  {
                    fontFamily: MUSHAF_FONT,
                    fontSize: font,
                    lineHeight,
                    color: run.covered ? 'transparent' : w.end ? theme.accent : theme.text,
                    // The verse marker is drawn a little larger without moving the words beside it.
                    transform: w.end ? [{ scale: 1.22 }] : undefined,
                    opacity: inReview(run.ayah) ? 1 : FAINT,
                  },
                  room(INK.plain, page, key, w.n, font),
                ]}>
                {w.text}
              </Text>
            ))}
          </Pressable>
        ))}
      </View>
    );
  };

  // The same fifteen rows of the same height, so nothing moves when the page font arrives.
  const glyphRow = (line: GlyphLine, key: number) => {
    if (!families || !glyphs) return null;
    const natural = Math.min(inner / glyphs.em, lineHeight / GLYPH_LINE);
    if (line[0] === 's') return row(line, key);
    if (line[0] === 'b') {
      const next = glyphs.lines[key + 1];
      const surah = basmalaSurah(next?.[0] === 't' ? next[2][0] : undefined);
      return (
        <View key={key} style={[styles.line, { height: lineHeight }, !surahInReview(surah) && { opacity: FAINT }]}>
          <Text
            allowFontScaling={false}
            accessibilityLabel={mushaf.basmala}
            style={{
              fontFamily: families.basmala,
              // One size on every page, whatever the page's own line width.
              fontSize: Math.min(inner / typicalLineEms(), lineHeight / GLYPH_LINE) * 1.2,
              lineHeight,
              color: theme.text,
            }}>
            {basmalaGlyphs()}
          </Text>
        </View>
      );
    }
    const [, ems, ...groups] = line;
    const fits = natural * glyphs.em >= inner * 0.999;
    const font = fits && ems >= glyphs.em * GLYPH_FULL ? inner / ems : Math.min(natural, inner / ems);
    const runs: { covered: boolean; ayah: number; words: { text: string; end: boolean; key: string; n: number }[] }[] = [];
    let n = 0;
    for (const [ayah, text, marked] of groups) {
      const words = text.split('\t');
      words.forEach((word, i) => {
        const end = marked === 1 && i === words.length - 1;
        const covered = hidden && !revealed[ayah] && !end;
        const last = runs[runs.length - 1];
        const item = { text: word, end, key: `${ayah}.${i}`, n: n++ };
        if (last && last.covered === covered && (!covered || last.ayah === ayah)) last.words.push(item);
        else runs.push({ covered, ayah, words: [item] });
      });
    }
    // Screen readers get the words themselves. The glyph codes mean nothing outside their font.
    const plain = lines[key];
    const spoken = plain?.[0] === 't' ? plain.slice(3).map((g) => (g as [number, string])[1].replace(/\t/g, ' ')).join(' ') : undefined;
    return (
      <View
        key={key}
        accessible={!hidden && !!spoken}
        accessibilityLabel={hidden ? undefined : spoken}
        style={[styles.line, styles.words, { height: lineHeight }]}>
        {runs.map((run) => (
          <Pressable
            key={run.words[0].key}
            onPress={hidden ? () => onPeek(run.ayah) : onTap}
            accessible={false}
            style={[
              styles.words,
              { height: lineHeight - 8, alignItems: 'center' },
              run.covered && { backgroundColor: theme.hidden, borderRadius: 6 },
            ]}>
            {run.words.map((w) => (
              <Text
                key={w.key}
                allowFontScaling={false}
                pointerEvents="none"
                accessibilityElementsHidden
                importantForAccessibility="no"
                style={[
                  {
                    fontFamily: families.page,
                    fontSize: font,
                    lineHeight,
                    color: run.covered ? 'transparent' : w.end ? theme.accent : theme.text,
                    opacity: glyphInReview(run.ayah) ? 1 : FAINT,
                  },
                  room(PAGE_INK, page, key, w.n, font),
                ]}>
                {drawn(w.text)}
              </Text>
            ))}
          </Pressable>
        ))}
      </View>
    );
  };

  return (
    <Pressable onPress={onTap} accessible={false} style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: inner }}>{glyphs ? glyphs.lines.map(glyphRow) : lines.map(row)}</View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  line: { alignItems: 'center', justifyContent: 'center' },
  // Words run right to left whatever the app language.
  words: { flexDirection: 'row-reverse', direction: 'ltr' },
});
