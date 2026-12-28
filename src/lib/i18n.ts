import { getLocales } from 'expo-localization';

import { daysBetween, type Mode, type Portion } from './engine';
import { meta } from './quran';
import { useStore } from './store';

const en = {
  tabToday: 'Today',
  tabQuran: 'My Quran',
  tabSettings: 'Settings',
  todayTitle: "Today's review",
  pagesLeft: (n: string) => `${n} left`,
  read: 'Read',
  widgetTitle: "Today's review",
  widgetDone: 'Done for today',
  widgetDoneSub: 'May Allah accept it',
  widgetWaiting: 'Your review is waiting',
  widgetEmpty: "Choose what you've memorized",
  ofPages: (a: string, b: string, one: boolean) => `${a} of ${b} ${one ? 'page' : 'pages'}`,
  pageOf: (a: string, b: string) => `${a} of ${b}`,
  complete: 'All done for today',
  completeSub: 'Anything more you review still counts.',
  // The label over the page count on Today's card.
  upNext: 'Remaining',
  reviewedToday: 'Done today',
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
  fresh: 'Recent',
  due: 'Due',
  late: 'Overdue',
  new: 'Not reviewed yet',
  marked: 'Marked reviewed',
  undo: 'Undo',
  markReviewed: 'Mark reviewed',
  reviewed: 'Reviewed',
  reviewedOn: 'Last reviewed',
  setToday: 'Reviewed today',
  setYesterday: 'Reviewed yesterday',
  setClear: 'Not reviewed',
  open: 'Open the mushaf',
  cancel: 'Cancel',
  everyDays: (d: string) => `A full round every ${d}`,
  perDay: (n: string) => `Daily average: ${n}`,
  emptyTitle: 'Nothing to review yet',
  emptyBody: 'Choose what you have memorized and the app will plan your daily review.',
  choose: 'Choose what I memorized',
  // Setup
  setupTitle: 'What have you memorized?',
  // The line under the picker's title. Arabic names what the open tab selects.
  setupSub: (_view: 'juz' | 'surah' | 'page') => 'Pick whole juz, or switch to surahs or pages to be more exact.',
  byJuz: 'Juz',
  bySurah: 'Surahs',
  byPage: 'Pages',
  edit: 'Edit',
  wholeQuran: 'Whole Quran',
  clear: 'Clear',
  selected: (pages: string) => `${pages} selected`,
  reviewBy: 'Review by',
  modePage: 'Page',
  modeSurah: 'Surah',
  modeJuz: 'Juz',
  modePageHint: 'Long surahs go page by page. A surah of one page or less stays whole.',
  modeSurahHint: 'Each surah is one portion, however long.',
  modeJuzHint: "One juz at a time. Best if you've memorized most of the Quran.",
  cycle: 'Finish a full round every',
  days: (n: string) => `${n} days`,
  done: 'Done',
  close: 'Close',
  start: 'Start',
  // Reader
  hide: 'Hide',
  show: 'Show',
  tapToPeek: 'Tap a verse to peek at it',
  textOptions: 'Text options',
  layout: 'Page style',
  layoutMushaf: 'Mushaf page',
  layoutFlow: 'Flowing text',
  layoutMushafHint: 'Line for line as in the Madinah mushaf. Sized to fit your screen.',
  textSize: 'Text size',
  smaller: 'Smaller',
  larger: 'Larger',
  // Settings
  memorized: 'What I memorized',
  language: 'Language',
  system: 'System',
  appearance: 'Appearance',
  light: 'Light',
  dark: 'Dark',
  reminder: 'Daily reminder',
  reminderOn: 'Remind me',
  shortSurahs: 'Short surahs',
  groupShort: 'Group the short surahs',
  groupShortHint: 'Ad-Duha to An-Nas are reviewed together, as one row.',
  showSurahs: 'Show surahs',
  hideSurahs: 'Hide surahs',
  reminderAt: 'Time',
  reminderTitle: 'Time for your review',
  reminderBody: 'A few pages today keep it all with you.',
  reminderDenied: 'Notifications are turned off for Muraja3a in your phone settings.',
  about: 'About and sources',
  aboutIntro: 'Muraja3a does one thing: it helps you keep what you have memorized of the Quran by planning a steady daily review. No account, no ads, and everything stays on your phone.',
  sourceText: 'Quran text',
  sourceTextBody: 'Tanzil Project, Uthmani text, version 1.1. © 2007–2021 Tanzil Project. Creative Commons Attribution 3.0. The text is included exactly as published and is not changed.',
  sourceFont: 'Quran typefaces',
  sourceFontBody: 'KFGQPC Hafs Uthmanic Script, © 2010 King Fahd Glorious Quran Printing Complex, used unchanged under its free license. Amiri Quran, © 2010–2022 The Amiri Quran Project Authors, SIL Open Font License 1.1.',
  sourcePageFonts: 'Mushaf page fonts',
  sourcePageFontsBody: 'The page-by-page fonts of the Madinah mushaf are the work of the King Fahd Glorious Quran Printing Complex in Madinah. They belong to the Complex, are used unchanged and free of charge, and are downloaded to your phone as you need them.',
  fontsTitle: 'Mushaf pages',
  fontsDownloaded: 'Downloaded',
  fontsCount: (n: string, mb: string) => `${n} of 604 pages · ${mb} MB`,
  fontsHint: "Pages are shown in the Madinah mushaf's own script. The pages you memorized download on their own, and any other page downloads when you open it.",
  fontsAll: 'Download the whole mushaf',
  fontsSize: (mb: string) => `${mb} MB`,
  fontsAllBusy: 'Downloading the whole mushaf…',
  fontsAllDone: 'The whole mushaf is downloaded',
  fontsFree: 'Free up space',
  fontsFreeTitle: 'Free up space?',
  fontsFreeBody: 'The downloaded pages are removed from this phone. A page downloads again when you open it.',
  fontsFreeConfirm: 'Free up space',
  sourcePages: 'Pages, lines and juz',
  sourcePagesBody: 'The line-by-line layout of the Madinah mushaf comes from Quran.com. Page and juz boundaries come from quran-meta (MIT License).',
  version: 'Version',
  resetAll: 'Erase all my data',
  eraseTitle: 'Erase all your data?',
  eraseBody: "This removes what you memorized and your review history from this phone. It can't be undone.",
  erase: 'Erase',
};

const ar: typeof en = {
  tabToday: 'اليوم',
  tabQuran: 'محفوظي',
  tabSettings: 'الإعدادات',
  todayTitle: 'وِرد اليوم',
  // باقٍ is the indefinite form of the participle, so it takes tanween and no ي.
  pagesLeft: (n) => `باقٍ ${n}`,
  read: 'فتح المصحف',
  widgetTitle: 'وِرد اليوم',
  widgetDone: 'تمّ وِرد اليوم',
  widgetDoneSub: '',
  widgetWaiting: 'لم تبدأ بعد',
  widgetEmpty: 'حدّد ما تحفظ',
  ofPages: (a, b) => `${a} من ${b} صفحة`,
  pageOf: (a, b) => `${a} من ${b}`,
  complete: 'تمّ وِرد اليوم',
  completeSub: 'أي مراجعة إضافية تُحسب لك.',
  upNext: 'المتبقي',
  reviewedToday: 'ما تمّ اليوم',
  reviewMore: 'مراجعة المزيد',
  page: (n) => `صفحة ${n}`,
  pages: (a, b) => `الصفحات ${a} إلى ${b}`,
  pageCount: (n, one) => (one ? 'صفحة واحدة' : `${n} صفحة`),
  juz: (n) => `الجزء ${n}`,
  juzCount: (n) => `${n} جزء`,
  never: 'لم تُراجَع بعد',
  today: 'اليوم',
  yesterday: 'أمس',
  daysAgo: (n) => `قبل ${n} يومًا`,
  fresh: 'حديثة',
  due: 'حان وقتها',
  late: 'متأخرة',
  new: 'لم تُراجَع بعد',
  marked: 'تمّت المراجعة',
  undo: 'تراجع',
  markReviewed: 'تأكيد المراجعة',
  reviewed: 'راجعتُها',
  reviewedOn: 'آخر مراجعة',
  setToday: 'راجعتُها اليوم',
  setYesterday: 'راجعتُها أمس',
  setClear: 'لم أراجعها',
  open: 'فتح المصحف',
  cancel: 'إلغاء',
  everyDays: (d) => `ختمة كل ${d}`,
  perDay: (n) => `المعدل اليومي: ${n}`,
  emptyTitle: 'لم تحدّد محفوظك بعد',
  emptyBody: 'اختر ما تحفظ لبدء وِردك اليومي.',
  choose: 'تحديد المحفوظ',
  setupTitle: 'ماذا تحفظ؟',
  setupSub: (view) => (view === 'surah' ? 'حدّد السور' : view === 'page' ? 'حدّد الصفحات' : 'حدّد الأجزاء'),
  byJuz: 'أجزاء',
  bySurah: 'سور',
  byPage: 'صفحات',
  edit: 'تعديل',
  wholeQuran: 'القرآن كاملًا',
  clear: 'مسح',
  selected: (pages) => `المحدد: ${pages}`,
  reviewBy: 'طريقة المراجعة',
  modePage: 'صفحة',
  modeSurah: 'سورة',
  modeJuz: 'جزء',
  modePageHint: 'تُراجَع السور الطويلة صفحةً صفحة، وتبقى القصيرة كاملة.',
  modeSurahHint: 'تُراجَع السورة كاملةً مهما طالت.',
  modeJuzHint: 'جزء كامل في كل مرة. الأنسب لمن يحفظ القرآن أو أكثره.',
  cycle: 'ختم المراجعة كل',
  days: (n) => `${n} يومًا`,
  done: 'تمّ',
  close: 'إغلاق',
  start: 'ابدأ',
  hide: 'إخفاء',
  show: 'إظهار',
  tapToPeek: 'اضغط على الآية لإظهارها',
  textOptions: 'خيارات النص',
  layout: 'تخطيط الصفحة',
  layoutMushaf: 'صفحة المصحف',
  layoutFlow: 'نص متصل',
  layoutMushafHint: 'مطابق لأسطر مصحف المدينة، بحجم يناسب الشاشة.',
  textSize: 'حجم النص',
  smaller: 'أصغر',
  larger: 'أكبر',
  memorized: 'محفوظي',
  language: 'اللغة',
  system: 'النظام',
  appearance: 'المظهر',
  light: 'فاتح',
  dark: 'داكن',
  reminder: 'التذكير اليومي',
  reminderOn: 'ذكّرني',
  shortSurahs: 'قصار السور',
  groupShort: 'تجميع قصار السور',
  groupShortHint: 'تُراجَع السور من الضحى إلى الناس معًا في صف واحد.',
  showSurahs: 'إظهار السور',
  hideSurahs: 'إخفاء السور',
  reminderAt: 'الوقت',
  reminderTitle: 'حان وقت الوِرد',
  reminderBody: 'قليل دائم يثبّت محفوظك.',
  reminderDenied: 'إشعارات «مراجعة» معطّلة في إعدادات الهاتف.',
  about: 'عن التطبيق والمصادر',
  aboutIntro: 'تطبيق صُمّم لتثبيت حفظك للقرآن بوِرد يومي منتظم. بلا حسابات ولا إعلانات، وبياناتك تبقى على هاتفك.',
  sourceText: 'نص المصحف',
  sourceTextBody: 'مشروع تنزيل، النص العثماني، الإصدار 1.1. © 2007 إلى 2021 مشروع تنزيل. رخصة المشاع الإبداعي (CC BY 3.0). أُدرج النص كما نُشر دون تغيير.',
  sourceFont: 'خطوط المصحف',
  sourceFontBody: 'خط مجمع الملك فهد لطباعة المصحف الشريف (حفص)، © 2010، مستخدم دون تغيير بموجب رخصته المجانية. خط أميري قرآن، © 2010 إلى 2022 لمؤلفي مشروع أميري قرآن، رخصة SIL للخطوط المفتوحة 1.1.',
  sourcePageFonts: 'خطوط صفحات المصحف',
  sourcePageFontsBody: 'خطوط صفحات مصحف المدينة من إنتاج مجمع الملك فهد لطباعة المصحف الشريف بالمدينة المنورة. هي ملك للمجمع، وتُستخدم كما هي دون تعديل أو مقابل، وتُنزَّل إلى هاتفك عند الحاجة.',
  fontsTitle: 'صفحات المصحف',
  fontsDownloaded: 'تمّ التنزيل',
  fontsCount: (n: string, mb: string) => `${n} من 604 صفحات · ${mb} م.ب`,
  fontsHint: 'تُعرض الصفحات بخط مصحف المدينة، وتُنزَّل صفحات محفوظك تلقائيًا، وأي صفحة أخرى عند فتحها.',
  fontsAll: 'تنزيل المصحف كاملًا',
  fontsSize: (mb: string) => `${mb} م.ب`,
  fontsAllBusy: 'جارٍ تنزيل المصحف كاملًا…',
  fontsAllDone: 'تمّ تنزيل المصحف كاملًا',
  fontsFree: 'تفريغ المساحة',
  fontsFreeTitle: 'تفريغ المساحة؟',
  fontsFreeBody: 'ستُحذف الصفحات المنزّلة من الهاتف، وتُنزَّل مجددًا عند فتحها.',
  fontsFreeConfirm: 'تفريغ',
  sourcePages: 'الصفحات والأجزاء',
  sourcePagesBody: 'تخطيط الأسطر لمصحف المدينة من Quran.com. حدود الصفحات والأجزاء من quran-meta (رخصة MIT).',
  version: 'الإصدار',
  resetAll: 'حذف جميع بياناتي',
  eraseTitle: 'حذف جميع بياناتك؟',
  eraseBody: 'سيُحذف محفوظك وسجل مراجعتك من هذا الهاتف، ولا يمكن التراجع عن ذلك.',
  erase: 'حذف',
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

/** Arabic interface numerals: true for ١٢٣, false for 123. The mushaf itself always uses ١٢٣. */
export const AR_NATIVE_DIGITS = false;
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const arDigits = (n: number | string) =>
  String(n).replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]);

const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_AR = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];

export type I18n = {
  lang: Lang;
  rtl: boolean;
  t: Strings;
  /** A number in the language's digits. */
  n: (value: number) => string;
  /** Goes between two short facts on one line. A middle dot in both languages, since the Arabic interface uses 123. */
  sep: string;
  /** A page amount such as "12 pages", rounded to whole pages. */
  amount: (pages: number) => string;
  /** "6 pages left", for a whole number of pages. */
  left: (pages: number) => string;
  /** "20 of 48 pages". */
  outOf: (part: number, whole: number) => string;
  /** The line under the day's headline: "2 of 12 pages", in Arabic "راجعت 2 من 12 صفحة". */
  reviewedOf: (done: number, planned: number) => string;
  /** "Saturday, Dec 26", written out by hand so the digits never depend on the phone. */
  gregorian: (date: Date) => string;
  surahName: (surah: number) => string;
  portionTitle: (p: Portion) => string;
  /** "Al-Baqarah, pages 2 to 4": part of a surah, by its pages. */
  pagesTitle: (surah: number, first: number, last: number) => string;
  ago: (last: string | null, today: string) => string;
  modeName: (m: Mode) => string;
  /** "7 days", with Arabic plural forms. */
  days: (count: number) => string;
  juzCount: (count: number) => string;
};

export function makeI18n(lang: Lang): I18n {
  const t = lang === 'ar' ? ar : en;
  const n = (value: number) => (lang === 'ar' && AR_NATIVE_DIGITS ? arDigits(value) : String(value));
  const amount = (pages: number) => {
    // Whole pages only. Anything memorized counts as at least one.
    const rounded = pages > 0 ? Math.max(1, Math.round(pages)) : 0;
    if (lang === 'ar') {
      if (rounded === 1) return 'صفحة واحدة';
      if (rounded === 2) return 'صفحتان';
      if (rounded <= 10) return `${n(rounded)} صفحات`;
      return `${n(rounded)} صفحة`;
    }
    return t.pageCount(n(rounded), rounded === 1);
  };
  const outOf = (part: number, whole: number) => {
    if (lang !== 'ar') return t.ofPages(n(part), n(whole), whole === 1);
    // The noun follows the second number: صفحتين for two, صفحات up to ten, صفحة after that.
    const noun = whole === 2 ? 'صفحتين' : whole >= 3 && whole <= 10 ? 'صفحات' : 'صفحة';
    if (whole === 1) return 'صفحة واحدة';
    return whole === 2 ? `${n(part)} من ${noun}` : `${n(part)} من ${n(whole)} ${noun}`;
  };
  const surahName = (s: number) => (lang === 'ar' ? meta.surahs[s - 1].ar : meta.surahs[s - 1].en);
  return {
    lang,
    rtl: lang === 'ar',
    t,
    n,
    sep: ' · ',
    amount,
    left: (pages) => t.pagesLeft(amount(pages)),
    outOf,
    reviewedOf: (done, planned) => (lang === 'ar' ? `تمّت مراجعة ${outOf(done, planned)}` : outOf(done, planned)),
    gregorian: (date) =>
      lang === 'ar'
        ? `${DAYS_AR[date.getDay()]} ${n(date.getDate())} ${MONTHS_AR[date.getMonth()]}`
        : `${DAYS_EN[date.getDay()]}, ${MONTHS_EN[date.getMonth()]} ${n(date.getDate())}`,
    surahName,
    portionTitle: (p) =>
      p.kind === 'short'
        ? t.shortSurahs
        : p.kind === 'juz'
          ? t.juz(n(p.juz))
          : p.kind === 'page'
          ? `${surahName(p.surah)}${lang === 'ar' ? '،' : ','} ${t.page(n(p.firstPage)).toLowerCase()}`
          : surahName(p.surah),
    pagesTitle: (surah, first, last) => {
      const name = surahName(surah);
      if (first === last) return `${name}${lang === 'ar' ? '،' : ','} ${t.page(n(first)).toLowerCase()}`;
      if (lang !== 'ar') return `${name}, pages ${n(first)}–${n(last)}`;
      return last === first + 1 ? `${name}، الصفحتان ${n(first)} و${n(last)}` : `${name}، الصفحات ${n(first)} إلى ${n(last)}`;
    },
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
      if (c === 1) return 'يوم واحد';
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
