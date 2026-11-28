import type { FeedbackFile, FeedbackItem, FeedbackUpdate, NewFeedback } from "./types";

export const emptyFeedbackFile = (): FeedbackFile => ({ nextId: 1, items: [] });

export class FeedbackValidationError extends Error {}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const str = (v: unknown, max: number): string => (typeof v === "string" ? v.slice(0, max) : "");
const point = (v: unknown, a: string, b: string) => {
  const o = isObject(v) ? v : {};
  return { [a]: isNumber(o[a]) ? o[a] : 0, [b]: isNumber(o[b]) ? o[b] : 0 };
};

/** Validates and normalises a request body from the widget. */
export function parseNewFeedback(body: unknown): NewFeedback {
  if (!isObject(body)) throw new FeedbackValidationError("Body must be an object");
  const comment = str(body.comment, 4000).trim();
  if (!comment) throw new FeedbackValidationError("Comment is required");
  const page = str(body.page, 500);
  if (!page.startsWith("/")) throw new FeedbackValidationError("Page must be a path");

  return {
    comment,
    page,
    selector: str(body.selector, 1000),
    elementText: str(body.elementText, 160),
    nearestHeading: str(body.nearestHeading, 120),
    offset: point(body.offset, "x", "y") as NewFeedback["offset"],
    pageX: isNumber(body.pageX) ? body.pageX : 0,
    pageY: isNumber(body.pageY) ? body.pageY : 0,
    viewport: point(body.viewport, "width", "height") as NewFeedback["viewport"],
  };
}

export function parseFeedbackUpdate(body: unknown): FeedbackUpdate {
  if (!isObject(body) || !isNumber(body.id)) {
    throw new FeedbackValidationError("An id is required");
  }
  const update: FeedbackUpdate = { id: body.id };
  if (body.status !== undefined) {
    if (body.status !== "open" && body.status !== "done") {
      throw new FeedbackValidationError('Status must be "open" or "done"');
    }
    update.status = body.status;
  }
  if (typeof body.comment === "string") update.comment = body.comment.slice(0, 4000);
  if (typeof body.resolution === "string") update.resolution = body.resolution.slice(0, 2000);
  return update;
}

export function addFeedback(
  data: FeedbackFile,
  input: NewFeedback,
  now = new Date(),
): { data: FeedbackFile; item: FeedbackItem } {
  const item: FeedbackItem = {
    ...input,
    comment: input.comment.trim(),
    id: data.nextId,
    status: "open",
    createdAt: now.toISOString(),
  };
  return { data: { nextId: data.nextId + 1, items: [...data.items, item] }, item };
}

export function updateFeedback(
  data: FeedbackFile,
  update: FeedbackUpdate,
  now = new Date(),
): { data: FeedbackFile; item: FeedbackItem | null } {
  let updated: FeedbackItem | null = null;
  const items = data.items.map((item) => {
    if (item.id !== update.id) return item;
    const next = { ...item };
    if (update.comment !== undefined) next.comment = update.comment.trim();
    if (update.resolution !== undefined) next.resolution = update.resolution;
    if (update.status && update.status !== item.status) {
      next.status = update.status;
      if (update.status === "done") next.resolvedAt = now.toISOString();
      else delete next.resolvedAt;
    }
    updated = next;
    return next;
  });
  return { data: { ...data, items }, item: updated };
}

export function removeFeedback(data: FeedbackFile, id: number): FeedbackFile {
  return { ...data, items: data.items.filter((item) => item.id !== id) };
}

/** Accepts anything that looks like a feedback file; repairs `nextId`. */
export function normaliseFeedbackFile(raw: unknown): FeedbackFile {
  if (!isObject(raw) || !Array.isArray(raw.items)) return emptyFeedbackFile();
  const items = raw.items.filter(
    (i): i is FeedbackItem => isObject(i) && isNumber(i.id) && typeof i.comment === "string",
  );
  const maxId = items.reduce((m, i) => Math.max(m, i.id), 0);
  const nextId = isNumber(raw.nextId) ? Math.max(raw.nextId, maxId + 1) : maxId + 1;
  return { nextId, items };
}
