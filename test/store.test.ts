import { describe, expect, it } from "vitest";
import {
  addFeedback,
  emptyFeedbackFile,
  FeedbackValidationError,
  normaliseFeedbackFile,
  parseFeedbackUpdate,
  parseNewFeedback,
  removeFeedback,
  updateFeedback,
} from "../src/store";

const input = {
  comment: "  Rename Journal to Blog  ",
  page: "/blog",
  selector: "nav > a:nth-of-type(4)",
  elementText: "Journal",
  nearestHeading: "",
  offset: { x: 0.3, y: 0.6 },
  pageX: 1118,
  pageY: 46,
  viewport: { width: 1385, height: 961 },
};
const now = new Date("2026-11-28T10:00:00.000Z");

describe("parseNewFeedback", () => {
  it("normalises a valid body", () => {
    expect(parseNewFeedback(input)).toEqual({ ...input, comment: "Rename Journal to Blog" });
  });

  it("requires a comment and a path", () => {
    expect(() => parseNewFeedback({ ...input, comment: "  " })).toThrow(FeedbackValidationError);
    expect(() => parseNewFeedback({ ...input, page: "https://x" })).toThrow(/path/);
    expect(() => parseNewFeedback(null)).toThrow(FeedbackValidationError);
  });

  it("fills in bad geometry and truncates long text", () => {
    const parsed = parseNewFeedback({ ...input, offset: "x", elementText: "a".repeat(500) });
    expect(parsed.offset).toEqual({ x: 0, y: 0 });
    expect(parsed.elementText).toHaveLength(160);
  });
});

describe("parseFeedbackUpdate", () => {
  it("accepts known fields only", () => {
    expect(parseFeedbackUpdate({ id: 2, status: "done", resolution: "Fixed", other: 1 })).toEqual({
      id: 2,
      status: "done",
      resolution: "Fixed",
    });
  });

  it("rejects missing ids and unknown statuses", () => {
    expect(() => parseFeedbackUpdate({ status: "done" })).toThrow(FeedbackValidationError);
    expect(() => parseFeedbackUpdate({ id: 1, status: "closed" })).toThrow(/Status/);
  });
});

describe("add / update / remove", () => {
  it("assigns increasing ids and opens new items", () => {
    const first = addFeedback(emptyFeedbackFile(), parseNewFeedback(input), now);
    const second = addFeedback(first.data, parseNewFeedback(input), now);
    expect(first.item).toMatchObject({ id: 1, status: "open", createdAt: now.toISOString() });
    expect(second.item.id).toBe(2);
    expect(second.data.nextId).toBe(3);
  });

  it("stamps resolvedAt when done and clears it when reopened", () => {
    const { data } = addFeedback(emptyFeedbackFile(), parseNewFeedback(input), now);
    const done = updateFeedback(data, { id: 1, status: "done", resolution: "Renamed" }, now);
    expect(done.item).toMatchObject({
      status: "done",
      resolution: "Renamed",
      resolvedAt: now.toISOString(),
    });
    const reopened = updateFeedback(done.data, { id: 1, status: "open" }, now);
    expect(reopened.item?.resolvedAt).toBeUndefined();
  });

  it("returns null for unknown ids and removes by id", () => {
    const { data } = addFeedback(emptyFeedbackFile(), parseNewFeedback(input), now);
    expect(updateFeedback(data, { id: 99, status: "done" }).item).toBeNull();
    expect(removeFeedback(data, 1).items).toEqual([]);
    expect(removeFeedback(data, 1).nextId).toBe(2);
  });
});

describe("normaliseFeedbackFile", () => {
  it("repairs nextId and drops junk", () => {
    const file = normaliseFeedbackFile({
      nextId: 2,
      items: [{ id: 7, comment: "x" }, { nope: true }, "bad"],
    });
    expect(file.items).toHaveLength(1);
    expect(file.nextId).toBe(8);
  });

  it("returns an empty file for invalid input", () => {
    expect(normaliseFeedbackFile("nope")).toEqual(emptyFeedbackFile());
  });
});
