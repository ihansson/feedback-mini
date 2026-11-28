import { addFeedback, emptyFeedbackFile, parseNewFeedback, updateFeedback } from "../src/store";
import type { FeedbackFile } from "../src/types";

/**
 * In-memory stand-in for the local route so the demo runs on a static host.
 * Nothing is persisted; a reload starts over.
 */
let installed = false;

export function installMockApi(endpoint: string, onChange: (data: FeedbackFile) => void) {
  if (installed) return;
  installed = true;
  const page = window.location.pathname;
  let data = emptyFeedbackFile();

  const seed = (comment: string, selector: string, offset = { x: 0.85, y: 0.3 }) => {
    data = addFeedback(
      data,
      parseNewFeedback({
        comment,
        page,
        selector,
        offset,
        elementText: document.querySelector(selector)?.textContent?.trim().slice(0, 160) ?? "",
        nearestHeading: "Ship your next launch in a weekend",
        viewport: { width: window.innerWidth, height: window.innerHeight },
      }),
    ).data;
  };
  seed("Headline feels long. Can we drop “next”?", "#hero-title", { x: 0.92, y: 0.2 });
  seed("Make the primary button the brand pink", "#cta-primary");
  seed("Swap the order of these two cards", "#features > article:nth-of-type(2)", {
    x: 0.9,
    y: 0.1,
  });
  data = updateFeedback(data, {
    id: 2,
    status: "done",
    resolution: "Changed .btn-primary to --pink-500 and added a hover state.",
  }).data;
  onChange(data);

  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === "string" ? input : input.toString(), window.location.href);
    if (url.pathname !== endpoint) return realFetch(input, init);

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
      const id = Number(url.searchParams.get("id"));
      data = { ...data, items: data.items.filter((i) => i.id !== id) };
      result = { ok: true };
    }
    onChange(data);
    return new Response(JSON.stringify(result), {
      headers: { "content-type": "application/json" },
    });
  };
}
