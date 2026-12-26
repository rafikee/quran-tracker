import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';

import { Screen, TAB_BAR_SPACE, screenStyles } from '@/components/Screen';
import { Card, Chevron, Segmented, Txt } from '@/components/ui';
import type { Mode } from '@/lib/engine';
import { useReview } from '@/lib/hooks';
import { useI18n } from '@/lib/i18n';
import { useStore, type Appearance, type Language } from '@/lib/store';
import { applyReminder } from '@/lib/sync';
import { space, useTheme } from '@/lib/theme';

const CYCLES = [5, 7, 10, 15, 30];
const HOURS = [5, 7, 13, 17, 20, 22];

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: space.s }}>
      <Txt variant="label" color="textSoft" style={{ marginStart: space.xs }}>
        {title}
      </Txt>
      {children}
    </View>
  );
}

export default function Settings() {
  const theme = useTheme();
  const i18n = useI18n();
  const { t } = i18n;
  const { pages, cycleDays, mode } = useReview();
  const language = useStore((s) => s.language);
  const appearance = useStore((s) => s.appearance);
  const reminder = useStore((s) => s.reminder);
  const fontScale = useStore((s) => s.fontScale);
  const set = useStore((s) => s.set);
  const reset = useStore((s) => s.reset);
  const [denied, setDenied] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const changeReminder = async (next: typeof reminder) => {
    set({ reminder: next });
    const ok = await applyReminder(true);
    setDenied(!ok);
    if (!ok) set({ reminder: { ...next, on: false } });
  };

  const hourLabel = (h: number) =>
    new Date(2000, 0, 1, h).toLocaleTimeString(i18n.lang === 'ar' ? 'ar-EG' : 'en-US', { hour: 'numeric' });

  const hint = mode === 'page' ? t.modePageHint : mode === 'surah' ? t.modeSurahHint : t.modeJuzHint;

  return (
    <Screen>
      <ScrollView contentContainerStyle={[screenStyles.content, { gap: space.xl, paddingBottom: TAB_BAR_SPACE + 24 }]}>
        <Txt variant="title" accessibilityRole="header">
          {t.tabSettings}
        </Txt>

        <Group title={t.memorized}>
          <Card style={styles.rowCard}>
            <Pressable accessibilityRole="button" onPress={() => router.push('/setup')} style={styles.row}>
              <View style={{ flex: 1 }}>
                <Txt variant="bodyBold">{pages > 0 ? i18n.amount(pages) : t.choose}</Txt>
                {pages > 0 && (
                  <Txt variant="small" color="textSoft">
                    {t.aboutPerDay(i18n.amount(pages / cycleDays))}
                  </Txt>
                )}
              </View>
              <Chevron color={theme.textFaint} />
            </Pressable>
          </Card>
        </Group>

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
          <Txt variant="small" color="textSoft">
            {hint}
          </Txt>
        </Group>

        <Group title={`${t.cycle} ${i18n.days(cycleDays)}`}>
          <Segmented
            value={cycleDays}
            onChange={(d) => set({ cycleDays: d })}
            options={CYCLES.map((d) => ({ value: d, label: i18n.n(d) }))}
          />
        </Group>

        <Group title={t.reminder}>
          <Card style={styles.rowCard}>
            <View style={styles.row}>
              <Txt style={{ flex: 1 }}>{t.reminder}</Txt>
              {/* Wrapped, because a bare Switch sits at the top of the row on iOS 26. */}
              <View style={styles.switch}>
                <Switch
                  value={reminder.on}
                  onValueChange={(on) => changeReminder({ ...reminder, on })}
                  trackColor={{ true: theme.accent }}
                  accessibilityLabel={t.reminder}
                />
              </View>
            </View>
          </Card>
          {reminder.on && (
            <Segmented
              value={reminder.hour}
              onChange={(hour) => changeReminder({ ...reminder, hour, minute: 0 })}
              options={HOURS.map((h) => ({ value: h, label: hourLabel(h) }))}
            />
          )}
          {denied && (
            <Txt variant="small" color="late">
              {t.reminderDenied}
            </Txt>
          )}
        </Group>

        <Group title={t.textSize}>
          <Segmented
            value={fontScale}
            onChange={(s) => set({ fontScale: s })}
            options={[
              { value: 0.85, label: 'ع' },
              { value: 1, label: 'عـ' },
              { value: 1.2, label: 'عــ' },
              { value: 1.4, label: 'عـــ' },
            ]}
          />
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

        <Card style={styles.rowCard}>
          <Pressable accessibilityRole="button" onPress={() => router.push('/about')} style={styles.row}>
            <Txt style={{ flex: 1 }}>{t.about}</Txt>
            <Chevron color={theme.textFaint} />
          </Pressable>
        </Card>

        <View style={{ gap: space.xs, paddingHorizontal: space.xs }}>
          <Txt variant="label" color="textSoft">
            {t.comingTitle}
          </Txt>
          <Txt variant="small" color="textSoft">
            {t.comingBody}
          </Txt>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            if (!confirmReset) return setConfirmReset(true);
            reset();
            setConfirmReset(false);
          }}
          style={{ paddingVertical: space.m }}>
          <Txt center color="late">
            {confirmReset ? t.resetConfirm : t.resetAll}
          </Txt>
        </Pressable>

        <Txt variant="small" color="textFaint" center>
          Muraja3a · {t.version} {Constants.expoConfig?.version ?? ''}
        </Txt>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowCard: { paddingVertical: 0 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 58, gap: space.m },
  switch: { alignSelf: 'center', justifyContent: 'center' },
});
