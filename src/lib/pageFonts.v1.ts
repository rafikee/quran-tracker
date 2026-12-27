// The 1405 AH print of the Madinah mushaf, the one this app's pages and lines follow.
import type { GlyphTable, FontManifest } from './pageFonts';

export const PAGE_FONT_VERSION = 'v1';
/** Whether each word is drawn left to right in reverse. See drawn() in MushafPage. */
export const PAGE_FONT_OVERRIDE = true;
export const loadGlyphs = (): GlyphTable => require('@/data/page-glyphs-v1.json');
export const loadManifest = (): FontManifest => require('@/data/page-fonts-v1.json');
