// The newer print. Its lines break differently and 56 verses sit on a neighbouring page: see src/data/SOURCE.md before switching.
import type { GlyphTable, FontManifest } from './pageFonts';

export const PAGE_FONT_VERSION = 'v2';
/** Whether each word is drawn left to right in reverse. See drawn() in MushafPage. */
export const PAGE_FONT_OVERRIDE = false;
export const loadGlyphs = (): GlyphTable => require('@/data/page-glyphs-v2.json');
export const loadManifest = (): FontManifest => require('@/data/page-fonts-v2.json');
