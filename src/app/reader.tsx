import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  FlatList,
  LayoutAnimation,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type TextLayoutEvent,
  type TextStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { MushafPage } from '@/components/MushafPage';
import { SurahBanner } from '@/components/SurahBanner';
import { UndoToast } from '@/components/Overlays';
import { Button, LARGEST_IN_CONTROL, Segmented, Txt } from '@/components/ui';
import { segKey } from '@/lib/engine';
import { useReview, useToggleReviewed } from '@/lib/hooks';
import { arDigits, useI18n } from '@/lib/i18n';
import { getVerses, meta, segmentsByPage } from '@/lib/quran';
import { useStore } from '@/lib/store';
import { QURAN_FONT, ThemeOverride, readerTheme, space, useTheme, type Theme } from '@/lib/theme';

const END_OF_AYAH = '\u06DD';
/** Text sizes for the flowing layout. The mushaf page sets its own size from the screen. */
const SIZES = [0.8, 0.9, 1, 1.1, 1.25, 1.4, 1.6];
/** How long the top bar takes to come or go, and the page with it. */
const BAR_MS = 220;

type PageProps = {
  page: number;
  width: number;
  theme: Theme;
  fontSize: number;
  hidden: boolean;
  revealed: Record<number, boolean>;
  onPeek: (ayah: number) => void;
  /** Segments that were opened for review. Others on the page are left out. */
  active: Set<number> | null;
  onTap: () => void;
};

/**
 * One mushaf page: the verses that sit on that page of the Madani mushaf,
 * set in a flowing column. The text is shown exactly as stored.
 */
const Page = memo(function Page({ page, width, theme, fontSize, hidden, revealed, onPeek, active, onTap }: PageProps) {
  const verses = getVerses();
  const quran = { fontFamily: QURAN_FONT, fontSize, lineHeight: fontSize * 2.15, color: theme.text } as const;
  return (
    <ScrollView style={{ width }} contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
      <Pressable onPress={onTap} style={styles.page} accessible={false}>
      {segmentsByPage[page].filter((index) => !active || active.has(index)).map((index) => {
        const g = meta.segments[index];
        const surah = meta.surahs[g.s - 1];
        const opens = g.a0 === surah.start;
        const ayahs = [];
        // With the text hidden each verse stands on its own, so it can be covered line by line.
        const blocks = [];
        for (let i = g.a0; i <= g.a1; i++) {
          const number = i - surah.start + 1;
          // Verse 1 carries the basmala in the source text. It is shown on its
          // own line above, so skip past it here.
          const text = number === 1 && surah.basmala > 0 ? verses[i].slice(surah.basmala + 1) : verses[i];
          const mark = (
            <Text key={`n${i}`} style={{ color: theme.accent }}>
              {/* A no-break space, so the marker never drops to a line of its own. */}
              {`\u00A0${END_OF_AYAH}${arDigits(number)} `}
            </Text>
          );
          if (hidden) {
            blocks.push(
              <Verse key={i} text={text} mark={mark} covered={!revealed[i]} style={quran} bar={theme.hidden} onPress={() => onPeek(i)} />
            );
          } else {
            ayahs.push(<Text key={i}>{text}</Text>, mark);
          }
        }
        return (
          <View key={index} style={{ gap: space.s }}>
            {opens && (
              <SurahBanner name={surah.ar} width={Math.min(width, 640) - space.xl * 2} height={44} fontSize={20} theme={theme} />
            )}
            {opens && surah.basmala > 0 && (
              <Text style={[quran, styles.basmala]}>{verses[g.a0].slice(0, surah.basmala)}</Text>
            )}
            {hidden ? blocks : <Text style={[quran, styles.verses]}>{ayahs}</Text>}
          </View>
        );
      })}
      </Pressable>
    </ScrollView>
  );
});

type VerseProps = {
  text: string;
  mark: ReactNode;
  covered: boolean;
  style: TextStyle;
  bar: string;
  onPress: () => void;
};

/**
 * One verse while the text is hidden. Covered, it keeps its place and shows a
 * rounded bar for each of its lines, the same as the mushaf page does.
 */
function Verse({ text, mark, covered, style, bar, onPress }: VerseProps) {
  const [lines, setLines] = useState<{ x: number; y: number; width: number; height: number }[]>([]);
  const onTextLayout = (e: TextLayoutEvent) => setLines(e.nativeEvent.lines);
  const thick = (style.fontSize ?? 24) * 1.25;
  return (
    <Pressable onPress={onPress} accessibilityElementsHidden={covered}>
      {covered &&
        lines.map((l, i) => (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: l.x,
              // The Quran typeface sits low in its line, so the bar is dropped to meet it.
              top: l.y + (l.height - thick) / 2 + (style.fontSize ?? 24) * 0.24,
              width: l.width,
              height: thick,
              borderRadius: 8,
              backgroundColor: bar,
            }}
          />
        ))}
      <Text onTextLayout={onTextLayout} style={[style, styles.verse, covered && { color: 'transparent' }]}>
        {text}
        {mark}
      </Text>
    </Pressable>
  );
}

/** A plain cross, to leave the reader. */
function CloseIcon({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22">
      <Path d="M5 5l12 12M17 5L5 17" stroke={color} strokeWidth={2.2} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

/** An eye, struck through while the verses can be hidden, open once they are. */
function EyeIcon({ color, slashed }: { color: string; slashed: boolean }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" stroke={color} strokeWidth={1.8} strokeLinejoin="round" fill="none" />
      <Circle cx={12} cy={12} r={3} stroke={color} strokeWidth={1.8} fill="none" />
      {slashed && <Path d="M4.5 4.5l15 15" stroke={color} strokeWidth={1.8} strokeLinecap="round" fill="none" />}
    </Svg>
  );
}

/** Three sliders: the sign for the reading options, the same in both languages. */
function OptionsIcon({ color }: { color: string }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Path d="M4 7h9M19 7h1M4 17h1M11 17h9" stroke={color} strokeWidth={2} strokeLinecap="round" fill="none" />
      <Circle cx={16} cy={7} r={2.6} stroke={color} strokeWidth={2} fill="none" />
      <Circle cx={8} cy={17} r={2.6} stroke={color} strokeWidth={2} fill="none" />
    </Svg>
  );
}

export default function Reader() {
  const appTheme = useTheme();
  const theme = useMemo(() => readerTheme(appTheme), [appTheme]);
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
  const layout = useStore((s) => s.readerLayout);
  const [options, setOptions] = useState(false);
  // The bar can be tapped away so the page has the whole screen.
  const [bar, setBar] = useState(true);
  // The bar lies over the top of the page area and the page is given the room
  // under it, so showing or hiding it is one change of layout that can be eased.
  // Were the bar in the flow, the page would first jump and only then be re-spaced.
  const [total, setTotal] = useState(0);
  const [chrome, setChrome] = useState(0);
  const [numberHeight, setNumberHeight] = useState(0);
  const [hintHeight, setHintHeight] = useState(0);
  const [barOpacity] = useState(() => new Animated.Value(1));
  const calm = useRef(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((on) => (calm.current = on)).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (on) => (calm.current = on));
    return () => sub.remove();
  }, []);
  const shown = useRef(true);
  const onTap = useCallback(() => {
    const next = !shown.current;
    shown.current = next;
    // With Reduce Motion on, the bar still fades but the page does not travel.
    if (!calm.current) LayoutAnimation.configureNext(LayoutAnimation.create(BAR_MS, 'easeInEaseOut', 'opacity'));
    setBar(next);
  }, []);
  // The bar fades as the page starts to move. Coming back, it waits for the
  // first line to be out from under it.
  useEffect(() => {
    Animated.timing(barOpacity, {
      toValue: bar ? 1 : 0,
      duration: bar ? BAR_MS * 0.75 : BAR_MS * 0.5,
      delay: bar ? BAR_MS * 0.25 : 0,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [bar, barOpacity]);
  const sizeIndex = SIZES.reduce((best, v, i) => (Math.abs(v - fontScale) < Math.abs(SIZES[best] - fontScale) ? i : best), 0);
  const [current, setCurrent] = useState(startPage);
  const list = useRef<FlatList<number>>(null);

  useEffect(() => {
    activateKeepAwakeAsync('reader').catch(() => {});
    return () => {
      deactivateKeepAwake('reader').catch(() => {});
    };
  }, []);

  // The reader can be handed new pages while it is open (a link from the widget, say).
  const range = `${from}-${to}-${startPage}`;
  const [seenRange, setSeenRange] = useState(range);
  if (range !== seenRange) {
    setSeenRange(range);
    setCurrent(startPage);
  }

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

  // What was opened, as segments. A page can also hold the end of the surah
  // before or the start of the one after, which are not part of this review.
  const active = useMemo(() => (opened.length > 0 ? new Set(opened.flatMap((p) => p.segs)) : null), [opened]);
  const onPage = segmentsByPage[current].filter((i) => !active || active.has(i));
  const surahsHere = [...new Set((onPage.length > 0 ? onPage : segmentsByPage[current]).map((i) => meta.segments[i].s))];
  const mark = () => {
    toggle(segsHere, done);
    if (done) return;
    // Move on to the next page that was opened, or finish.
    if (nextPage <= to) list.current?.scrollToIndex({ index: nextPage - from, animated: true });
    else close();
  };
  const hint = bar && hidden;
  const footerBottom = Math.max(insets.bottom - 16, space.s);
  const footer = space.xs + (hint ? hintHeight + 2 : 0) + numberHeight + footerBottom;
  const top = bar ? chrome : insets.top;
  const area = { width, height: Math.max(0, total - footer - top) };
  const ready = total > 0 && chrome > 0 && numberHeight > 0 && hintHeight > 0;
  const title = surahsHere.length > 2
    ? `${i18n.surahName(surahsHere[0])} – ${i18n.surahName(surahsHere[surahsHere.length - 1])}`
    : surahsHere.map(i18n.surahName).join(i18n.sep);

  return (
    <ThemeOverride.Provider value={theme}>
    <View
      style={{ flex: 1, backgroundColor: theme.page, direction: i18n.rtl ? 'rtl' : 'ltr' }}
      onLayout={(e) => setTotal(e.nativeEvent.layout.height)}>
      <Animated.View
        style={[styles.chrome, { opacity: barOpacity }]}
        pointerEvents={bar ? 'auto' : 'none'}
        accessibilityElementsHidden={!bar}
        importantForAccessibility={bar ? 'auto' : 'no-hide-descendants'}
        onLayout={(e) => setChrome(e.nativeEvent.layout.height)}>
      <View style={[styles.bar, { paddingTop: insets.top + space.s, borderBottomColor: theme.line }]}>
        <View style={styles.barStart}>
          <Pressable accessibilityRole="button" accessibilityLabel={t.close} onPress={close} style={styles.barIcon}>
            <CloseIcon color={theme.text} />
          </Pressable>
          <Pressable
            accessibilityRole="switch"
            accessibilityLabel={hidden ? t.show : t.hide}
            accessibilityState={{ checked: hidden }}
            onPress={() => {
              setHidden(!hidden);
              setRevealed({});
              setPrefs({ hideText: !hidden });
            }}
            style={styles.barIcon}>
            <EyeIcon color={theme.text} slashed={!hidden} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.textOptions}
            accessibilityState={{ expanded: options }}
            onPress={() => setOptions(!options)}
            style={styles.barIcon}>
            <OptionsIcon color={theme.text} />
          </Pressable>
        </View>
        <Txt variant="small" color="textSoft" center numberOfLines={1} maxFontSizeMultiplier={LARGEST_IN_CONTROL} style={styles.barTitle}>
          {title}
          {' · '}
          {i18n.n(current)}
        </Txt>
        <View style={styles.barEnd}>
          {here.length > 0 && (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: done }}
              accessibilityLabel={t.markReviewed}
              hitSlop={10}
              onPress={mark}
              style={({ pressed }) => [
                styles.pill,
                { borderColor: done ? theme.accent : theme.dark ? '#4A463A' : '#B9AF98' },
                pressed && { opacity: 0.5 },
              ]}>
              <Svg width={14} height={14} viewBox="0 0 14 14">
                <Circle
                  cx={7}
                  cy={7}
                  r={6.2}
                  stroke={done ? theme.accent : theme.textSoft}
                  strokeWidth={1.2}
                  fill={done ? theme.accent : 'none'}
                />
                {done && (
                  <Path d="M4 7.2l2.1 2.1L10 5.2" stroke={theme.onAccent} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                )}
              </Svg>
              <Txt maxFontSizeMultiplier={LARGEST_IN_CONTROL} style={{ fontSize: 13, fontWeight: '500', color: done ? theme.accent : theme.text }}>{t.reviewed}</Txt>
            </Pressable>
          )}
        </View>
      </View>

      {options && (
        <View style={[styles.options, { backgroundColor: theme.card, borderBottomColor: theme.line }]}>
          <Txt variant="label" color="textSoft">
            {t.layout}
          </Txt>
          <Segmented
            value={layout}
            onChange={(v) => setPrefs({ readerLayout: v })}
            options={[
              { value: 'mushaf', label: t.layoutMushaf },
              { value: 'flow', label: t.layoutFlow },
            ]}
          />
          {layout === 'mushaf' ? (
            <Txt variant="small" color="textSoft">
              {t.layoutMushafHint}
            </Txt>
          ) : (
            <View style={styles.sizeRow}>
              <Txt style={{ flex: 1 }}>{t.textSize}</Txt>
              <Button
                kind="soft"
                label="−"
                accessibilityLabel={t.smaller}
                disabled={sizeIndex === 0}
                onPress={() => setPrefs({ fontScale: SIZES[sizeIndex - 1] })}
                style={styles.sizeButton}
              />
              <Button
                kind="soft"
                label="+"
                accessibilityLabel={t.larger}
                disabled={sizeIndex === SIZES.length - 1}
                onPress={() => setPrefs({ fontScale: SIZES[sizeIndex + 1] })}
                style={styles.sizeButton}
              />
            </View>
          )}
        </View>
      )}
      </Animated.View>
      {/* The mushaf turns right to left whatever the app language. */}
      <View style={{ flex: 1 }}>
        {ready && area.height > 0 && (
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
            extraData={[hidden, revealed, theme, fontScale, layout, area.height, top, active]}
            renderItem={({ item }) => (
              <View style={{ width, paddingTop: top }}>
              {layout === 'mushaf' ? (
                <MushafPage
                  page={item}
                  width={width}
                  height={area.height}
                  theme={theme}
                  hidden={hidden}
                  revealed={revealed}
                  onPeek={onPeek}
                  active={active}
                  onTap={onTap}
                />
              ) : (
                <Page
                  page={item}
                  width={width}
                  theme={theme}
                  fontSize={Math.round(25 * fontScale)}
                  hidden={hidden}
                  revealed={revealed}
                  onPeek={onPeek}
                  active={active}
                  onTap={onTap}
                />
              )}
              </View>
            )}
          />
        )}
      </View>

      {/* All that stays at the bottom: the mushaf page number, small and grey. */}
      <View style={[styles.footer, { paddingBottom: footerBottom }]}>
        {/* Never seen: it is here so the height of the hint is known before the hint is shown. */}
        <Txt
          variant="small"
          center
          numberOfLines={1}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          onLayout={(e) => setHintHeight(e.nativeEvent.layout.height)}
          style={styles.measure}>
          {t.tapToPeek}
        </Txt>
        {hint && (
          <Txt variant="small" color="textSoft" center numberOfLines={1}>
            {t.tapToPeek}
          </Txt>
        )}
        <Txt
          variant="small"
          color="textFaint"
          center
          accessibilityLabel={t.page(i18n.n(current))}
          onLayout={(e) => setNumberHeight(e.nativeEvent.layout.height)}>
          {i18n.n(current)}
        </Txt>
      </View>
      {/* Low enough to sit over the page number, clear of the last line of the page. */}
      <UndoToast bottom={8 - space.l} />
    </View>
    </ThemeOverride.Provider>
  );
}

function clampPage(n: number) {
  return Number.isFinite(n) ? Math.max(1, Math.min(604, Math.round(n))) : 1;
}

const styles = StyleSheet.create({
  chrome: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 1 },
  measure: { position: 'absolute', left: space.xl, right: space.xl, opacity: 0 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    // The icons carry their own side room; the pill does not.
    paddingStart: space.xs,
    paddingEnd: space.l - 2,
    paddingBottom: space.s,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  barStart: { flexDirection: 'row', alignItems: 'center' },
  barIcon: { width: 40, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  barEnd: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', minWidth: 44 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 30,
    paddingHorizontal: 10,
    borderRadius: 15,
    borderWidth: 1.2,
  },
  options: {
    paddingHorizontal: space.xl,
    paddingVertical: space.l,
    gap: space.m,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sizeRow: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  sizeButton: { minHeight: 44, minWidth: 56, paddingHorizontal: space.l },
  barTitle: { flex: 1, paddingHorizontal: space.s },
  page: {
    paddingHorizontal: space.xl,
    paddingVertical: space.xl,
    gap: space.l,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  basmala: { textAlign: 'center', writingDirection: 'rtl' },
  verses: { textAlign: 'justify', writingDirection: 'rtl' },
  verse: { textAlign: 'right', writingDirection: 'rtl' },
  footer: { paddingHorizontal: space.xl, paddingTop: space.xs, gap: 2 },
});
