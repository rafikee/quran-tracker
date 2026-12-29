# Muraja3a

A small app with one job: helping you keep what you have memorized of the Quran.
It is not for memorizing new material. You tell it what you hold, it plans a steady
daily wird, and you tick portions off as you review them. No account, no ads, and
everything stays on the phone.

Built with Expo (SDK 58), for iOS and Android from one codebase.

## How it works

- **One record under everything.** The app stores, for each surah's share of each
  mushaf page, the day it was last reviewed. Pages, surahs and juz are three ways of
  grouping that same record, so ticking a juz also updates its surahs and pages.
- **Review by page, surah or juz.** By page, long surahs go page by page and a surah
  of one page or less stays whole.
- **A plain rotation.** You choose how often to get through everything (7 days by
  default). Each day the app offers the portions that have waited longest, in mushaf
  order, up to that day's amount. A missed day needs no catching up: those portions
  are simply still first.
- **Freshness, not streaks.** A portion is fresh within one round, due within two and
  overdue after that.
- **Read in the app.** The reader shows the text of each page of the 604-page Madani
  mushaf, swiped right to left, with a mode that hides the text until you tap a verse.
- **Home screen widget** with today's progress and what comes next.
- **Arabic and English**, light and dark.

## Run it

```sh
npm install
npm run web        # quick preview in a browser
npm test           # review engine tests
npm run typecheck
```

On a phone you need a development build, because the home screen widget is native
code that Expo Go does not include:

```sh
npx eas-cli@latest build --profile development --platform ios   # or android
npx expo start --dev-client
```

## Layout

- `src/app/` screens (Expo Router): Today, My Quran, Settings, the reader, setup, about
- `src/lib/engine.ts` the review logic, with no React in it; tested in `scripts/engine.test.ts`
- `src/lib/store.ts` what is saved on the phone, and the carry-over from versions 1 and 2
- `src/widgets/` the home screen widget for each platform
- `src/data/` the bundled Quran text and page boundaries (generated, do not edit)

## Quran text

The text is the Tanzil Project's Uthmani text, version 1.1 (https://tanzil.net),
Creative Commons Attribution 3.0. It is bundled exactly as published and must not be
edited. `npm run build:quran` downloads it, checks its checksum, and writes
`src/data/`. See `src/data/SOURCE.md`. The typeface is Amiri Quran (SIL Open Font
License, `licenses/`). Page and juz boundaries come from `quran-meta` (MIT).
