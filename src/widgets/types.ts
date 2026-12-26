/** What the app hands to the home screen widget. All text is already in the person's language. */
export type WirdWidgetProps = {
  /** "Today's review" */
  title: string;
  /** Pages reviewed today, and pages planned for today. */
  done: number;
  total: number;
  /** "9 pages left", or the completed message. */
  status: string;
  /** Name of the next portion to review, or empty when finished. */
  next: string;
  /** True for Arabic: the words sit on the right and the ring on the left. */
  rtl: boolean;
};

export const emptyWirdProps: WirdWidgetProps = { title: 'Muraja3a', done: 0, total: 0, status: '', next: '', rtl: false };
