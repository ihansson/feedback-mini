import { afterEach, describe, expect, it } from "vitest";
import { pinPosition, selectorFor } from "../src/dom";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("selectorFor", () => {
  it("walks up with nth-of-type and resolves back to the element", () => {
    document.body.innerHTML = `<main><section><p>a</p><p>b <b>x</b></p></section></main>`;
    const target = document.querySelectorAll("p")[1]!.querySelector("b")!;
    const selector = selectorFor(target);
    expect(selector).toBe("body > main > section > p:nth-of-type(2) > b");
    expect(document.querySelector(selector)).toBe(target);
  });

  it("stops at a stable id and skips generated ones", () => {
    document.body.innerHTML = `<div id="hero"><div id=":r1:"><span>Hi</span></div></div>`;
    expect(selectorFor(document.querySelector("span")!)).toBe("#hero > div > span");
  });
});

describe("pinPosition", () => {
  it("falls back to the saved click point when the selector is gone or invalid", () => {
    const item = { selector: "#missing", offset: { x: 0, y: 0 }, pageX: 12, pageY: 34 };
    expect(pinPosition(item)).toEqual({ x: 12, y: 34 });
    expect(pinPosition({ ...item, selector: "<<" })).toEqual({ x: 12, y: 34 });
  });
});
