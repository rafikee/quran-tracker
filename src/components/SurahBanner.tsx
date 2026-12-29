import { Text, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

import { MUSHAF_FONT, type Theme } from '@/lib/theme';

type Props = { name: string; width: number; height: number; fontSize: number; theme: Theme };

/**
 * The title of a surah where it opens: a long frame with pointed ends and a
 * double outline, in the manner of a printed mushaf.
 */
export function SurahBanner({ name, width, height, fontSize, theme }: Props) {
  const frame = (inset: number) => {
    const point = height * 0.42;
    const h = height - inset;
    return [
      [inset * 1.6, height / 2],
      [point + inset * 0.6, inset],
      [width - point - inset * 0.6, inset],
      [width - inset * 1.6, height / 2],
      [width - point - inset * 0.6, h],
      [point + inset * 0.6, h],
    ]
      .map((p) => p.join(','))
      .join(' ');
  };
  return (
    <View style={{ width, height, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={width} height={height} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Polygon points={frame(0.75)} fill={theme.banner} stroke={theme.bannerLine} strokeWidth={1.3} />
        <Polygon points={frame(4)} fill="none" stroke={theme.bannerLine} strokeWidth={0.6} />
      </Svg>
      {/* The mushaf's own naskh, the same face as the verses, in the app's green. */}
      {/* Sized to its frame, so the phone's text size setting is not applied. */}
      <Text allowFontScaling={false} style={{ color: theme.accent, fontFamily: MUSHAF_FONT, fontSize: fontSize * 1.05, lineHeight: height, writingDirection: 'rtl' }}>سورة {name}</Text>
    </View>
  );
}
