// The Madinah mushaf's own page fonts: one small font file per page, from the
// King Fahd Complex. They are too large to ship in the app (48 MB for one
// print), so they are downloaded as needed and kept on the phone.
//
// A page is only drawn with its font once the file has passed its checksum.
// Until then, and whenever anything goes wrong, the page is drawn with the
// typeface that ships in the app. Nothing here ever shows an error.

import { Directory, File, Paths } from 'expo-file-system';
import * as Font from 'expo-font';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { create } from 'zustand';

import { excludeFromBackup, lowDataMode } from '../../modules/backup-exclude';
import { PAGE_FONT_BASE_URL } from './config';
import { PAGE_FONT_VERSION, loadGlyphs, loadManifest } from './pageFontVersion';

/** A verse's words on one line: verse index, glyph codes joined by tabs, and 1 when the last code is the verse marker. */
export type GlyphGroup = [number, string, 0 | 1];
export type GlyphLine = ['s', number] | ['b'] | ['t', number, ...GlyphGroup[]];
export type GlyphPage = { em: number; lines: GlyphLine[] };
export type GlyphTable = { version: string; pages: (GlyphPage | null)[] };
/** Per page: woff2 size and sha256, then ttf size and sha256. */
export type FontManifest = { version: string; path: string; files: ([number, string, number, string] | null)[] };

export const PAGE_COUNT = 604;
// iOS reads woff2, which is half the size. Android's font loader is only sure to read ttf.
const FORMAT = Platform.OS === 'android' ? 'ttf' : 'woff2';
export const PAGE_FONTS_ON = PAGE_FONT_BASE_URL !== '' && Platform.OS !== 'web';

const PARALLEL = 3;
const BACKOFF = [5, 15, 60, 300, 900]; // seconds to wait after each failure in a row

type State = {
  /** True once the folder on the phone has been read. */
  scanned: boolean;
  /** Page -> bytes, for every font file on the phone that has the right size. */
  onDisk: Record<number, number>;
  /** Page -> font family, for every font that passed its checksum and is registered. */
  ready: Record<number, string>;
};

export const usePageFonts = create<State>(() => ({ scanned: false, onDisk: {}, ready: {} }));

let table: GlyphTable | null = null;
let manifest: FontManifest | null = null;
export const glyphTable = () => (table ??= loadGlyphs());
const files = () => (manifest ??= loadManifest()).files;

/** The expected size and sha256 of a page's font file. */
function expected(page: number): { size: number; sha: string } {
  const f = files()[page]!;
  return FORMAT === 'woff2' ? { size: f[0], sha: f[1] } : { size: f[2], sha: f[3] };
}

/** The download size of the whole mushaf, in bytes. */
export function wholeMushafBytes(): number {
  let sum = 0;
  for (let p = 1; p <= PAGE_COUNT; p++) sum += expected(p).size;
  return sum;
}

const name = (page: number) => `p${String(page).padStart(3, '0')}.${FORMAT}`;
const root = () => new Directory(Paths.document, 'page-fonts');
const dir = () => new Directory(root(), PAGE_FONT_VERSION);
const fileOf = (page: number) => new File(dir(), name(page));
const urlOf = (page: number) =>
  `${PAGE_FONT_BASE_URL.replace(/\/$/, '')}/${(manifest ??= loadManifest()).path}/${FORMAT}/${name(page)}`;
const familyOf = (page: number) => `QCF_${PAGE_FONT_VERSION}_P${page}`;

async function sha256(file: File): Promise<string> {
  // In the native module, missing from the published types.
  const hex = await (file as unknown as { digest(algorithm: string): Promise<string> }).digest('SHA-256');
  return hex.toLowerCase();
}

function prepareFolder() {
  dir().create({ intermediates: true, idempotent: true });
  // These files can be fetched again, so they stay out of the person's iCloud backup.
  excludeFromBackup(root().uri);
}

// --- Reading what is already on the phone ---

let scanning = false;

/** Reads the folder once at launch. Cheap: sizes only, checksums wait until a font is used. */
export function scanPageFonts() {
  if (!PAGE_FONTS_ON || scanning) return;
  scanning = true;
  const onDisk: Record<number, number> = {};
  try {
    prepareFolder();
    // A different print's files are of no use any more.
    for (const entry of root().list()) {
      if (entry instanceof Directory && entry.name !== PAGE_FONT_VERSION) entry.delete();
    }
    for (const entry of dir().list()) {
      if (!(entry instanceof File)) continue;
      const m = /^p(\d{3})\.(\w+)$/.exec(entry.name);
      const page = m && m[2] === FORMAT ? Number(m[1]) : 0;
      if (page >= 1 && page <= PAGE_COUNT && entry.size === expected(page).size) onDisk[page] = entry.size;
      else entry.delete(); // a half-finished download, or something that does not belong
    }
  } catch {
    // An unreadable folder only means everything is fetched again.
  }
  usePageFonts.setState({ scanned: true, onDisk });
  for (const page of shown) wantNow(page);
  pump();
}

// --- Downloading ---

let wanted: number[] = []; // background order
let urgent: number[] = []; // pages on screen, newest first
const untried = new Set<number>(); // urgent pages that have not had their first attempt
const active = new Set<number>();
const shown = new Set<number>(); // pages some screen is waiting to draw
let failures = 0;
let pausedUntil = 0;
let timer: ReturnType<typeof setTimeout> | null = null;
let generation = 0;

const have = (page: number) => usePageFonts.getState().onDisk[page] !== undefined;

/** The background list: today's pages first, then the rest. Replaces the list before it. */
export function setWantedPages(pages: number[]) {
  wanted = pages;
  pump();
}

function pump() {
  if (!PAGE_FONTS_ON || !usePageFonts.getState().scanned) return;
  const paused = Date.now() < pausedUntil;
  while (active.size < PARALLEL) {
    const free = (p: number) => !active.has(p) && !have(p);
    // A page someone is looking at goes first, and gets one try even while the rest wait.
    let page = urgent.find((p) => free(p) && (!paused || untried.has(p)));
    // Low Data Mode: only what is opened is fetched.
    if (page === undefined && !paused && !lowDataMode()) page = wanted.find(free);
    if (page === undefined) break;
    untried.delete(page);
    download(page);
  }
  urgent = urgent.filter((p) => !have(p));
}

async function download(page: number) {
  active.add(page);
  const mine = generation;
  let ok = false;
  try {
    prepareFolder();
    const part = new File(dir(), `${name(page)}.part`);
    if (part.exists) part.delete();
    await File.downloadFileAsync(urlOf(page), part, { idempotent: true });
    const want = expected(page);
    if (part.size !== want.size || (await sha256(part)) !== want.sha) {
      part.delete();
      throw new Error('checksum');
    }
    if (mine === generation) {
      const final = fileOf(page);
      if (final.exists) final.delete();
      part.move(final);
      usePageFonts.setState((s) => ({ onDisk: { ...s.onDisk, [page]: want.size } }));
      ok = true;
    } else {
      part.delete();
    }
  } catch {
    // Counted below.
  }
  active.delete(page);
  if (mine !== generation) return pump();
  if (ok) {
    failures = 0;
    pausedUntil = 0;
    if (shown.has(page)) register(page);
  } else {
    // No connection, a server error or a bad file: wait, a little longer each time.
    failures += 1;
    const wait = BACKOFF[Math.min(failures, BACKOFF.length) - 1] * 1000;
    pausedUntil = Date.now() + wait;
    if (timer) clearTimeout(timer);
    timer = setTimeout(pump, wait + 50);
  }
  pump();
}

// Coming back to the app is a good moment to try again straight away.
AppState.addEventListener('change', (state) => {
  if (state !== 'active') return;
  pausedUntil = 0;
  pump();
});

// --- Using a font ---

const registering = new Set<number>();
const unusable = new Set<number>(); // fonts the system refused to load, left alone for this run

async function register(page: number) {
  if (registering.has(page) || unusable.has(page) || usePageFonts.getState().ready[page]) return;
  registering.add(page);
  try {
    const file = fileOf(page);
    const want = expected(page);
    // Checked again before every first use: a file that changed on disk is never drawn.
    if (!file.exists || file.size !== want.size || (await sha256(file)) !== want.sha) {
      if (file.exists) file.delete();
      usePageFonts.setState((s) => {
        const onDisk = { ...s.onDisk };
        delete onDisk[page];
        return { onDisk };
      });
      registering.delete(page);
      return wantNow(page);
    }
    const family = familyOf(page);
    if (!Font.isLoaded(family)) await Font.loadAsync({ [family]: file.uri });
    usePageFonts.setState((s) => ({ ready: { ...s.ready, [page]: family } }));
  } catch {
    unusable.add(page);
  }
  registering.delete(page);
}

function wantNow(page: number) {
  const s = usePageFonts.getState();
  if (!s.scanned || s.ready[page]) return;
  if (s.onDisk[page] !== undefined) {
    register(page);
    return;
  }
  urgent = [page, ...urgent.filter((p) => p !== page)];
  untried.add(page);
  pump();
}

/** True when the page has a basmala line, which is drawn with page 1's font. */
const usesBasmala = (page: number) => glyphTable().pages[page]?.lines.some((l) => l[0] === 'b') ?? false;

let typical = 0;
/** The width of a full line on an ordinary page, in ems. Sizes the basmala the same on every page. */
export function typicalLineEms(): number {
  if (!typical) {
    const all = glyphTable()
      .pages.slice(3)
      .map((p) => p!.em)
      .sort((a, b) => a - b);
    typical = all[all.length >> 1];
  }
  return typical;
}

/** The basmala as glyph codes of page 1's font. */
export function basmalaGlyphs(): string {
  const first = glyphTable().pages[1]!.lines.find((l) => l[0] === 't') as ['t', number, ...GlyphGroup[]];
  return first[2][1].split('\t').slice(0, -1).join('');
}

/**
 * The font families to draw a page with, or null while they are not ready.
 * Asking moves the page to the front of the download queue.
 */
export function usePageFont(page: number): { page: string; basmala: string } | null {
  const basmalaPage = PAGE_FONTS_ON && usesBasmala(page) ? 1 : page;
  const scanned = usePageFonts((s) => s.scanned);
  const family = usePageFonts((s) => s.ready[page]);
  const basmala = usePageFonts((s) => s.ready[basmalaPage]);
  useEffect(() => {
    if (!PAGE_FONTS_ON) return;
    shown.add(page);
    shown.add(basmalaPage);
    if (scanned) {
      wantNow(basmalaPage);
      wantNow(page);
    }
    // Pages are not removed from `shown`: once opened, a page's font is worth registering whenever it arrives.
  }, [page, basmalaPage, scanned]);
  return PAGE_FONTS_ON && family && basmala ? { page: family, basmala } : null;
}

/** Removes every downloaded font. Fonts already in use stay until the app is closed. */
export function freePageFontSpace() {
  generation += 1;
  wanted = [];
  urgent = [];
  untried.clear();
  try {
    if (dir().exists) dir().delete();
  } catch {
    // Whatever could not be removed is found again by the next scan.
  }
  usePageFonts.setState({ onDisk: {} });
}

/** How many pages are on the phone, and their size in bytes. */
export function usePageFontUsage(): { pages: number; bytes: number } {
  const onDisk = usePageFonts((s) => s.onDisk);
  const sizes = Object.values(onDisk);
  return { pages: sizes.length, bytes: sizes.reduce((a, b) => a + b, 0) };
}
