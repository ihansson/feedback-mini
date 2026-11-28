export type FeedbackStatus = "open" | "done";

export interface FeedbackItem {
  id: number;
  status: FeedbackStatus;
  comment: string;
  /** Pathname of the page, e.g. `/blog/my-post`. */
  page: string;
  /** CSS selector for the clicked element. */
  selector: string;
  /** Visible text of the clicked element, trimmed to 160 characters. */
  elementText: string;
  /** Nearest heading above the click, for context. */
  nearestHeading: string;
  /** Click position within the element, 0..1 on each axis. */
  offset: { x: number; y: number };
  /** Click position in document pixels, used when the selector no longer matches. */
  pageX: number;
  pageY: number;
  viewport: { width: number; height: number };
  createdAt: string;
  /** Short note from whoever resolved it. */
  resolution?: string;
  resolvedAt?: string;
}

export interface FeedbackFile {
  nextId: number;
  items: FeedbackItem[];
}

/** What the widget sends when a comment is saved. */
export type NewFeedback = Omit<
  FeedbackItem,
  "id" | "status" | "createdAt" | "resolution" | "resolvedAt"
>;

export type FeedbackUpdate = Partial<Pick<FeedbackItem, "status" | "comment" | "resolution">> & {
  id: number;
};
