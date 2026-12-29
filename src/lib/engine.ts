// The review engine. Pure functions, no React and no storage, so it can be
// tested with plain Node (see scripts/engine.test.ts).
//
// One record sits under everything: for each "segment" (one surah's share of
// one mushaf page) we keep the day it was last reviewed. Pages, surahs and juz
// are only different ways of grouping segments, so marking a juz reviewed also
// updates its surahs and pages.

export type Segment = {
  /** Surah number, 1 to 114. */
  s: number;
  /** Mushaf page, 1 to 604. */
  p: number;
  /** Juz, 1 to 30. */
  j: number;
  /** First and last verse, as indexes into the flat verse list. */
  a0: number;
  a1: number;
  /** Size in pages. */
  w: number;
};

export type SurahInfo = { ar: string; en: string; ayahs: number; start: number; basmala: number };

export type QuranMeta = {
  surahs: SurahInfo[];
  pageStarts: number[];
  juzStarts: number[];
  segments: Segment[];
};

/** How the person likes to review. */
export type Mode = 'page' | 'surah' | 'juz';

/** A surah this long or shorter stays whole when reviewing by page. */
export const SHORT_SURAH_PAGES = 1.05;

/** The short surahs, Ad-Duha to An-Nas, can be reviewed as one portion. */
export const SHORT_GROUP_FIRST = 93;
export const SHORT_GROUP_ID = 'short';

export type Portion = {
  id: string;
  kind: 'page' | 'surah' | 'juz' | 'short';
  /** Indexes into meta.segments, in mushaf order. */
  segs: number[];
  /** Size in pages. */
  size: number;
  surah: number;
  juz: number;
  firstPage: number;
  lastPage: number;
  /** Only on the short surahs group: its surahs, so one can be ticked alone. */
  parts?: Portion[];
};

export type Status = 'new' | 'fresh' | 'due' | 'late';

/** Segment key used in storage. Stable even if the data file is rebuilt. */
export const segKey = (g: Segment) => `${g.s}:${g.p}`;

/** Local calendar day as YYYY-MM-DD. */
export function dayString(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Whole days from day a to day b (both YYYY-MM-DD). */
export function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
}

export function surahSizes(meta: QuranMeta): number[] {
  const sizes = new Array(115).fill(0);
  for (const g of meta.segments) sizes[g.s] += g.w;
  return sizes;
}

/**
 * Group the memorized segments into the portions the person reviews.
 * - page: long surahs go page by page, short surahs stay whole. A page shared
 *   by two long surahs is one portion under the first of them.
 * - surah: every surah is one portion.
 * - juz: every juz is one portion (only its memorized part).
 * With groupShort, in page and surah modes, the memorized surahs from Ad-Duha
 * to An-Nas become one portion, as long as there are at least two of them.
 */
export function buildPortions(
  meta: QuranMeta,
  memorized: Record<string, boolean | undefined>,
  mode: Mode,
  groupShort = false
): Portion[] {
  const sizes = mode === 'page' ? surahSizes(meta) : [];
  const shortOnes = new Set<number>();
  if (groupShort && mode !== 'juz') {
    for (const g of meta.segments) if (g.s >= SHORT_GROUP_FIRST && memorized[segKey(g)]) shortOnes.add(g.s);
  }
  const grouping = shortOnes.size >= 2;
  const parts = new Map<number, Portion>();
  const groups = new Map<string, Portion>();
  const order: string[] = [];
  meta.segments.forEach((g, i) => {
    if (!memorized[segKey(g)]) return;
    let id: string;
    let kind: Portion['kind'];
    if (mode === 'juz') {
      id = `j${g.j}`;
      kind = 'juz';
    } else if (grouping && g.s >= SHORT_GROUP_FIRST) {
      id = SHORT_GROUP_ID;
      kind = 'short';
      let part = parts.get(g.s);
      if (!part) {
        part = { id: `s${g.s}`, kind: 'surah', segs: [], size: 0, surah: g.s, juz: g.j, firstPage: g.p, lastPage: g.p };
        parts.set(g.s, part);
      }
      part.segs.push(i);
      part.size += g.w;
      part.lastPage = g.p;
    } else if (mode === 'surah' || sizes[g.s] <= SHORT_SURAH_PAGES) {
      id = `s${g.s}`;
      kind = 'surah';
    } else {
      // One portion per mushaf page. Where a long surah ends and the next
      // begins on the same page, the page is one portion, listed under the
      // surah that comes first on it, so no page is ever shown twice.
      id = `p${g.p}`;
      kind = 'page';
    }
    let p = groups.get(id);
    if (!p) {
      p = { id, kind, segs: [], size: 0, surah: g.s, juz: g.j, firstPage: g.p, lastPage: g.p };
      groups.set(id, p);
      order.push(id);
    }
    p.segs.push(i);
    p.size += g.w;
    p.lastPage = g.p;
  });
  const group = groups.get(SHORT_GROUP_ID);
  if (group) group.parts = [...parts.values()];
  return order.map((id) => groups.get(id)!);
}

/**
 * The day a portion was last fully reviewed: the oldest day among its
 * segments, or null if any of them has never been reviewed.
 */
export function lastReviewed(
  meta: QuranMeta,
  portion: Portion,
  reviews: Record<string, string | undefined>
): string | null {
  let oldest: string | null = null;
  for (const i of portion.segs) {
    const d = reviews[segKey(meta.segments[i])];
    if (!d) return null;
    if (oldest === null || d < oldest) oldest = d;
  }
  return oldest;
}

/**
 * Fresh within one cycle, due within two, late after that.
 */
export function statusOf(last: string | null, today: string, cycleDays: number): Status {
  if (!last) return 'new';
  const age = daysBetween(last, today);
  if (age <= cycleDays) return 'fresh';
  if (age <= cycleDays * 2) return 'due';
  return 'late';
}

export function totalPages(portions: Portion[]): number {
  return portions.reduce((n, p) => n + p.size, 0);
}

export type PlanItem = { portion: Portion; last: string | null; done: boolean };
export type Plan = {
  items: PlanItem[];
  /** Pages reviewed today and pages planned for today. */
  donePages: number;
  plannedPages: number;
  /** The daily amount that the cycle asks for. */
  dailyPages: number;
};

/**
 * Today's wird. A plain rotation: whatever was reviewed today, plus the
 * portions that have waited longest (never reviewed first, then oldest), in
 * mushaf order, until the daily amount is filled. A missed day needs no
 * special handling, because those portions are simply still the oldest.
 */
export function planToday(
  meta: QuranMeta,
  portions: Portion[],
  reviews: Record<string, string | undefined>,
  today: string,
  cycleDays: number
): Plan {
  const dailyPages = totalPages(portions) / Math.max(1, cycleDays);
  const all = portions.map((portion, index) => {
    const last = lastReviewed(meta, portion, reviews);
    return { portion, last, index, done: last !== null && last >= today };
  });
  const done = all.filter((x) => x.done);
  const waiting = all
    .filter((x) => !x.done)
    .sort((a, b) => {
      if (a.last === b.last) return a.index - b.index;
      if (a.last === null) return -1;
      if (b.last === null) return 1;
      return a.last < b.last ? -1 : 1;
    });
  const donePages = done.reduce((n, x) => n + x.portion.size, 0);
  let planned = donePages;
  const picked: typeof all = [];
  for (const x of waiting) {
    const nothingYet = done.length === 0 && picked.length === 0;
    // Take the portion if at least half of it fits in what is left of today.
    if (!nothingYet && planned + x.portion.size / 2 > dailyPages) break;
    picked.push(x);
    planned += x.portion.size;
  }
  const items = [...done, ...picked]
    .sort((a, b) => a.index - b.index)
    .map(({ portion, last, done }) => ({ portion, last, done }));
  // Part of a picked portion may already be done today (a few of the short
  // surahs, say). It counts as reviewed, though the portion stays in the list.
  let partly = 0;
  for (const x of picked) {
    for (const i of x.portion.segs) {
      const g = meta.segments[i];
      const d = reviews[segKey(g)];
      if (d && d >= today) partly += g.w;
    }
  }
  return { items, donePages: donePages + partly, plannedPages: planned, dailyPages };
}

/**
 * Today in whole pages, for the summary card and the widget. The three
 * numbers always agree: done + left = planned.
 */
export function dayCounts(plan: Plan): { planned: number; done: number; left: number; complete: boolean } {
  const complete = plan.items.length > 0 && plan.items.every((x) => x.done);
  const planned = Math.max(1, Math.round(plan.plannedPages));
  let done = complete ? planned : Math.min(planned, Math.round(plan.donePages));
  if (!complete && done >= planned) done = planned - 1;
  return { planned, done, left: planned - done, complete };
}
