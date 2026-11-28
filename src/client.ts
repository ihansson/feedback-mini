import type { FeedbackFile, FeedbackItem, FeedbackUpdate, NewFeedback } from "./types";

/** Talks to the local route from `createFeedbackRoute()`. */
export function createHttpClient(endpoint: string) {
  const send = async <T>(init: RequestInit & { query?: string } = {}): Promise<T> => {
    const res = await fetch(endpoint + (init.query ?? ""), {
      cache: "no-store",
      ...init,
      headers: init.body ? { "content-type": "application/json" } : undefined,
    });
    if (!res.ok)
      throw new Error(`feedback-mini: ${init.method ?? "GET"} ${endpoint} ${res.status}`);
    return (await res.json()) as T;
  };
  return {
    list: () => send<FeedbackFile>(),
    create: (input: NewFeedback) =>
      send<FeedbackItem>({ method: "POST", body: JSON.stringify(input) }),
    update: (update: FeedbackUpdate) =>
      send<FeedbackItem>({ method: "PATCH", body: JSON.stringify(update) }),
    remove: (id: number) => send<{ ok: true }>({ method: "DELETE", query: `?id=${id}` }),
  };
}
