import { FeedbackWidget, type FeedbackWidgetProps } from "./FeedbackWidget";

export type DevFeedbackProps = FeedbackWidgetProps;

/**
 * Renders the widget in development only.
 *
 * The guard must stay a literal `process.env.NODE_ENV` comparison: bundlers replace it
 * at build time, the widget becomes unreachable, and tree-shaking drops it from
 * production client bundles.
 */
export function DevFeedback(props: DevFeedbackProps) {
  if (process.env.NODE_ENV !== "development") return null;
  return <FeedbackWidget {...props} />;
}
