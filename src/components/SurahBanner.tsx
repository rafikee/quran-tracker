import { Text, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

import { QURAN_FONT, type Theme } from '@/lib/theme';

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
      {/* A Quran typeface, so the title reads as part of the page and not as a button. */}
      <Text style={{ color: theme.bannerText, fontFamily: QURAN_FONT, fontSize: fontSize * 1.12, lineHeight: height, writingDirection: 'rtl' }}>سورة {name}</Text>
    </View>
  );
}
