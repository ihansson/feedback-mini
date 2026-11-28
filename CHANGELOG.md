# Changelog

## 0.1.0

First release.

- `FeedbackWidget`: pick any element, pin a comment, list, resolve and delete feedback per page or across pages. Picks up changes made to the file by an agent.
- `@ihansson/feedback-mini/next`: `createFeedbackRoute()` reads and writes a local `feedback/feedback.json` with validated input and serialised writes, and answers 404 outside development.
- `DevFeedback` Server Component that renders the widget in development and leaves no client code in production builds.
