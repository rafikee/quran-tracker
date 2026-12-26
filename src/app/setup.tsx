import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, CheckCircle, Chevron, Segmented, Txt } from '@/components/ui';
import { segKey, type Mode } from '@/lib/engine';
import { useI18n } from '@/lib/i18n';
import { meta } from '@/lib/quran';
import { useStore } from '@/lib/store';
import { radius, space, useTheme } from '@/lib/theme';

const CYCLES = [5, 7, 10, 15, 30];

// Segment keys and sizes for each juz and each surah, worked out once.
const groups = (() => {
  const juz: { keys: string[]; size: number }[] = Array.from({ length: 31 }, () => ({ keys: [], size: 0 }));
  const surah: { keys: string[]; size: number }[] = Array.from({ length: 115 }, () => ({ keys: [], size: 0 }));
  for (const g of meta.segments) {
    juz[g.j].keys.push(segKey(g));
    juz[g.j].size += g.w;
    surah[g.s].keys.push(segKey(g));
    surah[g.s].size += g.w;
  }
  const page: { keys: string[] }[] = Array.from({ length: 605 }, () => ({ keys: [] }));
  // A page belongs to the juz it opens in.
  const juzPages: number[][] = Array.from({ length: 31 }, () => []);
  for (const g of meta.segments) {
    if (page[g.p].keys.length === 0) juzPages[g.j].push(g.p);
    page[g.p].keys.push(segKey(g));
  }
  return { juz, surah, page, juzPages, all: meta.segments.map(segKey) };
})();

/** Choose what is memorized, how to review it and how often. Also the first-run screen. */
export default function Setup() {
  const theme = useTheme();
  const i18n = useI18n();
  const { t } = i18n;
  const insets = useSafeAreaInsets();
  const memorized = useStore((s) => s.memorized);
  const setMemorized = useStore((s) => s.setMemorized);
  const mode = useStore((s) => s.mode);
  const cycleDays = useStore((s) => s.cycleDays);
  const onboarded = useStore((s) => s.onboarded);
  const set = useStore((s) => s.set);
  const [view, setView] = useState<'juz' | 'surah' | 'page'>('juz');
  // In the page view, the one juz whose pages are showing.
  const [openJuz, setOpenJuz] = useState(0);

  const pages = useMemo(
    () => meta.segments.reduce((n, g) => (memorized[segKey(g)] ? n + g.w : n), 0),
    [memorized]
  );
  const share = (keys: string[]) => keys.filter((k) => memorized[k]).length / keys.length;
  const flip = (keys: string[]) => setMemorized(keys, share(keys) < 1);

  const hint = mode === 'page' ? t.modePageHint : mode === 'surah' ? t.modeSurahHint : t.modeJuzHint;

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, direction: i18n.rtl ? 'rtl' : 'ltr' }}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + space.xl, paddingBottom: 140 }]}>
        <View style={{ gap: space.xs }}>
          <Txt variant="title" accessibilityRole="header">
            {t.setupTitle}
          </Txt>
          <Txt color="textSoft">{t.setupSub}</Txt>
        </View>

        <Segmented
          value={view}
          onChange={setView}
          options={[
            { value: 'juz', label: t.byJuz },
            { value: 'surah', label: t.bySurah },
            { value: 'page', label: t.byPage },
          ]}
        />

        {view === 'juz' ? (
          <View style={styles.grid}>
            {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => {
              const part = share(groups.juz[j].keys);
              const full = part === 1;
              return (
                <Pressable
                  key={j}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: full ? true : part > 0 ? 'mixed' : false }}
                  accessibilityLabel={t.juz(i18n.n(j))}
                  onPress={() => flip(groups.juz[j].keys)}
                  style={({ pressed }) => [
                    styles.cell,
                    {
                      backgroundColor: full ? theme.accent : part > 0 ? theme.accentSoft : theme.card,
                      borderColor: part > 0 ? theme.accent : theme.line,
                      opacity: pressed ? 0.7 : 1,
                    },
                  ]}>
                  <Txt
                    variant="bodyBold"
                    center
                    style={{ color: full ? theme.onAccent : part > 0 ? theme.accent : theme.text }}>
                    {i18n.n(j)}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
        ) : view === 'page' ? (
          <Card style={{ paddingVertical: space.xs }}>
            {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => {
              const list = groups.juzPages[j];
              const picked = list.filter((p) => share(groups.page[p].keys) === 1).length;
              const open = openJuz === j;
              return (
                <View key={j} style={j > 1 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.line }}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: open }}
                    onPress={() => setOpenJuz(open ? 0 : j)}
                    style={styles.surah}>
                    <View style={{ flex: 1 }}>
                      <Txt variant="bodyBold">{t.juz(i18n.n(j))}</Txt>
                      <Txt variant="small" color="textSoft">
                        {t.pages(i18n.n(list[0]), i18n.n(list[list.length - 1]))}
                        {picked > 0 ? `${i18n.sep}${t.selected(i18n.amount(picked))}` : ''}
                      </Txt>
                    </View>
                    <View style={{ transform: [{ rotate: open ? (i18n.rtl ? '-90deg' : '90deg') : '0deg' }] }}>
                      <Chevron color={theme.textFaint} />
                    </View>
                  </Pressable>
                  {open && (
                    <View style={styles.pageGrid}>
                      {list.map((p) => {
                        const part = share(groups.page[p].keys);
                        const full = part === 1;
                        return (
                          <Pressable
                            key={p}
                            accessibilityRole="checkbox"
                            accessibilityState={{ checked: full ? true : part > 0 ? 'mixed' : false }}
                            accessibilityLabel={t.page(i18n.n(p))}
                            onPress={() => flip(groups.page[p].keys)}
                            style={({ pressed }) => [
                              styles.pageCell,
                              {
                                backgroundColor: full ? theme.accent : part > 0 ? theme.accentSoft : theme.cardAlt,
                                opacity: pressed ? 0.7 : 1,
                              },
                            ]}>
                            <Txt
                              variant="small"
                              center
                              style={{ fontWeight: '600', color: full ? theme.onAccent : part > 0 ? theme.accent : theme.text }}>
                              {i18n.n(p)}
                            </Txt>
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                </View>
              );
            })}
          </Card>
        ) : (
          <Card style={{ paddingVertical: space.xs }}>
            {meta.surahs.map((s, i) => {
              const n = i + 1;
              const part = share(groups.surah[n].keys);
              return (
                <Pressable
                  key={n}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: part === 1 ? true : part > 0 ? 'mixed' : false }}
                  onPress={() => flip(groups.surah[n].keys)}
                  style={[styles.surah, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.line }]}>
                  <Txt variant="small" color="textFaint" style={styles.surahNumber}>
                    {i18n.n(n)}
                  </Txt>
                  <View style={{ flex: 1 }}>
                    <Txt variant="bodyBold">{i18n.surahName(n)}</Txt>
                    <Txt variant="small" color="textSoft">
                      {i18n.amount(groups.surah[n].size)}
                    </Txt>
                  </View>
                  <View style={{ opacity: part > 0 && part < 1 ? 0.5 : 1 }}>
                    <CheckCircle on={part > 0} size={26} />
                  </View>
                </Pressable>
              );
            })}
          </Card>
        )}

        <View style={styles.quick}>
          <Button kind="soft" label={t.wholeQuran} onPress={() => setMemorized(groups.all, true)} style={styles.quickButton} />
          <Button kind="plain" label={t.clear} onPress={() => setMemorized(groups.all, false)} style={styles.quickButton} />
        </View>

        <View style={{ gap: space.s }}>
          <Txt variant="label" color="textSoft">
            {t.reviewBy}
          </Txt>
          <Segmented<Mode>
            value={mode}
            onChange={(m) => set({ mode: m })}
            options={[
              { value: 'page', label: t.modePage },
              { value: 'surah', label: t.modeSurah },
              { value: 'juz', label: t.modeJuz },
            ]}
          />
          <Txt variant="small" color="textSoft">
            {hint}
          </Txt>
        </View>

        <View style={{ gap: space.s }}>
          <Txt variant="label" color="textSoft">
            {t.cycle}
          </Txt>
          <Segmented
            value={cycleDays}
            onChange={(d) => set({ cycleDays: d })}
            options={CYCLES.map((d) => ({ value: d, label: i18n.n(d) }))}
          />
          <Txt variant="small" color="textSoft">
            {i18n.days(cycleDays)}
            {pages > 0 ? `${i18n.sep}${t.perDay(i18n.amount(pages / cycleDays))}` : ''}
          </Txt>
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          { backgroundColor: theme.bg, borderTopColor: theme.line, paddingBottom: insets.bottom + space.m },
        ]}>
        <Txt variant="small" color="textSoft" center>
          {t.selected(i18n.amount(pages))}
        </Txt>
        <Button
          label={onboarded ? t.done : t.start}
          disabled={pages === 0}
          onPress={() => {
            set({ onboarded: true });
            if (router.canGoBack()) router.back();
            else router.replace('/');
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: space.xl, gap: space.xl, width: '100%', maxWidth: 640, alignSelf: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  cell: {
    // Six to a row. A fixed height, because aspectRatio and flexGrow together
    // leave the number sitting below the middle on iOS.
    flexBasis: '14%',
    flexGrow: 1,
    height: 48,
    borderRadius: radius.m,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  surah: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 60, paddingVertical: space.s },
  surahNumber: { width: 30 },
  pageGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, paddingBottom: space.l },
  pageCell: { minWidth: 46, height: 44, paddingHorizontal: space.s, borderRadius: radius.s, alignItems: 'center', justifyContent: 'center' },
  quick: { flexDirection: 'row', gap: space.m },
  quickButton: { flex: 1, minHeight: 44 },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space.xl,
    paddingTop: space.m,
    gap: space.s,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
