import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FeedbackWidget } from "../src";
import { addFeedback, emptyFeedbackFile, parseNewFeedback, updateFeedback } from "../src/store";
import type { FeedbackFile } from "../src/types";

let data: FeedbackFile;

function mockFetch() {
  return vi.fn(async (url: string, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    let result: unknown = data;
    if (method === "POST") {
      const next = addFeedback(data, parseNewFeedback(body));
      data = next.data;
      result = next.item;
    } else if (method === "PATCH") {
      const next = updateFeedback(data, body);
      data = next.data;
      result = next.item;
    } else if (method === "DELETE") {
      const id = Number(new URL(url, "http://x").searchParams.get("id"));
      data = { ...data, items: data.items.filter((i) => i.id !== id) };
      result = { ok: true };
    }
    return new Response(JSON.stringify(result), { status: 200 });
  });
}

beforeEach(() => {
  data = emptyFeedbackFile();
  vi.stubGlobal("fetch", mockFetch());
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("FeedbackWidget", () => {
  it("shows the open count from the endpoint", async () => {
    data = addFeedback(data, parseNewFeedback({ comment: "One", page: "/" })).data;
    render(<FeedbackWidget pollInterval={0} />);
    const toggle = await screen.findByRole("button", { name: /Feedback/ });
    await waitFor(() => expect(toggle.textContent).toContain("1"));
    expect(fetch).toHaveBeenCalledWith(
      "/api/feedback",
      expect.objectContaining({ cache: "no-store" }),
    );
  });

  it("picks an element, saves a comment and marks it done", async () => {
    const target = document.createElement("h2");
    target.textContent = "Pricing";
    document.body.appendChild(target);

    render(<FeedbackWidget pollInterval={0} defaultOpen endpoint="/dev/feedback" />);
    fireEvent.click(await screen.findByRole("button", { name: /Add feedback/ }));
    expect(screen.getByRole("status").textContent).toMatch(/Click anything/);

    await act(async () => {
      fireEvent.click(target);
    });
    const textarea = await screen.findByRole("textbox", { name: "Feedback comment" });
    fireEvent.change(textarea, { target: { value: "Make this bigger" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
    });

    await waitFor(() => expect(data.items).toHaveLength(1));
    expect(data.items[0]).toMatchObject({
      comment: "Make this bigger",
      page: "/",
      selector: "body > h2",
      elementText: "Pricing",
      status: "open",
    });
    expect(await screen.findByText("Make this bigger")).toBeTruthy();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Mark #1 done" }));
    });
    await waitFor(() => expect(data.items[0]?.status).toBe("done"));
  });

  it("explains when the endpoint is unreachable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("", { status: 404 })),
    );
    render(<FeedbackWidget pollInterval={0} defaultOpen />);
    expect((await screen.findByRole("alert")).textContent).toMatch(
      /Couldn.t reach \/api\/feedback/,
    );
  });

  it("refreshes immediately when the window regains focus", async () => {
    render(<FeedbackWidget pollInterval={60_000} />);
    const toggle = await screen.findByRole("button", { name: /Feedback/ });
    const before = (fetch as ReturnType<typeof vi.fn>).mock.calls.length;

    data = addFeedback(data, parseNewFeedback({ comment: "Agent note", page: "/" })).data;
    await act(async () => {
      window.dispatchEvent(new Event("focus"));
    });
    await waitFor(() =>
      expect((fetch as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThan(before),
    );
    await waitFor(() => expect(toggle.textContent).toContain("1"));
  });
});
