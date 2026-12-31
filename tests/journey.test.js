/* global scrollTo, scrollY */
import { beforeEach, describe, expect, it, vi } from "vitest";

// Eight sections as on the page: About is read on the wall, Projects (4) has a list with 13 entries.
const PARTS = [
  { count: 2, isWall: true },
  { count: 3 },
  { count: 6 },
  { count: 14, hasIndex: true },
  { count: 6 },
  { count: 3 },
  { count: 5 },
  { count: 1 },
];
const PROJECTS = 4;
const AWARDS = 5;
const HEIGHT = 800;
const STEP = HEIGHT * 0.75;
const FRAME = 1 / 60;

async function start({ still = false } = {}) {
  vi.resetModules();
  vi.stubGlobal("innerHeight", HEIGHT);
  vi.stubGlobal("innerWidth", 1280);
  vi.stubGlobal("scrollY", 0);
  vi.stubGlobal("scrollTo", (_, y) => vi.stubGlobal("scrollY", Math.max(0, y)));
  vi.stubGlobal("addEventListener", () => {});
  vi.stubGlobal("matchMedia", () => ({ matches: still, addEventListener() {} }));
  const { createJourney } = await import("../src/detailed/scene/journey.js");
  return createJourney(PARTS);
}

const scrollBy = (steps) => scrollTo(0, scrollY + steps * STEP);

// Lets the time pass and calls look() in every frame.
function pass(journey, seconds, look = () => {}) {
  for (let i = 0; i < seconds / FRAME; i++) {
    journey.travel(FRAME);
    look(journey.where());
  }
}

function standAt(journey, n, m) {
  journey.goTo(n, m);
  journey.arrive();
  journey.travel(FRAME);
}

function placeOf(journey) {
  const { from, to, crossing, sinceFront } = journey.where();
  return crossing > 0.5 ? [to, -1] : [from, Math.round(sinceFront * 100) / 100];
}

describe("the way through the detailed page", () => {
  let journey;
  beforeEach(async () => {
    journey = await start();
  });

  it("follows the scrolling slowly and rests at the next stop", () => {
    standAt(journey, 2, 0);
    scrollBy(1);
    pass(journey, 0.5);
    expect(placeOf(journey)[1]).toBeLessThan(0.5);
    pass(journey, 6);
    expect(placeOf(journey)).toEqual([2, 1]);
    expect(journey.isResting).toBe(true);
  });

  it("moves without a jump, however hard the visitor scrolls", () => {
    standAt(journey, 2, 0);
    scrollBy(2);
    let last = 0;
    let largest = 0;
    pass(journey, 8, ({ from, at }) => {
      if (from === 2) largest = Math.max(largest, Math.abs(at - last));
      last = at;
    });
    expect(largest).toBeLessThan(0.05);
  });

  it("never opens a project by scrolling", () => {
    standAt(journey, PROJECTS, 0);
    scrollBy(1);
    const read = new Set();
    pass(journey, 8, ({ from, at }) => from === PROJECTS && read.add(at));
    expect([...read]).toEqual([0]);
    expect(placeOf(journey)).toEqual([AWARDS, -1]);
  });

  it("flies straight to a pressed project and shows no other on the way", () => {
    standAt(journey, PROJECTS, 0);
    journey.open(PROJECTS, 13);
    const seen = new Set();
    pass(journey, 6, ({ at }) => {
      for (let m = 0; m < 14; m++) if (Math.abs(journey.ahead(PROJECTS, m, at)) < 1) seen.add(m);
    });
    expect([...seen].sort((a, b) => a - b)).toEqual([0, 13]);
    expect(journey.reading()).toEqual({ n: PROJECTS, m: 13 });
  });

  it("goes from an open project straight on to Awards", () => {
    standAt(journey, PROJECTS, 7);
    scrollBy(1);
    pass(journey, 8);
    expect(placeOf(journey)).toEqual([AWARDS, -1]);
    scrollBy(-1);
    pass(journey, 8);
    expect(placeOf(journey)).toEqual([PROJECTS, 0]);
  });

  it("closes an open project when the visitor scrolls back, and stays at the list", () => {
    standAt(journey, PROJECTS, 7);
    scrollBy(-1);
    pass(journey, 6);
    expect(placeOf(journey)).toEqual([PROJECTS, 0]);
    expect(journey.reading()).toBe(null);
  });

  it("turns round on the way to a project without starting again", () => {
    standAt(journey, PROJECTS, 0);
    journey.open(PROJECTS, 9);
    pass(journey, 1);
    const { done } = journey.hop;
    journey.open(PROJECTS, 0);
    expect(journey.hop.done).toBeCloseTo(1 - done);
    pass(journey, 6);
    expect(placeOf(journey)).toEqual([PROJECTS, 0]);
  });

  it("goes from section to section by the menu without passing another one", () => {
    standAt(journey, 7, 2);
    journey.visit(3);
    const seen = new Set();
    pass(journey, 8, ({ from, to }) => seen.add(from).add(to));
    expect([...seen].sort()).toEqual([3, 7]);
    expect(placeOf(journey)).toEqual([3, 0]);
    expect(journey.isResting).toBe(true);
  });

  it("opens a project that was pressed while the menu's flight was still coming to rest", () => {
    standAt(journey, 2, 1);
    journey.visit(PROJECTS);
    while (journey.where().isCrossing || journey.where().open < 0.9) journey.travel(FRAME);
    journey.open(PROJECTS, 7);
    pass(journey, 8);
    expect(journey.reading()).toEqual({ n: PROJECTS, m: 7 });
  });

  it("forgets that press when the visitor chooses another section", () => {
    standAt(journey, 2, 1);
    journey.visit(PROJECTS);
    while (journey.where().isCrossing || journey.where().open < 0.5) journey.travel(FRAME);
    journey.open(PROJECTS, 7);
    journey.visit(AWARDS);
    pass(journey, 12);
    expect(journey.reading()).toBe(null);
    expect(placeOf(journey)).toEqual([AWARDS, 0]);
  });

  it("follows the last of two presses in the menu", () => {
    standAt(journey, 2, 0);
    journey.visit(6);
    pass(journey, 0.5);
    journey.visit(3);
    pass(journey, 12);
    expect(placeOf(journey)).toEqual([3, 0]);
  });

  it("reaches the start, the wall and the last section by the menu", () => {
    for (const [n, m] of [
      [8, 0],
      [1, -1],
      [0, -1],
    ]) {
      journey.visit(n);
      pass(journey, 8);
      expect(placeOf(journey)).toEqual([n, m]);
    }
  });

  it("is there at once when the visitor wants no animations", async () => {
    journey = await start({ still: true });
    standAt(journey, PROJECTS, 0);
    journey.open(PROJECTS, 5);
    journey.travel(FRAME);
    expect(journey.reading()).toEqual({ n: PROJECTS, m: 5 });
    journey.visit(2);
    journey.travel(FRAME);
    expect(placeOf(journey)).toEqual([2, 0]);
  });
});
