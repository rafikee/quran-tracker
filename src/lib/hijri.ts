// The Hijri date, from the phone's own Umm al-Qura calendar. Nothing is
// downloaded. Umm al-Qura is calculated, so it can sit a day away from a
// local moon sighting.

const MONTHS_EN = [
  'Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Ula', 'Jumada al-Akhirah',
  'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhul Qadah', 'Dhul Hijjah',
];
const MONTHS_AR = [
  'محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة',
  'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة',
];

export type Hijri = { day: number; month: number; year: number };

/** Day, month (1 to 12) and year, or null where the phone cannot work it out. */
export function hijriOf(date: Date): Hijri | null {
  try {
    const parts = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura-nu-latn', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    }).formatToParts(date);
    const num = (type: string) => Number(parts.find((p) => p.type === type)?.value.replace(/[^0-9]/g, ''));
    const h = { day: num('day'), month: num('month'), year: num('year') };
    // A phone that ignores the calendar hands back the Gregorian date.
    if (!(h.day >= 1 && h.day <= 30 && h.month >= 1 && h.month <= 12 && h.year > 1300 && h.year < 1700)) return null;
    return h;
  } catch {
    return null;
  }
}

/** "17 Rajab 1448", or the same in Arabic. `n` writes a number in the interface's digits. */
export function hijriLabel(date: Date, lang: 'en' | 'ar', n: (value: number) => string): string | null {
  const h = hijriOf(date);
  if (!h) return null;
  const month = (lang === 'ar' ? MONTHS_AR : MONTHS_EN)[h.month - 1];
  return `${n(h.day)} ${month} ${n(h.year)}`;
}
