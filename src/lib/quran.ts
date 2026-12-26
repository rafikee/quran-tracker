import metaJson from '@/data/quran-meta.json';

import type { QuranMeta } from './engine';

export const meta = metaJson as QuranMeta;

// The text is 1.3 MB, so it is only loaded when the reader first opens.
let verses: string[] | null = null;
export function getVerses(): string[] {
  if (!verses) verses = require('@/data/quran-text.json') as string[];
  return verses;
}

/** One printed line: a surah heading, a basmala, or words with the verse each group belongs to. */
export type MushafLine =
  | ['s', number]
  | ['b']
  | ['t', number, number, ...[number, string][]];
export type Mushaf = { basmala: string; basmalaWidth: number; pages: (MushafLine[] | null)[] };

// The Madinah mushaf line by line (1.7 MB), also loaded only when first needed.
let mushaf: Mushaf | null = null;
export function getMushaf(): Mushaf {
  if (!mushaf) mushaf = require('@/data/mushaf-lines.json') as Mushaf;
  return mushaf;
}

/** Segment indexes on each page (index 1 to 604). */
export const segmentsByPage: number[][] = (() => {
  const pages: number[][] = Array.from({ length: 605 }, () => []);
  meta.segments.forEach((g, i) => pages[g.p].push(i));
  return pages;
})();

export function juzOfPage(page: number): number {
  const first = segmentsByPage[page][0];
  return meta.segments[first].j;
}
