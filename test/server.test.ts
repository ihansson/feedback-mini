// @vitest-environment node
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createFeedbackRoute, createFileStore } from "../src/server";

const URL_BASE = "http://localhost:3000/api/feedback";
const body = {
  comment: "Make this bigger",
  page: "/",
  selector: "h1",
  elementText: "Hello",
  nearestHeading: "Hello",
  offset: { x: 0.5, y: 0.5 },
  pageX: 10,
  pageY: 20,
  viewport: { width: 1200, height: 800 },
};
const req = (method: string, data?: unknown, query = "") =>
  new Request(URL_BASE + query, {
    method,
    body: data === undefined ? undefined : JSON.stringify(data),
    headers: { "content-type": "application/json" },
  });

let dir: string;
let file: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "feedback-mini-"));
  file = path.join(dir, "nested", "feedback.json");
});
afterEach(() => rm(dir, { recursive: true, force: true }));

describe("createFeedbackRoute", () => {
  it("answers 404 when disabled", async () => {
    const route = createFeedbackRoute({ file, enabled: false });
    for (const method of ["GET", "POST", "PATCH", "DELETE"] as const) {
      expect((await route[method](req(method))).status).toBe(404);
    }
  });

  it("is disabled outside development by default", async () => {
    const route = createFeedbackRoute({ file });
    expect((await route.GET(req("GET"))).status).toBe(404);
  });

  it("creates, updates, lists and deletes items in the JSON file", async () => {
    const route = createFeedbackRoute({ file, enabled: true });

    const created = await route.POST(req("POST", body));
    expect(created.status).toBe(201);
    expect(await created.json()).toMatchObject({ id: 1, status: "open" });

    const patched = await route.PATCH(req("PATCH", { id: 1, status: "done", resolution: "Done" }));
    expect(await patched.json()).toMatchObject({ status: "done", resolution: "Done" });

    const onDisk = JSON.parse(await readFile(file, "utf8"));
    expect(onDisk.nextId).toBe(2);
    expect(onDisk.items[0]).toMatchObject({ comment: "Make this bigger", status: "done" });

    expect((await route.DELETE(req("DELETE", undefined, "?id=1"))).status).toBe(200);
    expect((await (await route.GET(req("GET"))).json()).items).toEqual([]);
  });

  it("validates input", async () => {
    const route = createFeedbackRoute({ file, enabled: true });
    expect((await route.POST(req("POST", { ...body, comment: "" }))).status).toBe(400);
    expect((await route.PATCH(req("PATCH", { id: 5, status: "done" }))).status).toBe(404);
    expect((await route.DELETE(req("DELETE"))).status).toBe(400);
    const bad = new Request(URL_BASE, { method: "POST", body: "{nope" });
    expect((await route.POST(bad)).status).toBe(400);
  });

  it("serialises concurrent writes", async () => {
    const route = createFeedbackRoute({ file, enabled: true });
    await Promise.all(Array.from({ length: 10 }, () => route.POST(req("POST", body))));
    const data = await createFileStore(file).read();
    expect(data.items.map((i) => i.id).sort((a, b) => a - b)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
    expect(data.nextId).toBe(11);
  });

  it("treats an empty feedback file as empty instead of failing", async () => {
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, "  \n", "utf8");
    const route = createFeedbackRoute({ file, enabled: true });
    const res = await route.GET(req("GET"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ nextId: 1, items: [] });
  });
});
