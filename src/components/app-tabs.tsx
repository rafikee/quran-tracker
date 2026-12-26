import { NativeTabs } from 'expo-router/native-tabs';

import { useI18n } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';

/** The system tab bar: Liquid Glass on current iOS, Material on Android. */
export default function AppTabs() {
  const theme = useTheme();
  const { t } = useI18n();
  return (
    <NativeTabs
      backgroundColor={theme.bg}
      tintColor={theme.accent}
      indicatorColor={theme.accentSoft}
      labelStyle={{ selected: { color: theme.text } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{t.tabToday}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'sun.max', selected: 'sun.max.fill' }} md="today" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="quran">
        <NativeTabs.Trigger.Label>{t.tabQuran}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'book.closed', selected: 'book.closed.fill' }} md="menu_book" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Label>{t.tabSettings}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'gearshape', selected: 'gearshape.fill' }} md="settings" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
