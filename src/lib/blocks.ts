import type { Portion } from './engine';

export type Row = { portion: Portion; last: string | null };

/**
 * A run is a stretch of pages from one surah, shown as one card of page
 * numbers instead of a long list of rows.
 */
export type Block = { key: string; run: Row[] | null; row: Row | null };

export function toBlocks(rows: Row[]): Block[] {
  const blocks: Block[] = [];
  for (const row of rows) {
    const prev = blocks[blocks.length - 1];
    if (row.portion.kind === 'page') {
      const tail = prev?.run?.[prev.run.length - 1];
      if (tail && tail.portion.surah === row.portion.surah && tail.portion.lastPage + 1 === row.portion.firstPage) {
        prev.run!.push(row);
      } else {
        blocks.push({ key: row.portion.id, run: [row], row: null });
      }
    } else {
      blocks.push({ key: row.portion.id, run: null, row });
    }
  }
  return blocks;
}
