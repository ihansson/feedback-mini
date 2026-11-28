export {
  createFeedbackRoute,
  createFileStore,
  DEFAULT_FEEDBACK_FILE,
  type FeedbackRouteHandlers,
  type FeedbackRouteOptions,
  type FeedbackStore,
} from "./server";
export type { FeedbackFile, FeedbackItem, FeedbackStatus } from "./types";

// Re-exported through the package's client entry so the "use client" boundary stays intact.
export { DevFeedback, type DevFeedbackProps } from "@ihansson/feedback-mini";
