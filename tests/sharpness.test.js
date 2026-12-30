import { describe, expect, it } from "vitest";
import { watchSpeed } from "../src/detailed/scene/sharpness.js";

// Runs the watcher for some seconds. frameTime: seconds a frame takes at a level
function play(watch, seconds, frameTime) {
  let level = 0;
  for (let time = 0; time < seconds; ) {
    const step = frameTime(level);
    level = watch(step);
    time += step;
  }
  return level;
}

describe("sharpness", () => {
  it("stays full on a fast device", () => {
    expect(play(watchSpeed(4), 60, () => 1 / 60)).toBe(0);
  });

  it("goes down until the movement is smooth, and no further", () => {
    expect(play(watchSpeed(4), 60, (level) => [0.04, 0.028, 0.017, 0.012][level])).toBe(2);
  });

  it("tries a second step when the screen hides what the first one brought", () => {
    expect(play(watchSpeed(4), 60, (level) => [2 / 60, 2 / 60, 1 / 60, 1 / 60][level])).toBe(2);
  });

  it("goes back when a step does not help, as on a phone that saves its battery", () => {
    expect(play(watchSpeed(4), 60, () => 1 / 30)).toBe(0);
  });

  it("stops at the last level", () => {
    expect(play(watchSpeed(3), 60, (level) => [0.2, 0.12, 0.08][level])).toBe(2);
  });

  it("ignores one slow moment and the time in another tab", () => {
    const watch = watchSpeed(4);
    play(watch, 3, () => 1 / 60);
    for (let i = 0; i < 25; i++) watch(0.1);
    for (let i = 0; i < 100; i++) watch(20);
    expect(play(watch, 10, () => 1 / 60)).toBe(0);
  });
});
