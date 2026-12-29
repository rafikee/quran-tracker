/** One line of today's list, as the widget shows it. */
export type WirdWidgetItem = {
  name: string;
  /** True when the name is an Arabic surah name, set in the mushaf's naskh. */
  naskh: boolean;
  /** "296" or "296–299", always written left to right. Empty when the item has no pages to name. */
  pages: string;
  done: boolean;
};

/** What the app hands to the home screen widget. All text is already in the person's language. */
export type WirdWidgetProps = {
  /** True for Arabic: everything is laid out the other way round. */
  rtl: boolean;
  /** "Today's review" */
  title: string;
  /** next: something is waiting. done: the day is complete. waiting: evening, nothing ticked yet. empty: nothing memorized. */
  state: 'next' | 'done' | 'waiting' | 'empty';
  /** The next surah or juz, or the message of the other states. */
  headline: string;
  /** True when the headline is an Arabic surah name. */
  naskh: boolean;
  /** "Page 296" under the headline, or a second line of a message. May be empty. */
  sub: string;
  /** "7 pages left" in the accent colour. May be empty. */
  count: string;
  /** Whole pages: left today, reviewed today and planned for today. */
  left: number;
  done: number;
  total: number;
  /** Where a tap goes: the reader on the next item, or the app. */
  url: string;
  /** Today's list, what is waiting first and what is done after it. */
  items: WirdWidgetItem[];
  /** One-line forms for the Lock Screen. */
  inline: string;
  rect: string;
};

export const emptyWirdProps: WirdWidgetProps = {
  rtl: false,
  title: 'Muraja3a',
  state: 'empty',
  headline: '',
  naskh: false,
  sub: '',
  count: '',
  left: 0,
  done: 0,
  total: 0,
  url: 'muraja3a://',
  items: [],
  inline: '',
  rect: '',
};
