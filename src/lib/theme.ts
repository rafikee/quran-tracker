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
  onAccent: '#FFFFFF',
  fresh: '#2F8F68',
  due: '#C98A1B',
  late: '#B4493A',
  new: '#B9B4A8',
  hidden: '#E9E4D6',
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
  onAccent: '#0C1410',
  fresh: '#5FBF9A',
  due: '#E0AC4A',
  late: '#E07A68',
  new: '#55584F',
  hidden: '#262B27',
};

export type Theme = typeof light;

export function useTheme(): Theme {
  const system = useColorScheme();
  const appearance = useStore((s) => s.appearance);
  const scheme = appearance === 'system' ? system : appearance;
  return scheme === 'dark' ? dark : light;
}

export const statusColor = (t: Theme, s: Status) => t[s];

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;
export const radius = { s: 10, m: 16, l: 24 } as const;
export const QURAN_FONT = 'AmiriQuran_400Regular';
/** The King Fahd Complex's Hafs typeface, used for the line-by-line mushaf page. */
export const MUSHAF_FONT = 'UthmanicHafs';
