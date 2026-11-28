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

export interface DevFeedbackProps extends FeedbackWidgetProps {
  /** Render the widget. Defaults to `process.env.NODE_ENV === "development"`. */
  enabled?: boolean;
}

/**
 * Server Component that renders the widget in development only. The widget is
 * loaded with a dynamic import, so it never reaches production bundles.
 */
export async function DevFeedback({
  enabled = process.env.NODE_ENV === "development",
  ...props
}: DevFeedbackProps) {
  if (!enabled) return null;
  const { FeedbackWidget } = await import("@ianhan/feedback-mini");
  return <FeedbackWidget {...props} />;
}
