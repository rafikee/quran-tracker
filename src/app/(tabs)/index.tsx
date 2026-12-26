import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { UndoToast } from '@/components/Overlays';
import { PageRun } from '@/components/PageRun';
import { PortionRow } from '@/components/PortionRow';
import { Screen, TAB_BAR_SPACE, screenStyles } from '@/components/Screen';
import { Button, Card, Ring, Txt } from '@/components/ui';
import { toBlocks, type Row } from '@/lib/blocks';
import { useReview, useToggleReviewed } from '@/lib/hooks';
import { hijriLabel } from '@/lib/hijri';
import { AR_NATIVE_DIGITS, useI18n } from '@/lib/i18n';
import { openPortion } from '@/lib/nav';
import { space, useTheme } from '@/lib/theme';

export default function Today() {
  const theme = useTheme();
  const i18n = useI18n();
  const { t } = i18n;
  const { plan, portions, today, pages, cycleDays } = useReview();
  const toggle = useToggleReviewed();

  const now = new Date();
  const date = now.toLocaleDateString(
    i18n.lang === 'ar' ? (AR_NATIVE_DIGITS ? 'ar-EG' : 'ar-EG-u-nu-latn') : 'en-US',
    { weekday: 'long', day: 'numeric', month: 'long' }
  );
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

  const left = Math.max(0, plan.plannedPages - plan.donePages);
  const complete = plan.items.length > 0 && plan.items.every((x) => x.done);
  const progress = plan.plannedPages > 0 ? plan.donePages / plan.plannedPages : 0;
  const waiting = plan.items.filter((x) => !x.done);
  const finished = plan.items.filter((x) => x.done);

  const section = (title: string, rows: Row[]) => (
    <View>
      <Txt variant="label" color="textSoft" style={styles.section}>
        {title}
      </Txt>
      <Card style={styles.list}>
        {toBlocks(rows).map((block, i) => (
          <View key={block.key} style={i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.line }}>
            {block.run ? (
              <PageRun rows={block.run} today={today} />
            ) : (
              <PortionRow
                portion={block.row!.portion}
                last={block.row!.last}
                today={today}
                onOpen={() => openPortion(block.row!.portion)}
                onToggle={() => toggle(block.row!.portion.segs, block.row!.last !== null && block.row!.last >= today)}
              />
            )}
          </View>
        ))}
      </Card>
    </View>
  );

  return (
    <Screen>
      <ScrollView contentContainerStyle={[screenStyles.content, { paddingBottom: TAB_BAR_SPACE + 72 }]}>
        <View>
          <Txt variant="label" color="textSoft">
            {date}
          </Txt>
          {hijri && (
            <Txt variant="label" color="textSoft">
              {hijri}
            </Txt>
          )}
          <Txt variant="title" accessibilityRole="header" style={{ marginTop: space.xs }}>
            {t.todayTitle}
          </Txt>
        </View>

        <Card style={styles.hero}>
          <Ring progress={progress}>
            <Txt variant="title" center style={{ fontSize: 30 }}>
              {i18n.n(finished.length)}
              <Txt variant="heading" color="textFaint">
                {' / '}
                {i18n.n(plan.items.length)}
              </Txt>
            </Txt>
          </Ring>
          <View style={styles.heroText}>
            <Txt variant="heading">{complete ? t.complete : t.pagesLeft(i18n.amount(left))}</Txt>
            <Txt variant="small" color="textSoft">
              {complete ? t.completeSub : t.perDay(i18n.amount(plan.dailyPages))}
            </Txt>
            <Txt variant="small" color="textFaint">
              {i18n.amount(pages)}
              {i18n.sep}
              {t.everyDays(i18n.days(cycleDays))}
            </Txt>
          </View>
        </Card>

        {waiting.length > 0 && section(t.upNext, waiting)}
        {finished.length > 0 && section(t.reviewedToday, finished)}

        {complete && <Button kind="soft" label={t.reviewMore} onPress={() => router.push('/quran')} />}
      </ScrollView>
      <UndoToast bottom={TAB_BAR_SPACE} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xxl, gap: space.s },
  hero: { flexDirection: 'row', alignItems: 'center', gap: space.xl, padding: space.xl },
  heroText: { flex: 1, gap: space.xs },
  section: { marginBottom: space.s, marginStart: space.xs },
  list: { paddingVertical: space.xs },
});
