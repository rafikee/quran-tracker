import { NativeTabs } from 'expo-router/native-tabs';
import { I18nManager } from 'react-native';

import { useI18n } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';

/** The system tab bar: Liquid Glass on current iOS, Material on Android. */
export default function AppTabs() {
  const theme = useTheme();
  const { t, rtl } = useI18n();
  const tabs = [
    <NativeTabs.Trigger key="index" name="index">
      <NativeTabs.Trigger.Label>{t.tabToday}</NativeTabs.Trigger.Label>
      <NativeTabs.Trigger.Icon sf={{ default: 'sun.max', selected: 'sun.max.fill' }} md="today" />
    </NativeTabs.Trigger>,
    <NativeTabs.Trigger key="quran" name="quran">
      <NativeTabs.Trigger.Label>{t.tabQuran}</NativeTabs.Trigger.Label>
      <NativeTabs.Trigger.Icon sf={{ default: 'book.closed', selected: 'book.closed.fill' }} md="menu_book" />
    </NativeTabs.Trigger>,
    <NativeTabs.Trigger key="settings" name="settings">
      <NativeTabs.Trigger.Label>{t.tabSettings}</NativeTabs.Trigger.Label>
      <NativeTabs.Trigger.Icon sf={{ default: 'gearshape', selected: 'gearshape.fill' }} md="settings" />
    </NativeTabs.Trigger>,
  ];
  // The system bar only mirrors itself when the whole phone is in a
  // right-to-left language. The app can be in Arabic on an English phone (and
  // the other way round), so put the tabs in reading order ourselves: Today
  // first, which in Arabic means on the right.
  const mirrored = rtl !== I18nManager.isRTL;
  return (
    <NativeTabs
      backgroundColor={theme.bg}
      tintColor={theme.accent}
      indicatorColor={theme.accentSoft}
      labelStyle={{ selected: { color: theme.text } }}>
      {mirrored ? [...tabs].reverse() : tabs}
    </NativeTabs>
  );
}
