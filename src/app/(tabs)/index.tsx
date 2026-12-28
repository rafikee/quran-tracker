import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { UndoToast } from '@/components/Overlays';
import { Screen, TAB_BAR_SPACE, screenStyles } from '@/components/Screen';
import { DoneRow, ReviewRow } from '@/components/ReviewRow';
import { Button, Card, Ring, Tick, Txt } from '@/components/ui';
import { toBlocks, type Block, type Row } from '@/lib/blocks';
import { dayCounts } from '@/lib/engine';
import { useReview } from '@/lib/hooks';
import { hijriLabel } from '@/lib/hijri';
import { useI18n } from '@/lib/i18n';
import { space, useTheme } from '@/lib/theme';

export default function Today() {
  const theme = useTheme();
  const i18n = useI18n();
  const { t } = i18n;
  const { plan, portions, today } = useReview();

  const now = new Date();
  const hijri = hijriLabel(now, i18n.lang, i18n.n);

  if (portions.length === 0) {
    return (
      <Screen>
        <View style={styles.empty}>
          <Ring progress={0} size={96} stroke={9} />
          <Txt variant="heading" center style={{ marginTop: space.xl }}>
            {t.emptyTitle}
          </Txt>
          <Txt color="textSoft" center>
            {t.emptyBody}
          </Txt>
          <Button label={t.choose} onPress={() => router.push('/setup')} style={{ marginTop: space.l, alignSelf: 'stretch' }} />
        </View>
      </Screen>
    );
  }

  const { planned, done: donePages, left, complete } = dayCounts(plan);
  const waiting = plan.items.filter((x) => !x.done);
  const finished = plan.items.filter((x) => x.done);

  // A run of pages under Done that is not all of the surah's pages the person holds.
  const isPartial = (block: Block) =>
    !!block.run &&
    block.run.length < portions.filter((p) => p.kind === 'page' && p.surah === block.run![0].portion.surah).length;

  // A list needs no heading when the card above it already says the same: what is left, or a finished day.
  const section = (title: string | null, rows: Row[], done: boolean) => (
    <View>
      {title && (
        <Txt variant="label" color="textSoft" style={styles.section}>
          {title}
        </Txt>
      )}
      <Card style={styles.list}>
        {toBlocks(rows).map((block, i) => (
          <View key={block.key} style={i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.line }}>
            {done ? <DoneRow block={block} partial={isPartial(block)} /> : <ReviewRow block={block} today={today} />}
          </View>
        ))}
      </Card>
    </View>
  );

  return (
    <Screen>
      <ScrollView contentContainerStyle={[screenStyles.content, { paddingBottom: TAB_BAR_SPACE + 72 }]}>
        <View style={styles.header}>
          <Txt
            variant="title"
            accessibilityRole="header"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            style={{ flex: 1 }}>
            {t.todayTitle}
          </Txt>
          <View style={styles.dates}>
            <Txt variant="small" color="textSoft">
              {i18n.gregorian(now)}
            </Txt>
            {hijri && (
              <Txt variant="small" color="textSoft">
                {hijri}
              </Txt>
            )}
          </View>
        </View>

        {complete ? (
          <Card style={styles.hero}>
            <View style={styles.heroText}>
              <Txt variant="heading">{t.complete}</Txt>
            </View>
            <Ring progress={1} size={52} stroke={7}>
              <Tick color={theme.accent} />
            </Ring>
          </Card>
        ) : (
          // A label and a count, not a sentence. The bar and the bare numbers say how far along the day is.
          <Card style={styles.progress}>
            <View style={styles.counts}>
              <View style={styles.heroText}>
                <Txt variant="label" color="textSoft">
                  {t.upNext}
                </Txt>
                <Txt variant="heading">{i18n.amount(left)}</Txt>
              </View>
              <Txt
                color="textSoft"
                accessibilityLabel={i18n.reviewedOf(donePages, planned)}
                style={styles.fraction}>
                {`${i18n.n(Math.round(donePages))} / ${i18n.n(Math.round(planned))}`}
              </Txt>
            </View>
            <View style={[styles.bar, { backgroundColor: theme.track }]}>
              <View style={[styles.barFill, { backgroundColor: theme.accent, width: `${(donePages / planned) * 100}%` }]} />
            </View>
          </Card>
        )}

        {waiting.length > 0 && section(null, waiting, false)}
        {finished.length > 0 && section(complete ? null : t.reviewedToday, finished, true)}

        {complete && <Button kind="soft" label={t.reviewMore} onPress={() => router.push('/quran')} />}
      </ScrollView>
      <UndoToast bottom={TAB_BAR_SPACE} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl, gap: space.s },
  header: { flexDirection: 'row', alignItems: 'flex-end', gap: space.m },
  dates: { alignItems: 'flex-end', paddingBottom: 4 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: space.l, paddingVertical: space.l, paddingHorizontal: space.xl },
  heroText: { flex: 1, gap: 2 },
  progress: { gap: space.m, paddingVertical: space.l, paddingHorizontal: space.xl },
  counts: { flexDirection: 'row', alignItems: 'flex-end', gap: space.l },
  // Always "done / planned", left to right, in both languages.
  fraction: { fontSize: 15, fontWeight: '600', writingDirection: 'ltr', paddingBottom: 2 },
  bar: { height: 7, borderRadius: 4, overflow: 'hidden', flexDirection: 'row' },
  barFill: { borderRadius: 4 },
  section: { marginBottom: space.s, marginStart: space.xs },
  list: { paddingVertical: space.xs },
});
