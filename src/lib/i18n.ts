import { getLocales } from 'expo-localization';

import { daysBetween, type Mode, type Portion } from './engine';
import { meta } from './quran';
import { useStore } from './store';

const en = {
  tabToday: 'Today',
  tabQuran: 'My Quran',
  tabSettings: 'Settings',
  todayTitle: "Today's wird",
  pagesLeft: (n: string) => `${n} left`,
  ofPages: (a: string, b: string) => `${a} of ${b} pages`,
  complete: "Today's wird is complete",
  completeSub: 'Anything more you review still counts.',
  upNext: 'To review',
  reviewedToday: 'Reviewed today',
  reviewMore: 'Review more',
  page: (n: string) => `Page ${n}`,
  pages: (a: string, b: string) => `Pages ${a}–${b}`,
  pageCount: (n: string, one: boolean) => (one ? `${n} page` : `${n} pages`),
  juz: (n: string) => `Juz ${n}`,
  juzCount: (n: string) => `${n} juz`,
  never: 'Not reviewed yet',
  today: 'Today',
  yesterday: 'Yesterday',
  daysAgo: (n: string) => `${n} days ago`,
  fresh: 'Fresh',
  due: 'Due',
  late: 'Overdue',
  new: 'New',
  marked: 'Marked reviewed',
  undo: 'Undo',
  markReviewed: 'Mark reviewed',
  reviewed: 'Reviewed',
  reviewedOn: 'Last reviewed',
  setToday: 'Reviewed today',
  setYesterday: 'Reviewed yesterday',
  setClear: 'Clear the date',
  open: 'Open to read',
  cancel: 'Cancel',
  everyDays: (d: string) => `A full round every ${d}`,
  aboutPerDay: (n: string) => `About ${n} a day`,
  emptyTitle: 'Nothing to review yet',
  emptyBody: 'Choose what you have memorized and the app will plan your daily wird.',
  choose: 'Choose what I memorized',
  // Setup
  setupTitle: 'What have you memorized?',
  setupSub: 'Tap a juz to add it. Switch to surahs to fine tune.',
  byJuz: 'Juz',
  bySurah: 'Surahs',
  wholeQuran: 'Whole Quran',
  clear: 'Clear',
  selected: (pages: string) => `${pages} selected`,
  reviewBy: 'Review by',
  modePage: 'Page',
  modeSurah: 'Surah',
  modeJuz: 'Juz',
  modePageHint: 'Long surahs go page by page. A surah of one page or less stays whole.',
  modeSurahHint: 'Each surah is one portion, however long.',
  modeJuzHint: 'Each juz is one portion. Best if you hold most of the Quran.',
  cycle: 'Finish a full round every',
  days: (n: string) => `${n} days`,
  done: 'Done',
  start: 'Start',
  // Reader
  hide: 'Hide',
  show: 'Show',
  tapToPeek: 'Tap a verse to peek at it',
  // Settings
  memorized: 'What I memorized',
  language: 'Language',
  system: 'System',
  appearance: 'Appearance',
  light: 'Light',
  dark: 'Dark',
  reminder: 'Daily reminder',
  reminderAt: 'Remind me at',
  reminderTitle: 'Your wird is waiting',
  reminderBody: 'A few pages today keep it all with you.',
  reminderDenied: 'Notifications are turned off for Muraja3a in your phone settings.',
  textSize: 'Quran text size',
  comingTitle: 'Planned',
  comingBody: 'Checking your recitation on the phone, with nothing leaving it, is planned for a later version.',
  about: 'About and sources',
  aboutIntro: 'Muraja3a does one thing: it helps you keep what you have memorized of the Quran by planning a steady daily review. No account, no ads, and everything stays on your phone.',
  sourceText: 'Quran text',
  sourceTextBody: 'Tanzil Project, Uthmani text, version 1.1. © 2007–2021 Tanzil Project. Creative Commons Attribution 3.0. The text is included exactly as published and is not changed.',
  sourceFont: 'Quran typeface',
  sourceFontBody: 'Amiri Quran. Copyright 2010–2022 The Amiri Quran Project Authors. SIL Open Font License 1.1.',
  sourcePages: 'Page and juz boundaries',
  sourcePagesBody: 'quran-meta, for the 604-page Madani mushaf (Hafs). MIT License.',
  version: 'Version',
  resetAll: 'Erase all my data',
  resetConfirm: 'Tap again to erase',
};

const ar: typeof en = {
  tabToday: 'اليوم',
  tabQuran: 'محفوظي',
  tabSettings: 'الإعدادات',
  todayTitle: 'وِرد اليوم',
  pagesLeft: (n) => `بقي ${n}`,
  ofPages: (a, b) => `${a} من ${b} صفحة`,
  complete: 'أتممت وِرد اليوم',
  completeSub: 'وما زدتَ من المراجعة يُحسب لك.',
  upNext: 'للمراجعة',
  reviewedToday: 'رُوجع اليوم',
  reviewMore: 'راجع المزيد',
  page: (n) => `صفحة ${n}`,
  pages: (a, b) => `الصفحات ${a}–${b}`,
  pageCount: (n, one) => (one ? 'صفحة واحدة' : `${n} صفحة`),
  juz: (n) => `الجزء ${n}`,
  juzCount: (n) => `${n} جزءًا`,
  never: 'لم يُراجع بعد',
  today: 'اليوم',
  yesterday: 'أمس',
  daysAgo: (n) => `قبل ${n} يومًا`,
  fresh: 'حاضر',
  due: 'حان وقته',
  late: 'متأخر',
  new: 'جديد',
  marked: 'تمت المراجعة',
  undo: 'تراجع',
  markReviewed: 'تمت المراجعة',
  reviewed: 'رُوجع',
  reviewedOn: 'آخر مراجعة',
  setToday: 'رُوجع اليوم',
  setYesterday: 'رُوجع أمس',
  setClear: 'مسح التاريخ',
  open: 'فتح للقراءة',
  cancel: 'إلغاء',
  everyDays: (d) => `ختمة مراجعة كل ${d}`,
  aboutPerDay: (n) => `نحو ${n} في اليوم`,
  emptyTitle: 'لا شيء للمراجعة بعد',
  emptyBody: 'اختر ما تحفظ، وسيرتّب لك التطبيق وِردك اليومي.',
  choose: 'اختيار محفوظي',
  setupTitle: 'ماذا تحفظ؟',
  setupSub: 'اضغط على الجزء لإضافته، أو انتقل إلى السور للتدقيق.',
  byJuz: 'الأجزاء',
  bySurah: 'السور',
  wholeQuran: 'القرآن كاملًا',
  clear: 'مسح',
  selected: (pages) => `المحدد: ${pages}`,
  reviewBy: 'المراجعة بحسب',
  modePage: 'الصفحة',
  modeSurah: 'السورة',
  modeJuz: 'الجزء',
  modePageHint: 'السور الطويلة صفحةً صفحة، والسورة التي لا تتجاوز صفحة تبقى كاملة.',
  modeSurahHint: 'كل سورة وحدة واحدة مهما طالت.',
  modeJuzHint: 'كل جزء وحدة واحدة. يناسب من يحفظ أكثر القرآن.',
  cycle: 'أختم المراجعة كل',
  days: (n) => `${n} أيام`,
  done: 'تم',
  start: 'ابدأ',
  hide: 'إخفاء',
  show: 'إظهار',
  tapToPeek: 'اضغط على الآية لإظهارها',
  memorized: 'محفوظي',
  language: 'اللغة',
  system: 'النظام',
  appearance: 'المظهر',
  light: 'فاتح',
  dark: 'داكن',
  reminder: 'تذكير يومي',
  reminderAt: 'ذكّرني الساعة',
  reminderTitle: 'وِردك بانتظارك',
  reminderBody: 'صفحات قليلة اليوم تحفظ لك ما حفظت.',
  reminderDenied: 'الإشعارات موقوفة لهذا التطبيق في إعدادات الهاتف.',
  textSize: 'حجم خط المصحف',
  comingTitle: 'قيد الإعداد',
  comingBody: 'نعمل على تصحيح التلاوة على الهاتف نفسه دون أن يغادره شيء، في إصدار قادم.',
  about: 'عن التطبيق والمصادر',
  aboutIntro: 'مراجعة يفعل شيئًا واحدًا: يعينك على تثبيت ما حفظت من القرآن بوِرد يومي منتظم. بلا حساب ولا إعلانات، وكل شيء يبقى على هاتفك.',
  sourceText: 'نص القرآن',
  sourceTextBody: 'مشروع تنزيل، النص العثماني، الإصدار 1.1. © 2007–2021 مشروع تنزيل. رخصة المشاع الإبداعي نَسب المصنَّف 3.0. النص مدرج كما نُشر دون أي تغيير.',
  sourceFont: 'خط المصحف',
  sourceFontBody: 'خط أميري قرآن. حقوق النشر 2010–2022 لمؤلفي مشروع أميري قرآن. رخصة SIL للخطوط المفتوحة 1.1.',
  sourcePages: 'حدود الصفحات والأجزاء',
  sourcePagesBody: 'quran-meta، لمصحف المدينة ذي 604 صفحات (حفص). رخصة MIT.',
  version: 'الإصدار',
  resetAll: 'حذف كل بياناتي',
  resetConfirm: 'اضغط مرة أخرى للحذف',
};

export type Strings = typeof en;
export type Lang = 'en' | 'ar';

export function resolveLang(setting: 'system' | Lang): Lang {
  if (setting !== 'system') return setting;
  try {
    return getLocales()[0]?.languageCode === 'ar' ? 'ar' : 'en';
  } catch {
    return 'en';
  }
}

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const arDigits = (n: number | string) =>
  String(n).replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]);

export type I18n = {
  lang: Lang;
  rtl: boolean;
  t: Strings;
  /** A number in the language's digits. */
  n: (value: number) => string;
  /** A page amount such as "12 pages" or "½ page", rounded to something readable. */
  amount: (pages: number) => string;
  surahName: (surah: number) => string;
  portionTitle: (p: Portion) => string;
  portionSub: (p: Portion) => string;
  ago: (last: string | null, today: string) => string;
  modeName: (m: Mode) => string;
  /** "7 days", with Arabic plural forms. */
  days: (count: number) => string;
  juzCount: (count: number) => string;
};

export function makeI18n(lang: Lang): I18n {
  const t = lang === 'ar' ? ar : en;
  const n = (value: number) => (lang === 'ar' ? arDigits(value) : String(value));
  const amount = (pages: number) => {
    if (pages > 0 && pages < 0.75) return lang === 'ar' ? 'نصف صفحة' : 'half a page';
    const rounded = Math.round(pages);
    if (lang === 'ar') {
      if (rounded === 1) return 'صفحة واحدة';
      if (rounded === 2) return 'صفحتان';
      if (rounded <= 10) return `${n(rounded)} صفحات`;
      return `${n(rounded)} صفحة`;
    }
    return t.pageCount(n(rounded), rounded === 1);
  };
  const surahName = (s: number) => (lang === 'ar' ? meta.surahs[s - 1].ar : meta.surahs[s - 1].en);
  const range = (p: Portion) =>
    p.firstPage === p.lastPage ? t.page(n(p.firstPage)) : t.pages(n(p.firstPage), n(p.lastPage));
  return {
    lang,
    rtl: lang === 'ar',
    t,
    n,
    amount,
    surahName,
    portionTitle: (p) =>
      p.kind === 'juz'
        ? t.juz(n(p.juz))
        : p.kind === 'page'
          ? `${surahName(p.surah)}${lang === 'ar' ? '،' : ','} ${t.page(n(p.firstPage)).toLowerCase()}`
          : surahName(p.surah),
    portionSub: (p) => (p.kind === 'page' ? '' : range(p)),
    ago: (last, today) => {
      if (!last) return t.never;
      const d = daysBetween(last, today);
      if (d <= 0) return t.today;
      if (d === 1) return t.yesterday;
      if (lang === 'ar') {
        if (d === 2) return 'قبل يومين';
        if (d <= 10) return `قبل ${n(d)} أيام`;
      }
      return t.daysAgo(n(d));
    },
    modeName: (m) => (m === 'page' ? t.modePage : m === 'surah' ? t.modeSurah : t.modeJuz),
    days: (c) => {
      if (lang !== 'ar') return c === 1 ? '1 day' : t.days(n(c));
      if (c === 1) return 'يوم';
      if (c === 2) return 'يومين';
      return c <= 10 ? `${n(c)} أيام` : `${n(c)} يومًا`;
    },
    juzCount: (c) => {
      if (lang !== 'ar') return t.juzCount(n(c));
      if (c === 1) return 'جزء واحد';
      if (c === 2) return 'جزءان';
      return c <= 10 ? `${n(c)} أجزاء` : `${n(c)} جزءًا`;
    },
  };
}

const cache = { en: makeI18n('en'), ar: makeI18n('ar') };

export function useI18n(): I18n {
  const setting = useStore((s) => s.language);
  return cache[resolveLang(setting)];
}
