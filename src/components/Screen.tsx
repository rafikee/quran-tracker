import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { space, useTheme } from '@/lib/theme';

/** Room to leave at the bottom of a tab screen so the tab bar never covers content. */
export const TAB_BAR_SPACE = process.env.EXPO_OS === 'web' ? 16 : 96;

/** Page background with the top safe area, and content kept to a readable width. */
export function Screen({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.fill, { backgroundColor: theme.bg, paddingTop: insets.top }]}>
      <View style={styles.column}>{children}</View>
    </View>
  );
}

export const screenStyles = StyleSheet.create({
  content: { paddingHorizontal: space.xl, paddingTop: space.l, gap: space.l },
});

const styles = StyleSheet.create({
  fill: { flex: 1 },
  column: { flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center' },
});
