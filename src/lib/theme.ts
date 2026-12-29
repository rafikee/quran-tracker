import { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';

import type { Status } from './engine';
import { useStore } from './store';

const light = {
  dark: false,
  bg: '#F7F4EC',
  card: '#FFFFFF',
  cardAlt: '#EFEBE0',
  page: '#FBF8F0',
  text: '#1D1C1A',
  textSoft: '#6E6A61',
  textFaint: '#A39E92',
  line: '#E4DFD2',
  accent: '#1F6B52',
  accentSoft: '#DCEBE3',
  // The tick on a row before it is ticked.
  tickFill: '#EAF2EC',
  tickLine: '#B9D3C6',
  // Page squares and the empty part of a ring, which sit on a card.
  chip: '#EFEBE0',
  // The empty part of a ring or a bar, and the chosen option in a row of options.
  track: '#EFEBE0',
  chosen: '#FFFFFF',
  onAccent: '#FFFFFF',
  fresh: '#2F8F68',
  due: '#C98A1B',
  late: '#B4493A',
  new: '#B9B4A8',
  hidden: '#E9E4D6',
  // The framed surah title in the reader.
  banner: '#F1E9D2',
  bannerLine: '#B08D3C',
  bannerText: '#1F6B52',
};

const dark: typeof light = {
  dark: true,
  bg: '#101311',
  card: '#1A1E1B',
  cardAlt: '#232825',
  page: '#141715',
  text: '#F1EEE6',
  textSoft: '#A7A59C',
  textFaint: '#6C6B64',
  line: '#2A2F2B',
  accent: '#5FBF9A',
  accentSoft: '#1D3A30',
  tickFill: '#17251F',
  tickLine: '#345C4C',
  chip: '#2D3430',
  track: '#414A45',
  chosen: '#4A544E',
  onAccent: '#0C1410',
  fresh: '#5FBF9A',
  due: '#E0AC4A',
  late: '#E07A68',
  new: '#55584F',
  hidden: '#262B27',
  banner: '#1F1D15',
  bannerLine: '#8C7535',
  bannerText: '#E7D9AE',
};

export type Theme = typeof light;

/**
 * The reader has a page of its own: warmer paper, softer ink. Only the reader
 * uses it; the rest of the app keeps its colours.
 */
export function readerTheme(t: Theme): Theme {
  return t.dark
    ? {
        ...t,
        bg: '#15140F',
        page: '#15140F',
        card: '#1C1A14',
        cardAlt: '#26241C',
        text: '#EDE6D6',
        textSoft: '#9C9484',
        textFaint: '#6E6858',
        line: '#2C2A20',
        accent: '#6FC7A3',
        hidden: '#2A281F',
      }
    : {
        ...t,
        bg: '#FAF3E1',
        page: '#FAF3E1',
        card: '#FDF8EA',
        cardAlt: '#EFE6CF',
        text: '#2A241C',
        textSoft: '#7A705F',
        textFaint: '#A89F8C',
        line: '#E6DCC2',
        accentSoft: '#E4EAD3',
        hidden: '#EADFC4',
      };
}

/** Lets one screen hand its own colours to everything drawn inside it. */
export const ThemeOverride = createContext<Theme | null>(null);

export function useTheme(): Theme {
  const override = useContext(ThemeOverride);
  const system = useColorScheme();
  const appearance = useStore((s) => s.appearance);
  const scheme = appearance === 'system' ? system : appearance;
  return override ?? (scheme === 'dark' ? dark : light);
}

export const statusColor = (t: Theme, s: Status) => t[s];

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;
export const radius = { s: 10, m: 16, l: 24 } as const;
export const QURAN_FONT = 'AmiriQuran_400Regular';
/** The King Fahd Complex's Hafs typeface, used for the line-by-line mushaf page. */
export const MUSHAF_FONT = 'UthmanicHafs';
