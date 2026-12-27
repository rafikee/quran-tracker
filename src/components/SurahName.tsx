import { Text } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useI18n } from '@/lib/i18n';
import { meta } from '@/lib/quran';
import { MUSHAF_FONT, useTheme, type Theme } from '@/lib/theme';

import { Txt } from './ui';

type Props = {
  /** The whole title, which may carry more than the name: "البقرة، صفحة 2". */
  name: string;
  /** The surah the title opens with, if it opens with one. */
  surah?: number;
  color?: keyof Theme;
  /** Size of the name in Arabic. The interface font beside it keeps its own size. */
  size?: number;
  bold?: boolean;
};

/**
 * The mushaf face leaves a wide gap between a lam-alef and a noon after it
 * ("الأ نعام"), which reads as two words at this size. Pull the two together.
 */
export function naskh(name: string, size: number) {
  const at = name.search(/ل[اأإآ]ن/);
  if (at < 0) return name;
  return (
    <>
      {name.slice(0, at)}
      <Text style={{ letterSpacing: -size * 0.14 }}>{name.slice(at, at + 2)}</Text>
      {name.slice(at + 2)}
    </>
  );
}

/**
 * A surah's name. In Arabic it is set in the mushaf's naskh, the same face as
 * the verses, and anything after the name stays in the interface font. In
 * English it is plain text.
 */
export function SurahName({ name, surah, color = 'text', size = 25, bold = true }: Props) {
  const { rtl } = useI18n();
  const ar = rtl && surah ? meta.surahs[surah - 1].ar : null;
  if (!ar || !name.startsWith(ar)) {
    return (
      <Txt variant={bold ? 'bodyBold' : 'body'} color={color} numberOfLines={1} style={{ flexShrink: 1 }}>
        {name}
      </Txt>
    );
  }
  return (
    <Txt color={color} numberOfLines={1} style={{ flexShrink: 1, lineHeight: Math.round(size * 1.5) }}>
      <Text style={{ fontFamily: MUSHAF_FONT, fontSize: size, fontWeight: '400' }}>{naskh(ar, size)}</Text>
      {name.slice(ar.length)}
    </Txt>
  );
}

/** An open book: the sign, at the end of a row, that it opens the mushaf. */
export function ReadIcon({ faint = false }: { faint?: boolean }) {
  const theme = useTheme();
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path
        d="M12 7C10.3 5.6 7.6 5 3.5 5v13c4.1 0 6.8.6 8.5 2 1.7-1.4 4.4-2 8.5-2V5c-4.1 0-6.8.6-8.5 2zM12 7v13"
        stroke={faint ? theme.textFaint : theme.accent}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
