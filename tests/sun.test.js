import { describe, expect, it } from "vitest";
import { sunAt, todayAt } from "../src/detailed/scene/sun.js";

const at = (isoTime) => sunAt(Date.parse(`${isoTime}+05:30`));

describe("sunAt", () => {
  it("stands almost straight above Gandhinagar at noon in June, and low at noon in December", () => {
    expect(at("2026-06-21T12:41").height).toBeCloseTo(89.8, 0);
    expect(at("2026-12-21T12:37").height).toBeCloseTo(43.3, 0);
  });

  it("is under the horizon at night", () => {
    expect(at("2026-06-21T00:30").height).toBeLessThan(-30);
    expect(at("2026-12-21T21:00").height).toBeLessThan(-30);
  });

  it("rises and sets at the right time", () => {
    expect(at("2026-12-21T06:55").height).toBeLessThan(0);
    expect(at("2026-12-21T07:35").height).toBeGreaterThan(0);
    expect(at("2026-12-21T17:45").height).toBeGreaterThan(0);
    expect(at("2026-12-21T18:15").height).toBeLessThan(0);
  });

  it("knows morning from afternoon", () => {
    expect(at("2026-03-10T09:00").hourAngle).toBeLessThan(0);
    expect(at("2026-03-10T16:00").hourAngle).toBeGreaterThan(0);
  });
});

describe("todayAt", () => {
  it("counts the day in India, not in UTC", () => {
    const lateEvening = Date.parse("2026-12-30T01:00+05:30"); // still the 29th in UTC
    expect(new Date(todayAt(15, lateEvening)).toISOString()).toBe("2026-12-30T09:30:00.000Z");
  });
});
