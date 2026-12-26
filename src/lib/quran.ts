import metaJson from '@/data/quran-meta.json';

import type { QuranMeta } from './engine';

export const meta = metaJson as QuranMeta;

// The text is 1.3 MB, so it is only loaded when the reader first opens.
let verses: string[] | null = null;
export function getVerses(): string[] {
  if (!verses) verses = require('@/data/quran-text.json') as string[];
  return verses;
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
