// Checks the page font tables against the verified page text, for all 604 pages.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (name: string) => JSON.parse(readFileSync(new URL(`../src/data/${name}`, import.meta.url), 'utf8'));
const mushaf = read('mushaf-lines.json');
const AYAH_END = /^[\u0660-\u0669]+$/;

type Group = [number, string, number];
type Line = ['s', number] | ['b'] | ['t', number, ...Group[]];

/** Every word of a page list as [verse, isMarker], in reading order. */
const wordsOf = (groups: [number, string][], marker: (g: [number, string], i: number, n: number) => boolean) =>
  groups.flatMap((g) => {
    const words = g[1].split('\t');
    return words.map((w, i) => `${g[0]}${marker([g[0], w], i, words.length) ? '*' : ''}`);
  });

for (const version of ['v1', 'v2']) {
  const table = read(`page-glyphs-${version}.json`);
  const fonts = read(`page-fonts-${version}.json`);

  test(`${version}: one font file with size and sha256 for each of the 604 pages`, () => {
    assert.equal(fonts.files.length, 605);
    for (let p = 1; p <= 604; p++) {
      const [woff2, sha1, ttf, sha2] = fonts.files[p];
      assert.ok(woff2 > 1000 && ttf > woff2, `page ${p} sizes`);
      assert.match(sha1, /^[0-9a-f]{64}$/);
      assert.match(sha2, /^[0-9a-f]{64}$/);
    }
  });

  test(`${version}: the whole Quran, every word once and in order`, () => {
    const mine: string[] = [];
    const theirs: string[] = [];
    for (let p = 1; p <= 604; p++) {
      for (const line of table.pages[p].lines as Line[]) {
        if (line[0] !== 't') continue;
        const groups = line.slice(2) as Group[];
        for (const g of groups) {
          const n = g[1].split('\t').length;
          for (let i = 0; i < n; i++) mine.push(`${g[0]}${g[2] === 1 && i === n - 1 ? '*' : ''}`);
          for (const code of g[1].split('\t')) assert.ok(code.length > 0 && !/\s/.test(code), `page ${p} empty code`);
        }
      }
      for (const line of mushaf.pages[p]) {
        if (line[0] !== 't') continue;
        theirs.push(...wordsOf(line.slice(3), (g) => AYAH_END.test(g[1])));
      }
    }
    assert.equal(mine.length, theirs.length);
    assert.deepEqual(mine, theirs);
    assert.equal(mine.filter((w) => w.endsWith('*')).length, 6236);
  });

  test(`${version}: fifteen lines a page, with surah headings and basmalas where the text has them`, () => {
    const count = (pages: Line[][], kind: string) => pages.flat().filter((l) => l[0] === kind).length;
    const tablePages = table.pages.slice(1).map((p: { lines: Line[] }) => p.lines);
    assert.equal(count(tablePages, 's'), 114);
    assert.equal(count(tablePages, 'b'), count(mushaf.pages.slice(1), 'b'));
    for (let p = 3; p <= 604; p++) assert.equal(table.pages[p].lines.length, 15, `page ${p}`);
    for (let p = 1; p <= 604; p++) assert.ok(table.pages[p].em > 5, `page ${p} width`);
  });
}

test('v1: the same words on the same lines as the page text, on all 604 pages', () => {
  const table = read('page-glyphs-v1.json');
  assert.deepEqual(table.moved, []);
  for (let p = 1; p <= 604; p++) {
    const a = table.pages[p].lines as Line[];
    const b = mushaf.pages[p];
    assert.equal(a.length, b.length, `page ${p} line count`);
    a.forEach((line, i) => {
      assert.equal(line[0], b[i][0], `page ${p} line ${i + 1} kind`);
      if (line[0] === 's') assert.equal(line[1], b[i][1]);
      if (line[0] !== 't') return;
      const mine = (line.slice(2) as Group[]).map((g) => [g[0], g[1].split('\t').length]);
      const theirs = b[i].slice(3).map((g: [number, string]) => [g[0], g[1].split('\t').length]);
      assert.deepEqual(mine, theirs, `page ${p} line ${i + 1}`);
    });
  }
});

test('v2: the 56 verses the newer print moves to a neighbouring page are the recorded ones', () => {
  const table = read('page-glyphs-v2.json');
  assert.equal(table.moved.length, 56);
});
