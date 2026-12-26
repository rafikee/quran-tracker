// Builds the bundled Quran data in src/data/ from verified sources.
//
// Text: Tanzil Project Uthmani text (https://tanzil.net), CC BY 3.0, verbatim.
//   Fetched from the risan/quran-json mirror, and checked against the sha256
//   that mirror recorded when it downloaded the file from tanzil.net.
// Page and juz boundaries: quran-meta (MIT), Hafs, 604-page Madani mushaf.
//
// The verse text is never edited here. It is copied string for string.
// Run: npm run build:quran
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const TEXT_URL =
  'https://raw.githubusercontent.com/risan/quran-json/main/data/tanzil/uthmani.json';
const TEXT_SHA256 = 'adaebb377c60eba1bab6ef652959c7a0b4ccb4d0ca42145945c14ecdbeb4b761';

const res = await fetch(TEXT_URL);
if (!res.ok) throw new Error(`Download failed: ${res.status}`);
const raw = Buffer.from(await res.arrayBuffer());
const sha = createHash('sha256').update(raw).digest('hex');
if (sha !== TEXT_SHA256) throw new Error(`Text checksum mismatch: ${sha}`);

const bySurah = JSON.parse(raw.toString('utf8'));
const { PageList, JuzList, SurahList, meta } = require('quran-meta/hafs');
const names = JSON.parse(readFileSync(join(root, 'scripts/source/chapters.json'), 'utf8'));

// Flat list of verses in mushaf order. Index = global ayah id - 1.
const verses = [];
const surahs = [];
for (let s = 1; s <= 114; s++) {
  const list = bySurah[String(s)];
  const [startAyahId, ayahCount] = SurahList[s];
  if (list.length !== ayahCount) throw new Error(`Surah ${s}: ayah count differs from metadata`);
  if (startAyahId !== verses.length + 1) throw new Error(`Surah ${s}: start differs from metadata`);
  list.forEach((v, i) => {
    if (v.chapter !== s || v.verse !== i + 1) throw new Error(`Surah ${s}: order`);
    verses.push(v.text);
  });
  const n = names[s - 1];
  if (n.id !== s || n.total_verses !== ayahCount) throw new Error(`Surah ${s}: name table`);
  surahs.push({ ar: n.name, en: n.transliteration, ayahs: ayahCount, start: startAyahId - 1 });
}
if (verses.length !== meta.numAyahs || verses.length !== 6236) throw new Error('Verse count');

// The source puts the basmala in front of verse 1 of every surah except 1 and 9
// (with a shadda on its first letter in surahs 95 and 97). We keep it in the
// stored text and record its length per surah, so the reader can show it as
// its own line without touching the text.
const letters = (t) => t.replace(/[\u064B-\u0652\u0670]/g, '');
const basmala = verses[0];
for (let s = 1; s <= 114; s++) {
  const first = verses[surahs[s - 1].start];
  const prefix = first.split(' ').slice(0, 4).join(' ');
  const has = s !== 1 && letters(prefix) === letters(basmala) && first[prefix.length] === ' ';
  if (has === (s === 1 || s === 9)) throw new Error(`Surah ${s}: unexpected basmala state`);
  surahs[s - 1].basmala = has ? prefix.length : 0;
}

// PageList[p] is the global ayah id that starts page p (1..604), with a closing entry.
const pageStarts = [];
for (let p = 1; p <= 604; p++) pageStarts.push(PageList[p] - 1);
const juzStarts = [];
for (let j = 1; j <= 30; j++) juzStarts.push(JuzList[j] - 1);
if (pageStarts[0] !== 0 || juzStarts[0] !== 0) throw new Error('Boundaries');

const pageOf = (i) => {
  let lo = 0, hi = 603;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (pageStarts[m] <= i) lo = m; else hi = m - 1; }
  return lo + 1;
};
const juzOf = (i) => {
  let j = 0;
  while (j < 29 && juzStarts[j + 1] <= i) j++;
  return j + 1;
};

// A segment is one surah's share of one page: the smallest thing we track.
// `w` is its size in pages, measured by its share of the page's letters.
const pageChars = new Array(605).fill(0);
verses.forEach((t, i) => { pageChars[pageOf(i)] += t.length; });
const segments = [];
for (let s = 1; s <= 114; s++) {
  const { start, ayahs } = surahs[s - 1];
  let a0 = start;
  while (a0 < start + ayahs) {
    const p = pageOf(a0);
    let a1 = a0;
    while (a1 + 1 < start + ayahs && pageOf(a1 + 1) === p) a1++;
    let chars = 0;
    for (let i = a0; i <= a1; i++) chars += verses[i].length;
    segments.push({ s, p, j: juzOf(a0), a0, a1, w: Math.round((chars / pageChars[p]) * 1000) / 1000 });
    a0 = a1 + 1;
  }
}
const total = segments.reduce((n, g) => n + g.w, 0);
if (Math.abs(total - 604) > 0.5) throw new Error(`Segment sizes sum to ${total}`);

mkdirSync(join(root, 'src/data'), { recursive: true });
writeFileSync(join(root, 'src/data/quran-text.json'), JSON.stringify(verses));
writeFileSync(
  join(root, 'src/data/quran-meta.json'),
  JSON.stringify({ surahs, pageStarts, juzStarts, segments })
);
writeFileSync(
  join(root, 'src/data/SOURCE.md'),
  `# Quran text source

- Text: Tanzil Project, Uthmani text, version 1.1. Copyright (C) 2007-2021 Tanzil Project.
  License: Creative Commons Attribution 3.0. https://tanzil.net
  Terms: this text may be copied and distributed verbatim, but changing it is not allowed.
  Tanzil Project must be clearly shown as the source, with a link to tanzil.net,
  so that users can keep track of changes.
- Obtained from: ${TEXT_URL}
- sha256 of the source file: ${TEXT_SHA256}
- Page and juz boundaries: quran-meta (MIT), Hafs, Madani 604-page mushaf.
- Surah names: carried over from the earlier version of this app.
- Mushaf page view: line breaks of the Madinah mushaf (KFGQPC Hafs, 604 pages, 15 lines),
  with the word text in the KFGQPC Hafs encoding, from the Quran.com API v4
  (\`verses/by_page/{page}?words=true&word_fields=text_qpc_hafs,line_number\`).
  Drawn with the KFGQPC HAFS Uthmanic Script font, version 0.18, shipped unmodified
  (sha256 a0636e68e375af9552470d67773936f54d536e6586ce2608311b2fe7f9cbec3a).
  Its license allows free use, copying and distribution, and forbids selling or
  modifying the font: see \`licenses/KFGQPC-UthmanicHafs.txt\`.

\`mushaf-lines.json\` is generated by \`scripts/build-mushaf-lines.py\`, which checks every
page against quran-meta's page starts and the 6236-verse count, and measures each word's
width with HarfBuzz so the app can justify lines without measuring text at run time.

\`quran-text.json\` is generated by \`npm run build:quran\`. Do not edit it by hand.
`
);
console.log(`verses ${verses.length}, segments ${segments.length}, pages ${total.toFixed(1)}`);
