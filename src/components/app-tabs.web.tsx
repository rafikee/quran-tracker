import { TabList, TabSlot, TabTrigger, Tabs, type TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useI18n } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';

/** Web stand-in for the system tab bar, used for previews in a browser. */
export default function AppTabs() {
  const theme = useTheme();
  const { t } = useI18n();
  return (
    <Tabs>
      <TabSlot style={{ flex: 1 }} />
      <TabList style={[styles.bar, { backgroundColor: theme.card, borderTopColor: theme.line }]}>
        <TabTrigger name="index" href="/" asChild>
          <TabButton label={t.tabToday} />
        </TabTrigger>
        <TabTrigger name="quran" href="/quran" asChild>
          <TabButton label={t.tabQuran} />
        </TabTrigger>
        <TabTrigger name="settings" href="/settings" asChild>
          <TabButton label={t.tabSettings} />
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'> & { label: string };

function TabButton({ label, isFocused, ...props }: TabButtonProps) {
  const theme = useTheme();
  return (
    <Pressable {...props} style={styles.tab}>
      <View style={[styles.dot, { backgroundColor: isFocused ? theme.accent : 'transparent' }]} />
      <Text style={{ color: isFocused ? theme.accent : theme.textSoft, fontWeight: isFocused ? '700' : '500', fontSize: 13 }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingBottom: 10, paddingTop: 8 },
  tab: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 6 },
  dot: { width: 5, height: 5, borderRadius: 3 },
});
