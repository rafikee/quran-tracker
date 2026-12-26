import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import {
  buildPortions,
  dayString,
  daysBetween,
  lastReviewed,
  planToday,
  segKey,
  statusOf,
  totalPages,
  type QuranMeta,
} from '../src/lib/engine.ts';

const meta: QuranMeta = JSON.parse(
  readFileSync(new URL('../src/data/quran-meta.json', import.meta.url), 'utf8')
);
const verses: string[] = JSON.parse(
  readFileSync(new URL('../src/data/quran-text.json', import.meta.url), 'utf8')
);

const everything = Object.fromEntries(meta.segments.map((g) => [segKey(g), true]));
const juz = (...n: number[]) =>
  Object.fromEntries(meta.segments.filter((g) => n.includes(g.j)).map((g) => [segKey(g), true]));

test('data: 6236 verses, 604 pages, segments cover every verse once', () => {
  assert.equal(verses.length, 6236);
  assert.equal(meta.pageStarts.length, 604);
  let next = 0;
  for (const g of meta.segments) {
    assert.equal(g.a0, next);
    next = g.a1 + 1;
  }
  assert.equal(next, 6236);
  assert.ok(Math.abs(meta.segments.reduce((n, g) => n + g.w, 0) - 604) < 0.5);
  assert.equal(new Set(meta.segments.map(segKey)).size, meta.segments.length);
});

test('data: known verses and boundaries', () => {
  assert.equal(meta.surahs[1].start, 7);
  // Ayat al-Kursi is on page 42, juz 3.
  const kursi = meta.surahs[1].start + 254;
  const seg = meta.segments.find((g) => g.a0 <= kursi && kursi <= g.a1)!;
  assert.equal(seg.p, 42);
  assert.equal(seg.j, 3);
  assert.equal(meta.surahs[8].basmala, 0);
  assert.equal(meta.surahs[0].basmala, 0);
  assert.ok(meta.surahs[1].basmala > 0);
});

test('portions: three ways of grouping the same segments', () => {
  const byJuz = buildPortions(meta, everything, 'juz');
  const bySurah = buildPortions(meta, everything, 'surah');
  const byPage = buildPortions(meta, everything, 'page');
  assert.equal(byJuz.length, 30);
  assert.equal(bySurah.length, 114);
  for (const list of [byJuz, bySurah, byPage]) {
    assert.ok(Math.abs(totalPages(list) - 604) < 0.5);
    assert.equal(list.reduce((n, p) => n + p.segs.length, 0), meta.segments.length);
  }
  // Al-Baqarah goes page by page, Al-Ikhlas stays whole.
  assert.equal(byPage.filter((p) => p.surah === 2).length, 48);
  assert.ok(byPage.filter((p) => p.surah === 2).every((p) => p.kind === 'page'));
  const ikhlas = byPage.filter((p) => p.surah === 112);
  assert.equal(ikhlas.length, 1);
  assert.equal(ikhlas[0].kind, 'surah');
});

test('marking a juz reviewed also updates its surahs and pages', () => {
  const mem = juz(30);
  const reviews: Record<string, string> = {};
  const j30 = buildPortions(meta, mem, 'juz')[0];
  for (const i of j30.segs) reviews[segKey(meta.segments[i])] = '2026-12-26';
  for (const mode of ['surah', 'page'] as const) {
    for (const p of buildPortions(meta, mem, mode)) {
      assert.equal(lastReviewed(meta, p, reviews), '2026-12-26');
    }
  }
});

test('a portion is as old as its oldest part', () => {
  const mem = juz(1);
  const baqarah = buildPortions(meta, mem, 'surah').find((p) => p.surah === 2)!;
  const reviews: Record<string, string> = {};
  for (const i of baqarah.segs) reviews[segKey(meta.segments[i])] = '2026-12-20';
  assert.equal(lastReviewed(meta, baqarah, reviews), '2026-12-20');
  reviews[segKey(meta.segments[baqarah.segs[3]])] = '2026-12-01';
  assert.equal(lastReviewed(meta, baqarah, reviews), '2026-12-01');
  delete reviews[segKey(meta.segments[baqarah.segs[3]])];
  assert.equal(lastReviewed(meta, baqarah, reviews), null);
});

test('status follows the cycle', () => {
  assert.equal(statusOf(null, '2026-12-26', 7), 'new');
  assert.equal(statusOf('2026-12-26', '2026-12-26', 7), 'fresh');
  assert.equal(statusOf('2026-12-19', '2026-12-26', 7), 'fresh');
  assert.equal(statusOf('2026-12-18', '2026-12-26', 7), 'due');
  assert.equal(statusOf('2026-12-12', '2026-12-26', 7), 'due');
  assert.equal(statusOf('2026-12-11', '2026-12-26', 7), 'late');
  assert.equal(daysBetween('2026-12-31', '2027-01-01', ), 1);
  assert.equal(dayString(new Date(2026, 0, 5)), '2026-01-05');
});

test('plan: a week of daily review covers everything once', () => {
  const mem = juz(1, 2, 3, 4, 5);
  const portions = buildPortions(meta, mem, 'page');
  const reviews: Record<string, string> = {};
  const seen = new Set<string>();
  for (let day = 1; day <= 7; day++) {
    const today = `2026-12-${String(day).padStart(2, '0')}`;
    const plan = planToday(meta, portions, reviews, today, 7);
    assert.ok(plan.items.length > 0);
    assert.ok(Math.abs(plan.plannedPages - plan.dailyPages) <= 1, `day ${day}`);
    for (const item of plan.items) {
      assert.equal(item.done, false);
      assert.ok(!seen.has(item.portion.id), 'nothing repeats inside one cycle');
      seen.add(item.portion.id);
      for (const i of item.portion.segs) reviews[segKey(meta.segments[i])] = today;
    }
    const after = planToday(meta, portions, reviews, today, 7);
    assert.ok(after.items.every((x) => x.done), 'the list stays the same once done');
    assert.equal(after.items.length, plan.items.length);
  }
  assert.ok(seen.size >= portions.length - 3);
  // Day 8 starts over from the beginning.
  const again = planToday(meta, portions, reviews, '2026-12-08', 7);
  assert.equal(again.items[0].portion.firstPage, 1);
});

test('plan: a missed day just leaves the oldest portions first', () => {
  const mem = juz(29, 30);
  const portions = buildPortions(meta, mem, 'surah');
  const reviews: Record<string, string> = {};
  const first = planToday(meta, portions, reviews, '2026-12-01', 7);
  for (const item of first.items)
    for (const i of item.portion.segs) reviews[segKey(meta.segments[i])] = '2026-12-01';
  const afterGap = planToday(meta, portions, reviews, '2026-12-05', 7);
  const firstIds = new Set(first.items.map((x) => x.portion.id));
  assert.ok(afterGap.items.every((x) => !firstIds.has(x.portion.id)));
});

test('plan: by juz with the whole Quran in a week is about four juz a day', () => {
  const portions = buildPortions(meta, everything, 'juz');
  const plan = planToday(meta, portions, {}, '2026-12-01', 7);
  assert.ok(plan.items.length === 4 || plan.items.length === 5);
  assert.equal(plan.items[0].portion.juz, 1);
});

test('plan: always offers something, even with a tiny daily amount', () => {
  const portions = buildPortions(meta, juz(1), 'juz');
  const plan = planToday(meta, portions, {}, '2026-12-01', 30);
  assert.equal(plan.items.length, 1);
});
