import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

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
      {/* The same at the top, so a card never ends in a hard line under the clock. */}
      {process.env.EXPO_OS !== 'web' && (
        <Svg pointerEvents="none" style={[styles.fade, { top: insets.top, bottom: undefined }]} width="100%" height={14}>
          <Defs>
            <LinearGradient id="fadeTop" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={theme.bg} stopOpacity={1} />
              <Stop offset="1" stopColor={theme.bg} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#fadeTop)" />
        </Svg>
      )}
      {/* Rows scrolling under the floating tab bar fade into the page instead of showing through it. */}
      {process.env.EXPO_OS !== 'web' && (
        <Svg pointerEvents="none" style={styles.fade} width="100%" height={TAB_BAR_SPACE + 16}>
          <Defs>
            <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={theme.bg} stopOpacity={0} />
              {/* Solid from the top of the tab bar down, so no row shows beside the bar. */}
              <Stop offset="0.3" stopColor={theme.bg} stopOpacity={1} />
              <Stop offset="1" stopColor={theme.bg} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#fade)" />
        </Svg>
      )}
    </View>
  );
}

export const screenStyles = StyleSheet.create({
  content: { paddingHorizontal: space.xl, paddingTop: space.l, gap: space.l },
});

const styles = StyleSheet.create({
  fill: { flex: 1 },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  column: { flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center' },
});
