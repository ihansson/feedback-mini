import type { FeedbackItem } from "./types";

/** Attribute on the widget's root; anything inside it is ignored when picking. */
export const ROOT_ATTR = "data-feedback-mini";

// Framework-generated ids (React useId, Radix) change between renders.
const UNSTABLE_ID = /^[«:]|^radix-|^_r_|^:r/;

const cleanText = (text: string, max: number) => text.trim().replace(/\s+/g, " ").slice(0, max);

/**
 * A reasonably stable selector: the nearest stable id, then `nth-of-type`
 * steps down to the element. At most 8 steps.
 */
export function selectorFor(el: Element): string {
  const parts: string[] = [];
  let node: Element | null = el;
  while (node && node !== document.body && node !== document.documentElement && parts.length < 8) {
    if (node.id && !UNSTABLE_ID.test(node.id)) {
      parts.unshift(`#${CSS.escape(node.id)}`);
      break;
    }
    const tag = node.tagName.toLowerCase();
    const parent: Element | null = node.parentElement;
    if (!parent) break;
    const current = node;
    const same = Array.from(parent.children).filter((c) => c.tagName === current.tagName);
    parts.unshift(same.length > 1 ? `${tag}:nth-of-type(${same.indexOf(current) + 1})` : tag);
    node = parent;
  }
  if (!parts[0]?.startsWith("#")) parts.unshift("body");
  return parts.join(" > ");
}

export function elementText(el: Element): string {
  return cleanText((el as HTMLElement).innerText ?? el.textContent ?? "", 160);
}

/** Text of the last h1–h3 that starts above `docY` (document coordinates). */
export function nearestHeadingAbove(docY: number): string {
  let best = "";
  for (const h of Array.from(document.querySelectorAll("h1, h2, h3"))) {
    if (h.closest(`[${ROOT_ATTR}]`)) continue;
    const top = h.getBoundingClientRect().top + window.scrollY;
    if (top <= docY + 4) best = elementText(h);
  }
  return best.slice(0, 120);
}

/** Where to draw a pin, in document coordinates. Falls back to the saved click point. */
export function pinPosition(
  item: Pick<FeedbackItem, "selector" | "offset" | "pageX" | "pageY">,
): { x: number; y: number } {
  let el: Element | null = null;
  try {
    el = document.querySelector(item.selector);
  } catch {
    // Invalid selector; use the saved coordinates.
  }
  if (el) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 || r.height > 0) {
      return {
        x: r.left + window.scrollX + item.offset.x * r.width,
        y: r.top + window.scrollY + item.offset.y * r.height,
      };
    }
  }
  return { x: item.pageX, y: item.pageY };
}
