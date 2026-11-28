# @ihansson/feedback-mini

[![npm](https://img.shields.io/npm/v/@ihansson/feedback-mini)](https://www.npmjs.com/package/@ihansson/feedback-mini)
[![CI](https://github.com/ihansson/feedback-mini/actions/workflows/ci.yml/badge.svg)](https://github.com/ihansson/feedback-mini/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/@ihansson/feedback-mini)](./LICENSE)

Click any element on localhost, pin a comment to it, and let your coding agent work through the list. Feedback lives in a plain `feedback/feedback.json` next to your code. There are no accounts, no SaaS and nothing deployed.

**[UI demo →](https://ihansson.github.io/feedback-mini/)** (nothing is saved in the demo)

![Picking an element and writing a comment, with the resulting feedback.json alongside](./docs/images/pick-and-comment.png)

![A resolved pin showing the note the agent left](./docs/images/resolved-pin.png)

## Why

Telling an agent "the second button under the third heading on the blog page" is slow and vague. With this widget you click the element and type. Each item records the page, a CSS selector, the element's text, the nearest heading, the click position and the viewport, which is everything an agent needs to find it. When the agent fixes something, it sets the item to `done` and leaves a one-line `resolution`. The widget polls the file, so the pin turns green while you watch.

**It is local-only by design.** The route answers 404 unless `NODE_ENV` is `development`, and `DevFeedback` is stripped from production builds, so no widget code ships to your users.

## Install

```sh
npm install @ihansson/feedback-mini
```

Install it as a regular dependency: your layout and route import it, so it has to resolve during `next build`, even though nothing from it runs in production.

## Next.js (App Router)

**1. Add the route** that reads and writes the JSON file:

```ts
// app/api/feedback/route.ts
import { createFeedbackRoute } from "@ihansson/feedback-mini/next";

export const { GET, POST, PATCH, DELETE } = createFeedbackRoute();
```

**2. Render the widget** in your root layout:

```tsx
// app/layout.tsx
import { DevFeedback } from "@ihansson/feedback-mini/next";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <DevFeedback />
      </body>
    </html>
  );
}
```

**3. Tell your agent about it** by adding this to `AGENTS.md`, `CLAUDE.md` or `.cursor/rules`:

```md
## On-page feedback

In development a Feedback button lets the user pin comments to elements on any page. They're stored in `feedback/feedback.json`.

When asked to work through feedback:

- Read `feedback/feedback.json` and work on items with `"status": "open"`. Each has the `page`, a CSS `selector`, the `elementText` and `nearestHeading` to locate it.
- When an item is done, set `"status": "done"`, add a short `"resolution"` saying what changed, and set `"resolvedAt"` to an ISO timestamp. Leave items you didn't finish open, and say why in `resolution` if useful.
- Refer to items by `#id` when reporting back.
```

Then say "work through the open feedback" and watch the pins turn green.

Whether you commit `feedback/feedback.json` is up to you. Committing it lets you review feedback in PRs; add it to `.gitignore` to keep it personal.

## API

### `<DevFeedback>` (from `@ihansson/feedback-mini/next`)

Renders `<FeedbackWidget>` when `NODE_ENV` is `development` and nothing otherwise. The check is replaced at build time, so production bundles contain no widget code. Use it in Server or Client Components; it accepts the same props as `FeedbackWidget`.

### `<FeedbackWidget>` (from `@ihansson/feedback-mini`)

The client component itself, for use with your own dev-only guard.

| Prop           | Type                              | Default           | Description                                            |
| -------------- | --------------------------------- | ----------------- | ------------------------------------------------------ |
| `endpoint`     | `string`                          | `"/api/feedback"` | Where the route lives.                                 |
| `position`     | `"bottom-right" \| "bottom-left"` | `"bottom-right"`  | Corner for the button and panel.                       |
| `accentColor`  | `string`                          | `#ff4d94`         | Pins and primary buttons.                              |
| `pollInterval` | `number`                          | `5000`            | How often to re-read the file, in ms. `0` disables it. |
| `zIndex`       | `number`                          | `2147483000`      | Base z-index for the overlay.                          |
| `defaultOpen`  | `boolean`                         | `false`           | Start with the panel open.                             |

Keyboard: <kbd>Esc</kbd> cancels picking or a draft, and <kbd>⌘</kbd>/<kbd>Ctrl</kbd> + <kbd>Enter</kbd> saves.

### `createFeedbackRoute(options?)` (from `@ihansson/feedback-mini/next`)

Returns `{ GET, POST, PATCH, DELETE }` handlers built on the Web `Request`/`Response` API.

| Option    | Type      | Default                                  | Description                             |
| --------- | --------- | ---------------------------------------- | --------------------------------------- |
| `file`    | `string`  | `"feedback/feedback.json"`               | Path relative to the working directory. |
| `enabled` | `boolean` | `process.env.NODE_ENV === "development"` | Every method answers 404 when false.    |

Input is validated and truncated, and writes are serialised and atomic (written to a temp file, then renamed), so rapid clicks and agent edits don't corrupt the file.

### File format

```json
{
  "nextId": 3,
  "items": [
    {
      "id": 2,
      "status": "done",
      "comment": "Make the primary button the brand pink",
      "page": "/",
      "selector": "#cta-primary",
      "elementText": "Start free",
      "nearestHeading": "Ship your next launch in a weekend",
      "offset": { "x": 0.85, "y": 0.3 },
      "pageX": 412,
      "pageY": 380,
      "viewport": { "width": 1440, "height": 900 },
      "createdAt": "2026-11-28T10:12:00.000Z",
      "resolution": "Changed .btn-primary to --pink-500 and added a hover state.",
      "resolvedAt": "2026-11-28T10:20:00.000Z"
    }
  ]
}
```

The types are exported as `FeedbackFile` and `FeedbackItem`.

## Development

```sh
pnpm install
pnpm demo      # UI demo with an in-memory mock of the route
pnpm test
pnpm build
```

## License

[MIT](./LICENSE) © Ian Hansson
