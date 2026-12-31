import { beforeEach, describe, expect, it, vi } from "vitest";
import { announceArrival, isInFrame, portraitReady, showContent, takeArrival } from "../src/lib/arrival.js";

const CONTENT = { portfolio: { profile: { headline: "A headline" } } };
const frameWith = (shownContent) => ({ contentWindow: { shownContent } });

function stubStorage(kept = new Map()) {
  vi.stubGlobal("sessionStorage", {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => kept.set(key, String(value)),
    removeItem: (key) => kept.delete(key),
  });
}

function stubWindow({ inFrame }) {
  const page = {};
  page.parent = inFrame ? {} : page;
  vi.stubGlobal("window", page);
  return page;
}

beforeEach(() => {
  stubStorage();
  vi.stubGlobal("document", { createElement: () => ({}), head: { append: vi.fn() } });
  vi.stubGlobal("addEventListener", vi.fn());
});

describe("coming back to the front page", () => {
  it("hands over the content that the frame showed, once", () => {
    announceArrival(frameWith(CONTENT));
    expect(takeArrival()).toEqual(CONTENT);
    expect(takeArrival()).toBeNull();
  });

  it("is an ordinary visit without a flight before it", () => {
    expect(takeArrival()).toBeNull();
  });

  it("is an ordinary visit if the frame had no content", () => {
    announceArrival(frameWith(undefined));
    expect(takeArrival()).toBeNull();
  });

  it("is an ordinary visit if the browser keeps nothing", () => {
    const refuse = () => {
      throw new Error("SecurityError");
    };
    vi.stubGlobal("sessionStorage", { getItem: refuse, setItem: refuse, removeItem: refuse });
    expect(() => announceArrival(frameWith(CONTENT))).not.toThrow();
    expect(takeArrival()).toBeNull();
  });
});

describe("the frame", () => {
  it("leaves its content for the page around it", () => {
    const page = stubWindow({ inFrame: true });
    showContent(CONTENT);
    expect(isInFrame()).toBe(true);
    expect(page.shownContent).toBe(CONTENT);
  });

  it("is not there on an ordinary visit", () => {
    const page = stubWindow({ inFrame: false });
    showContent(CONTENT);
    expect(isInFrame()).toBe(false);
    expect(page).not.toHaveProperty("shownContent");
  });
});

describe("the portrait", () => {
  it("does not hold up the page for long, or if it cannot load", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("Image", class { decode = () => new Promise(() => {}); });
    const slow = portraitReady("portrait.jpg");
    await vi.advanceTimersByTimeAsync(400);
    await expect(slow).resolves.toBeUndefined();
    vi.useRealTimers();
    vi.stubGlobal("Image", class { decode = () => Promise.reject(new Error("broken")); });
    await expect(portraitReady("portrait.jpg")).resolves.toBeUndefined();
    await expect(portraitReady("")).resolves.toBeUndefined();
  });
});
