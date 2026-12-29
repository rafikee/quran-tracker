import { AmiriQuran_400Regular, useFonts } from '@expo-google-fonts/amiri-quran';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Appearance, View } from 'react-native';

import { usePageFontQueue } from '@/lib/hooks';
import { useI18n } from '@/lib/i18n';
import { useKeepInSync } from '@/lib/sync';
import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    AmiriQuran_400Regular,
    UthmanicHafs: require('../../assets/fonts/UthmanicHafs1Ver18.ttf'),
  });
  const hydrated = useStore((s) => s.hydrated);
  const theme = useTheme();
  const appearance = useStore((s) => s.appearance);
  const { rtl } = useI18n();
  const ready = (fontsLoaded || !!fontError) && hydrated;
  useKeepInSync(ready);
  usePageFontQueue(ready);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  // The status bar, the tab bar and the time wheel are drawn by iOS, so it has to be told the choice too.
  useEffect(() => {
    Appearance.setColorScheme?.(appearance === 'system' ? 'unspecified' : appearance);
  }, [appearance]);

  if (!ready) return null;

  const base = theme.dark ? DarkTheme : DefaultTheme;
  const nav = {
    ...base,
    colors: { ...base.colors, background: theme.bg, card: theme.bg, text: theme.text, primary: theme.accent, border: theme.line },
  };

  return (
    <ThemeProvider value={nav}>
      {/* `direction` flips every row for Arabic without restarting the app. */}
      <View style={{ flex: 1, backgroundColor: theme.bg, direction: rtl ? 'rtl' : 'ltr' }}>
        <StatusBar style={theme.dark ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: theme.bg },
            // Each screen tells iOS its status bar colour, or a modal keeps the one it opened with.
            statusBarStyle: theme.dark ? 'light' : 'dark',
          }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="reader" options={{ presentation: 'fullScreenModal', animation: 'fade_from_bottom' }} />
          <Stack.Screen name="setup" options={{ presentation: 'modal' }} />
          <Stack.Screen name="about" />
        </Stack>
      </View>
    </ThemeProvider>
  );
}
