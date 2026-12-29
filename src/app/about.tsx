import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card, Chevron, Txt } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { PAGE_FONTS_ON } from '@/lib/pageFonts';
import { space, useTheme } from '@/lib/theme';

/** What the app is, and where the Quran text, typeface and page data come from. */
export default function About() {
  const theme = useTheme();
  const i18n = useI18n();
  const { t } = i18n;
  const insets = useSafeAreaInsets();
  const sources = [
    { title: t.sourceText, body: t.sourceTextBody, links: ['https://tanzil.net'] },
    { title: t.sourceFont, body: t.sourceFontBody, links: ['https://fonts.qurancomplex.gov.sa', 'https://github.com/aliftype/amiri'] },
    ...(PAGE_FONTS_ON ? [{ title: t.sourcePageFonts, body: t.sourcePageFontsBody, links: ['https://qurancomplex.gov.sa'] }] : []),
    { title: t.sourcePages, body: t.sourcePagesBody, links: ['https://quran.com', 'https://github.com/quran-center/quran-meta'] },
  ];
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, direction: i18n.rtl ? 'rtl' : 'ltr' }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + space.m,
          paddingBottom: insets.bottom + space.xxl,
          paddingHorizontal: space.xl,
          gap: space.l,
          width: '100%',
          maxWidth: 640,
          alignSelf: 'center',
        }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.tabSettings}
          hitSlop={12}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/settings'))}
          style={{ flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: 44 }}>
          <Chevron color={theme.accent} back />
          <Txt variant="bodyBold" color="accent">
            {t.tabSettings}
          </Txt>
        </Pressable>
        <Txt variant="title" accessibilityRole="header">
          {i18n.rtl ? 'مراجعة' : 'Muraja3a'}
        </Txt>
        <Txt color="textSoft">{t.aboutIntro}</Txt>
        {sources.map((s) => (
          <Card key={s.title} style={{ gap: space.xs }}>
            <Txt variant="bodyBold">{s.title}</Txt>
            <Txt variant="small" color="textSoft">
              {s.body}
            </Txt>
            {s.links.map((link) => (
              <Pressable key={link} accessibilityRole="link" onPress={() => Linking.openURL(link)} hitSlop={6}>
                <Txt variant="small" color="accent">
                  {link.replace('https://', '')}
                </Txt>
              </Pressable>
            ))}
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}
