import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "../api/portfolio.js";
import { POST } from "../api/track.js";

const fetchMock = vi.fn();
const post = (body) =>
  POST(new Request("http://localhost/api/track", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }));

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("PORTOS_API_KEY", "test-key");
  vi.stubEnv("PORTOS_BASE_URL", "https://portos.test");
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  fetchMock.mockReset();
});

describe("GET /api/portfolio", () => {
  it("returns the PortOS data with cache headers, using the secret key", async () => {
    fetchMock.mockResolvedValue(Response.json({ portfolio: { profile: { name: "Prem" } } }));
    const response = await GET();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ portfolio: { profile: { name: "Prem" } } });
    expect(response.headers.get("Cache-Control")).toContain("stale-if-error");
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("https://portos.test/api/public");
    expect(options.headers["x-api-key"]).toBe("test-key");
  });

  it.each([
    ["PortOS answers with an error", () => fetchMock.mockResolvedValue(Response.json({ error: "secret detail" }, { status: 401 }))],
    ["PortOS can't be reached", () => fetchMock.mockRejectedValue(new Error("network"))],
    [
      "the key is missing",
      () => {
        vi.stubEnv("PORTOS_API_KEY", "");
        fetchMock.mockResolvedValue(Response.json({}));
      },
    ],
  ])("answers 502 without caching or details when %s", async (_name, arrange) => {
    arrange();
    const response = await GET();
    expect(response.status).toBe(502);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ error: "portfolio_unavailable" });
  });
});

describe("POST /api/track", () => {
  it.each(["github-click", "live-demo-click", "resume-download"])("forwards %s with only the expected fields", async (event) => {
    fetchMock.mockResolvedValue(Response.json({ success: true }));
    const response = await post({
      event,
      path: "/",
      source: "direct",
      projectSlug: "sheetwatch",
      title: "x".repeat(500),
      extra: 1,
    });

    expect(response.status).toBe(204);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(`https://portos.test/api/analytics/${event}`);
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual({
      path: "/",
      source: "direct",
      project_slug: "sheetwatch",
      metadata: { title: "x".repeat(200) },
    });
  });

  it.each([[{ event: "delete-everything" }], [{ event: "../public" }], [{}], ["null"], ["not json"]])(
    "rejects %j without calling PortOS",
    async (body) => {
      expect((await post(body)).status).toBe(400);
      expect(fetchMock).not.toHaveBeenCalled();
    }
  );

  it("still answers 204 when PortOS fails", async () => {
    fetchMock.mockRejectedValue(new Error("network"));
    expect((await post({ event: "resume-download" })).status).toBe(204);
  });
});
