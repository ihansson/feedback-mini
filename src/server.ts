import { promises as fs } from "node:fs";
import path from "node:path";
import {
  addFeedback,
  emptyFeedbackFile,
  FeedbackValidationError,
  normaliseFeedbackFile,
  parseFeedbackUpdate,
  parseNewFeedback,
  removeFeedback,
  updateFeedback,
} from "./store";
import type { FeedbackFile } from "./types";

export const DEFAULT_FEEDBACK_FILE = path.join("feedback", "feedback.json");

export interface FeedbackStore {
  readonly file: string;
  read(): Promise<FeedbackFile>;
  /** Runs `fn` against the latest data and writes the result, one change at a time. */
  update<T>(fn: (data: FeedbackFile) => { data: FeedbackFile; result: T }): Promise<T>;
}

const queues = new Map<string, Promise<unknown>>();

export function createFileStore(file = DEFAULT_FEEDBACK_FILE): FeedbackStore {
  const absolute = path.resolve(process.cwd(), file);

  const read = async (): Promise<FeedbackFile> => {
    try {
      const raw = await fs.readFile(absolute, "utf8");
      if (!raw.trim()) return emptyFeedbackFile();
      return normaliseFeedbackFile(JSON.parse(raw));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return emptyFeedbackFile();
      throw error;
    }
  };

  const write = async (data: FeedbackFile) => {
    await fs.mkdir(path.dirname(absolute), { recursive: true });
    const tmp = `${absolute}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(data, null, 2) + "\n", "utf8");
    await fs.rename(tmp, absolute);
  };

  return {
    file: absolute,
    read,
    update(fn) {
      const run = (queues.get(absolute) ?? Promise.resolve()).then(async () => {
        const { data, result } = fn(await read());
        await write(data);
        return result;
      });
      queues.set(
        absolute,
        run.catch(() => {}),
      );
      return run;
    },
  };
}

export interface FeedbackRouteOptions {
  /** Path to the JSON file, relative to the working directory. Defaults to `feedback/feedback.json`. */
  file?: string;
  /** Serve requests. Defaults to `process.env.NODE_ENV === "development"`. */
  enabled?: boolean;
  /** Custom storage, mainly for tests. */
  store?: FeedbackStore;
}

type Handler = (request: Request) => Promise<Response>;

export interface FeedbackRouteHandlers {
  GET: Handler;
  POST: Handler;
  PATCH: Handler;
  DELETE: Handler;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

/**
 * Route handlers for the widget, built on the Web `Request`/`Response` API.
 * Every method answers 404 unless enabled, so nothing is exposed in production.
 */
export function createFeedbackRoute(options: FeedbackRouteOptions = {}): FeedbackRouteHandlers {
  const enabled = options.enabled ?? process.env.NODE_ENV === "development";
  let store = options.store;
  const getStore = () => (store ??= createFileStore(options.file));

  const guard =
    (handler: Handler): Handler =>
    async (request) => {
      if (!enabled) return json({ error: "Not found" }, 404);
      try {
        return await handler(request);
      } catch (error) {
        if (error instanceof FeedbackValidationError) return json({ error: error.message }, 400);
        if (error instanceof SyntaxError) return json({ error: "Invalid JSON" }, 400);
        throw error;
      }
    };

  return {
    GET: guard(async () => json(await getStore().read())),

    POST: guard(async (request) => {
      const input = parseNewFeedback(await request.json());
      const item = await getStore().update((data) => {
        const next = addFeedback(data, input);
        return { data: next.data, result: next.item };
      });
      return json(item, 201);
    }),

    PATCH: guard(async (request) => {
      const update = parseFeedbackUpdate(await request.json());
      const item = await getStore().update((data) => {
        const next = updateFeedback(data, update);
        return { data: next.data, result: next.item };
      });
      return item ? json(item) : json({ error: "Not found" }, 404);
    }),

    DELETE: guard(async (request) => {
      const raw = new URL(request.url).searchParams.get("id");
      const id = raw ? Number(raw) : Number.NaN;
      if (!Number.isInteger(id)) throw new FeedbackValidationError("An id is required");
      await getStore().update((data) => ({ data: removeFeedback(data, id), result: null }));
      return json({ ok: true });
    }),
  };
}
