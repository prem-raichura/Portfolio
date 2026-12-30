import { beforeEach, describe, expect, it, vi } from "vitest";

const URL = "https://res.cloudinary.com/x/image/upload/v1/a.png";
let asked;

beforeEach(() => {
  asked = [];
  vi.resetModules();
  vi.useFakeTimers();
  vi.stubGlobal("innerWidth", 1440);
  vi.stubGlobal(
    "Image",
    class {
      set src(address) {
        asked.push({ address, image: this });
      }
    }
  );
});

describe("downloads", () => {
  it("asks for a picture once, in the size of the device", async () => {
    const { loadPicture } = await import("../src/detailed/downloads.js");
    const first = loadPicture(URL);
    const second = loadPicture(URL);
    expect(asked.map(({ address }) => address)).toEqual([
      "https://res.cloudinary.com/x/image/upload/w_1400,q_auto,f_auto/v1/a.png",
    ]);
    asked[0].image.onload();
    expect(await first).toBe(await second);
  });

  it("gives up on a picture that takes too long", async () => {
    const { loadPortrait } = await import("../src/detailed/downloads.js");
    const result = expect(loadPortrait(URL)).rejects.toThrow("Too slow");
    vi.advanceTimersByTime(6000);
    await result;
  });

  it("starts the portrait and every picture together, and never fails", async () => {
    vi.stubGlobal("document", { fonts: { load: () => Promise.reject(new Error("no font")) } });
    const { startDownloads } = await import("../src/detailed/downloads.js");
    const entries = [{ pictures: [{ url: URL }] }, { pictures: [{ url: URL.replace("a.png", "b.png") }] }];
    const done = startDownloads({ name: "Prem", portrait: URL, sections: [{ entries }] });
    expect(asked).toHaveLength(3);
    asked.forEach(({ image }) => image.onerror());
    await expect(done).resolves.toHaveLength(4);
  });
});
