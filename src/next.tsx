import type { FeedbackWidgetProps } from "./FeedbackWidget";

export {
  createFeedbackRoute,
  createFileStore,
  DEFAULT_FEEDBACK_FILE,
  type FeedbackRouteHandlers,
  type FeedbackRouteOptions,
  type FeedbackStore,
} from "./server";
export type { FeedbackFile, FeedbackItem, FeedbackStatus } from "./types";

export type DevFeedbackProps = FeedbackWidgetProps;

/**
 * Server Component that renders the widget in development only.
 *
 * The guard must stay a literal `process.env.NODE_ENV` comparison: bundlers
 * replace it at build time and drop the import below, so the widget's client
 * chunk is never emitted for production.
 */
export async function DevFeedback(props: DevFeedbackProps) {
  if (process.env.NODE_ENV !== "development") return null;
  const { FeedbackWidget } = await import("@ianhan/feedback-mini");
  return <FeedbackWidget {...props} />;
}
