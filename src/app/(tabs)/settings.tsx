import DateTimePicker from '@expo/ui/community/datetime-picker';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { I18nManager, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';

import { ConfirmDialog } from '@/components/Overlays';
import { Screen, TAB_BAR_SPACE, screenStyles } from '@/components/Screen';
import { Card, Chevron, Segmented, Txt } from '@/components/ui';
import type { Mode } from '@/lib/engine';
import { useReview } from '@/lib/hooks';
import { AR_NATIVE_DIGITS, useI18n } from '@/lib/i18n';
import { PAGE_COUNT, PAGE_FONTS_ON, freePageFontSpace, usePageFontUsage, wholeMushafBytes } from '@/lib/pageFonts';
import { useStore, type Appearance, type Language } from '@/lib/store';
import { applyReminder } from '@/lib/sync';
import { space, useTheme } from '@/lib/theme';

const CYCLES = [5, 7, 10, 15, 30];
// The web has no time wheel, so it keeps a short list of hours.
const HOURS = [5, 7, 13, 17, 20, 22];

/** A heading and the controls under it. Each child sets its own distance from the one above. */
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View>
      <Txt variant="label" color="textSoft" style={styles.heading}>
        {title}
      </Txt>
      {children}
    </View>
  );
}

/** The note under a control: close to it, and in line with the heading above. */
function Hint({ children, color = 'textSoft' }: { children: ReactNode; color?: 'textSoft' | 'late' }) {
  return (
    <Txt color={color} style={styles.hint}>
      {children}
    </Txt>
  );
}

export default function Settings() {
  const theme = useTheme();
  const i18n = useI18n();
  const { t } = i18n;
  const { cycleDays, mode, pages } = useReview();
  const language = useStore((s) => s.language);
  const appearance = useStore((s) => s.appearance);
  const reminder = useStore((s) => s.reminder);
  const groupShort = useStore((s) => s.groupShort);
  const set = useStore((s) => s.set);
  const reset = useStore((s) => s.reset);
  const [denied, setDenied] = useState(false);
  const [picking, setPicking] = useState(false);
  const [erasing, setErasing] = useState(false);
  const [freeing, setFreeing] = useState(false);
  const pageFonts = useStore((s) => s.pageFonts);
  const usage = usePageFontUsage();
  // Whole megabytes, with one decimal while the number is small enough for it to matter.
  const mb = (bytes: number) =>
    bytes > 0 && bytes < 9.95e6 ? (bytes / 1e6).toFixed(1) : i18n.n(Math.round(bytes / 1e6));

  const changeReminder = async (next: typeof reminder) => {
    set({ reminder: next });
    const ok = await applyReminder(true);
    setDenied(!ok);
    if (!ok) set({ reminder: { ...next, on: false } });
  };

  const locale = i18n.lang === 'ar' ? (AR_NATIVE_DIGITS ? 'ar-EG' : 'ar-EG-u-nu-latn') : 'en-US';
  const at = (h: number, m: number) => new Date(2000, 0, 1, h, m);
  // The numbering-system tag is not always honoured, so the digits are also mapped by hand.
  const digits = (text: string) =>
    AR_NATIVE_DIGITS ? text : text.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  const hourLabel = (h: number) => digits(at(h, 0).toLocaleTimeString(locale, { hour: 'numeric' }));
  // Written out by hand: "8:00 PM", and in Arabic "8:00 م".
  const half = reminder.hour < 12 ? (i18n.lang === 'ar' ? 'ص' : 'AM') : i18n.lang === 'ar' ? 'م' : 'PM';
  const timeLabel = `${i18n.n(reminder.hour % 12 || 12)}:${String(reminder.minute).padStart(2, '0')} ${half}`;
  const setTime = (d?: Date) => d && changeReminder({ ...reminder, hour: d.getHours(), minute: d.getMinutes() });

  const hint = mode === 'page' ? t.modePageHint : mode === 'surah' ? t.modeSurahHint : t.modeJuzHint;

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={[screenStyles.content, { gap: space.xxl - 2, paddingBottom: TAB_BAR_SPACE + 24 }]}>
        <Txt variant="title" accessibilityRole="header">
          {t.tabSettings}
        </Txt>

        <Group title={t.reviewBy}>
          <Segmented<Mode>
            value={mode}
            onChange={(m) => set({ mode: m })}
            options={[
              { value: 'page', label: t.modePage },
              { value: 'surah', label: t.modeSurah },
              { value: 'juz', label: t.modeJuz },
            ]}
          />
          <Hint>{hint}</Hint>
          {mode !== 'juz' && (
            <Card style={[styles.rowCard, styles.next]}>
              <View style={[styles.row, styles.tall]}>
                {/* The note lives in the card, under the label it explains. */}
                <View style={styles.labelled}>
                  <Txt>{t.groupShort}</Txt>
                  <Txt color="textSoft" style={styles.sub}>
                    {t.groupShortHint}
                  </Txt>
                </View>
                <View style={[styles.switch, i18n.rtl !== I18nManager.isRTL && { transform: [{ scaleX: -1 }] }]}>
                  <Switch
                    value={groupShort}
                    onValueChange={(on) => set({ groupShort: on })}
                    trackColor={{ true: theme.accent }}
                    accessibilityLabel={t.groupShort}
                  />
                </View>
              </View>
            </Card>
          )}
        </Group>

        <Group title={`${t.cycle} ${i18n.days(cycleDays)}`}>
          <Segmented
            value={cycleDays}
            onChange={(d) => set({ cycleDays: d })}
            options={CYCLES.map((d) => ({ value: d, label: i18n.n(d) }))}
          />
          {pages > 0 && mode === 'page' && <Hint>{t.perDay(i18n.amount(pages / cycleDays))}</Hint>}
        </Group>

        <Group title={t.reminder}>
          <Card style={styles.rowCard}>
            <View style={styles.row}>
              <Txt style={{ flex: 1 }}>{t.reminderOn}</Txt>
              {/* Wrapped, because a bare Switch sits at the top of the row on iOS 26. */}
              <View style={[styles.switch, i18n.rtl !== I18nManager.isRTL && { transform: [{ scaleX: -1 }] }]}>
                <Switch
                  value={reminder.on}
                  onValueChange={(on) => changeReminder({ ...reminder, on })}
                  trackColor={{ true: theme.accent }}
                  accessibilityLabel={t.reminder}
                />
              </View>
            </View>
            {reminder.on && process.env.EXPO_OS !== 'web' && (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${t.reminderAt}, ${timeLabel}`}
                  onPress={() => setPicking(!picking)}
                  style={[styles.row, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.line }]}>
                  <Txt style={{ flex: 1 }}>{t.reminderAt}</Txt>
                  <Txt variant="bodyBold" color="accent">
                    {timeLabel}
                  </Txt>
                </Pressable>
                {/* A wheel in the card on iOS, the system clock dialog on Android. */}
                {picking && (
                  <DateTimePicker
                    mode="time"
                    display="spinner"
                    presentation={process.env.EXPO_OS === 'android' ? 'dialog' : 'inline'}
                    value={at(reminder.hour, reminder.minute)}
                    onValueChange={(_, d) => {
                      setTime(d);
                      if (process.env.EXPO_OS === 'android') setPicking(false);
                    }}
                    onDismiss={() => setPicking(false)}
                    locale={i18n.lang === 'ar' ? (AR_NATIVE_DIGITS ? 'ar_EG' : 'ar_AE') : 'en_US'}
                    themeVariant={theme.dark ? 'dark' : 'light'}
                    accentColor={theme.accent}
                    style={{ alignSelf: 'stretch', height: 190, direction: 'ltr' }}
                  />
                )}
              </>
            )}
          </Card>
          {reminder.on && process.env.EXPO_OS === 'web' && (
            <View style={styles.next}>
              <Segmented
                value={reminder.hour}
                onChange={(hour) => changeReminder({ ...reminder, hour, minute: 0 })}
                options={HOURS.map((h) => ({ value: h, label: hourLabel(h) }))}
              />
            </View>
          )}
          {denied && <Hint color="late">{t.reminderDenied}</Hint>}
        </Group>

        <Group title={t.language}>
          <Segmented<Language>
            value={language}
            onChange={(l) => set({ language: l })}
            options={[
              { value: 'system', label: t.system },
              { value: 'en', label: 'English' },
              { value: 'ar', label: 'العربية' },
            ]}
          />
        </Group>

        <Group title={t.appearance}>
          <Segmented<Appearance>
            value={appearance}
            onChange={(a) => set({ appearance: a })}
            options={[
              { value: 'system', label: t.system },
              { value: 'light', label: t.light },
              { value: 'dark', label: t.dark },
            ]}
          />
        </Group>

        {PAGE_FONTS_ON && (
          <Group title={t.fontsTitle}>
            <Card style={styles.rowCard}>
              {/* With every page in, one line says so, and the size is all that is left to tell. */}
              <View style={styles.row}>
                {/* When the two do not fit side by side, the count wraps. The label is never broken inside a word. */}
                <Txt style={{ flexGrow: 1 }}>{usage.pages === PAGE_COUNT ? t.fontsAllDone : t.fontsDownloaded}</Txt>
                <Txt color="textSoft" style={{ flexShrink: 1 }}>
                  {usage.pages === PAGE_COUNT
                    ? t.fontsSize(mb(usage.bytes))
                    : t.fontsCount(i18n.n(usage.pages), mb(usage.bytes))}
                </Txt>
              </View>
              {usage.pages === PAGE_COUNT ? null : pageFonts === 'all' ? (
                <View style={[styles.row, styles.divided, { borderTopColor: theme.line }]}>
                  <Txt color="textSoft">{t.fontsAllBusy}</Txt>
                </View>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => set({ pageFonts: 'all' })}
                  style={[styles.row, styles.divided, { borderTopColor: theme.line }]}>
                  <Txt color="accent" style={{ flex: 1 }}>
                    {t.fontsAll}
                  </Txt>
                  <Txt color="textSoft">{t.fontsSize(mb(wholeMushafBytes()))}</Txt>
                </Pressable>
              )}
              {usage.pages > 0 && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setFreeing(true)}
                  style={[styles.row, styles.divided, { borderTopColor: theme.line }]}>
                  <Txt color="accent">{t.fontsFree}</Txt>
                </Pressable>
              )}
            </Card>
            <Hint>{t.fontsHint}</Hint>
          </Group>
        )}

        <Card style={styles.rowCard}>
          <Pressable accessibilityRole="button" onPress={() => router.push('/about')} style={styles.row}>
            <Txt style={{ flex: 1 }}>{t.about}</Txt>
            <Chevron color={theme.textFaint} />
          </Pressable>
        </Card>

        <Pressable accessibilityRole="button" onPress={() => setErasing(true)} style={{ paddingVertical: space.m }}>
          <Txt center color="late">
            {t.resetAll}
          </Txt>
        </Pressable>

        <Txt variant="small" color="textFaint" center>
          {i18n.rtl ? 'مراجعة' : 'Muraja3a'} · {t.version} {Constants.expoConfig?.version ?? ''}
        </Txt>
      </ScrollView>
      <ConfirmDialog
        visible={erasing}
        title={t.eraseTitle}
        body={t.eraseBody}
        confirm={t.erase}
        onConfirm={reset}
        onClose={() => setErasing(false)}
      />
      <ConfirmDialog
        visible={freeing}
        title={t.fontsFreeTitle}
        body={t.fontsFreeBody}
        confirm={t.fontsFreeConfirm}
        destructive={false}
        onConfirm={() => {
          set({ pageFonts: 'onOpen' });
          freePageFontSpace();
        }}
        onClose={() => setFreeing(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { marginHorizontal: space.l, marginBottom: space.s },
  hint: { fontSize: 13, lineHeight: 18, marginTop: 7, marginHorizontal: space.l },
  // A second control in the same section, clear of the note above it.
  next: { marginTop: 18 },
  rowCard: { paddingVertical: 0 },
  tall: { paddingVertical: 13 },
  labelled: { flex: 1, gap: 3 },
  sub: { fontSize: 13, lineHeight: 18 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 58, gap: space.m },
  divided: { borderTopWidth: StyleSheet.hairlineWidth },
  switch: { alignSelf: 'center', justifyContent: 'center' },
});
