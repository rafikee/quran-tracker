import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Txt } from '@/components/ui';
import { segKey } from '@/lib/engine';
import { useReview, useToggleReviewed } from '@/lib/hooks';
import { arDigits, useI18n } from '@/lib/i18n';
import { getVerses, juzOfPage, meta, segmentsByPage } from '@/lib/quran';
import { useStore } from '@/lib/store';
import { QURAN_FONT, radius, space, useTheme, type Theme } from '@/lib/theme';

const END_OF_AYAH = '\u06DD';

type PageProps = {
  page: number;
  width: number;
  theme: Theme;
  fontSize: number;
  hidden: boolean;
  revealed: Record<number, boolean>;
  onPeek: (ayah: number) => void;
};

/**
 * One mushaf page: the verses that sit on that page of the Madani mushaf,
 * set in a flowing column. The text is shown exactly as stored.
 */
const Page = memo(function Page({ page, width, theme, fontSize, hidden, revealed, onPeek }: PageProps) {
  const verses = getVerses();
  const quran = { fontFamily: QURAN_FONT, fontSize, lineHeight: fontSize * 2.15, color: theme.text } as const;
  return (
    <ScrollView style={{ width }} contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
      {segmentsByPage[page].map((index) => {
        const g = meta.segments[index];
        const surah = meta.surahs[g.s - 1];
        const opens = g.a0 === surah.start;
        const ayahs = [];
        for (let i = g.a0; i <= g.a1; i++) {
          const number = i - surah.start + 1;
          // Verse 1 carries the basmala in the source text. It is shown on its
          // own line above, so skip past it here.
          const text = number === 1 && surah.basmala > 0 ? verses[i].slice(surah.basmala + 1) : verses[i];
          const covered = hidden && !revealed[i];
          ayahs.push(
            <Text
              key={i}
              onPress={hidden ? () => onPeek(i) : undefined}
              suppressHighlighting
              accessibilityElementsHidden={covered}
              style={covered ? { color: 'transparent', backgroundColor: theme.hidden } : undefined}>
              {text}
            </Text>,
            <Text key={`n${i}`} style={{ color: theme.accent }}>
              {` ${END_OF_AYAH}${arDigits(number)} `}
            </Text>
          );
        }
        return (
          <View key={index} style={{ gap: space.s }}>
            {opens && (
              <View style={[styles.surahHeader, { borderColor: theme.accent, backgroundColor: theme.accentSoft }]}>
                <Text style={[styles.surahName, { color: theme.accent }]}>سورة {surah.ar}</Text>
              </View>
            )}
            {opens && surah.basmala > 0 && (
              <Text style={[quran, styles.basmala]}>{verses[g.a0].slice(0, surah.basmala)}</Text>
            )}
            <Text style={[quran, styles.verses]}>{ayahs}</Text>
          </View>
        );
      })}
    </ScrollView>
  );
});

export default function Reader() {
  const theme = useTheme();
  const i18n = useI18n();
  const { t } = i18n;
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{ from?: string; to?: string; ids?: string; start?: string }>();
  const from = clampPage(Number(params.from ?? 1));
  const to = Math.max(from, clampPage(Number(params.to ?? from)));
  const pages = useMemo(() => Array.from({ length: to - from + 1 }, (_, i) => from + i), [from, to]);

  const { portions, today, reviews } = useReview();
  const toggle = useToggleReviewed();
  const ids = useMemo(() => new Set((params.ids ?? '').split(',').filter(Boolean)), [params.ids]);
  const opened = useMemo(() => portions.filter((p) => ids.has(p.id)), [portions, ids]);
  const startPage = Math.min(to, Math.max(from, clampPage(Number(params.start ?? from))));
  const fontScale = useStore((s) => s.fontScale);
  const hideDefault = useStore((s) => s.hideText);
  const setPrefs = useStore((s) => s.set);
  const [hidden, setHidden] = useState(hideDefault);
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [current, setCurrent] = useState(startPage);
  const list = useRef<FlatList<number>>(null);

  useEffect(() => {
    activateKeepAwakeAsync('reader').catch(() => {});
    return () => {
      deactivateKeepAwake('reader').catch(() => {});
    };
  }, []);

  const onPeek = useCallback((i: number) => setRevealed((r) => ({ ...r, [i]: !r[i] })), []);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / width);
    const page = pages[Math.max(0, Math.min(pages.length - 1, index))];
    if (page !== current) setCurrent(page);
  };

  // The button acts on whatever was opened that sits on the page in view.
  const here = opened.filter((p) => p.firstPage <= current && current <= p.lastPage);
  const segsHere = here.flatMap((p) => p.segs);
  const done = segsHere.length > 0 && segsHere.every((i) => (reviews[segKey(meta.segments[i])] ?? '') >= today);
  const nextPage = Math.max(...here.map((p) => p.lastPage), current) + 1;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const surahsHere = [...new Set(segmentsByPage[current].map((i) => meta.segments[i].s))];
  const title = surahsHere.length > 2
    ? `${i18n.surahName(surahsHere[0])} – ${i18n.surahName(surahsHere[surahsHere.length - 1])}`
    : surahsHere.map(i18n.surahName).join(' · ');

  return (
    <View style={{ flex: 1, backgroundColor: theme.page, direction: i18n.rtl ? 'rtl' : 'ltr' }}>
      <View style={[styles.bar, { paddingTop: insets.top + space.s, borderBottomColor: theme.line }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={t.done} hitSlop={12} onPress={close} style={styles.barSide}>
          <Txt variant="bodyBold" color="accent">
            {t.done}
          </Txt>
        </Pressable>
        <View style={styles.barTitle}>
          <Txt variant="bodyBold" center numberOfLines={1}>
            {title}
          </Txt>
          <Txt variant="small" color="textSoft" center>
            {t.page(i18n.n(current))} · {t.juz(i18n.n(juzOfPage(current)))}
          </Txt>
        </View>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: hidden }}
          hitSlop={12}
          onPress={() => {
            setHidden(!hidden);
            setRevealed({});
            setPrefs({ hideText: !hidden });
          }}
          style={[styles.barSide, { alignItems: 'flex-end' }]}>
          <Txt variant="bodyBold" color="accent">
            {hidden ? t.show : t.hide}
          </Txt>
        </Pressable>
      </View>

      {/* The mushaf turns right to left whatever the app language. */}
      <FlatList
        ref={list}
        style={{ flex: 1, direction: 'ltr' }}
        data={pages}
        horizontal
        inverted
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(p) => String(p)}
        initialNumToRender={1}
        maxToRenderPerBatch={2}
        windowSize={3}
        onScroll={onScroll}
        scrollEventThrottle={32}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        initialScrollIndex={startPage - from}
        extraData={[hidden, revealed, theme, fontScale]}
        renderItem={({ item }) => (
          <Page
            page={item}
            width={width}
            theme={theme}
            fontSize={Math.round(25 * fontScale)}
            hidden={hidden}
            revealed={revealed}
            onPeek={onPeek}
          />
        )}
      />

      <View style={[styles.footer, { paddingBottom: insets.bottom + space.m, borderTopColor: theme.line }]}>
        {hidden && (
          <Txt variant="small" color="textSoft" center>
            {t.tapToPeek}
          </Txt>
        )}
        {here.length > 0 && (
          <Button
            kind={done ? 'soft' : 'primary'}
            label={done ? `✓  ${t.reviewed}` : t.markReviewed}
            onPress={() => {
              toggle(segsHere, done);
              if (done) return;
              // Move on to the next page that was opened, or finish.
              if (nextPage <= to) list.current?.scrollToIndex({ index: nextPage - from, animated: true });
              else close();
            }}
          />
        )}
        {pages.length > 1 && (
          <Txt variant="small" color="textFaint" center>
            {i18n.n(current - from + 1)} / {i18n.n(pages.length)}
          </Txt>
        )}
      </View>
    </View>
  );
}

function clampPage(n: number) {
  return Number.isFinite(n) ? Math.max(1, Math.min(604, Math.round(n))) : 1;
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.l,
    paddingBottom: space.s,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  barSide: { width: 72, minHeight: 44, justifyContent: 'center' },
  barTitle: { flex: 1 },
  page: {
    paddingHorizontal: space.xl,
    paddingVertical: space.xl,
    gap: space.l,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  surahHeader: {
    borderWidth: 1,
    borderRadius: radius.s,
    paddingVertical: space.s,
    alignItems: 'center',
  },
  surahName: { fontSize: 20, fontWeight: '700', writingDirection: 'rtl' },
  basmala: { textAlign: 'center', writingDirection: 'rtl' },
  verses: { textAlign: 'justify', writingDirection: 'rtl' },
  footer: {
    paddingHorizontal: space.xl,
    paddingTop: space.m,
    gap: space.s,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
