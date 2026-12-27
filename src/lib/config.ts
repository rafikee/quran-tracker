/**
 * Where the mushaf page fonts are downloaded from. Files sit under
 * <base>/qcf/<version>/<format>/pNNN.<format>. Empty turns page fonts off,
 * and every page is drawn with the typeface that ships in the app.
 */
export const PAGE_FONT_BASE_URL: string = process.env.EXPO_PUBLIC_PAGE_FONT_BASE_URL ?? 'https://fonts.barada.dev';
