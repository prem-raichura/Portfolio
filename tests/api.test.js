import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "../api/portfolio.js";
import { POST } from "../api/track.js";
import { visitSource } from "../src/services/portfolioApi.js";

const fetchMock = vi.fn();
const VISITOR = {
  "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Version/19.0 Mobile/15E148 Safari/604.1",
  "x-vercel-ip-country": "IN",
  "x-real-ip": "203.0.113.7",
};
const post = (body, headers = VISITOR) =>
  POST(
    new Request("http://localhost/api/track", {
      method: "POST",
      headers,
      body: typeof body === "string" ? body : JSON.stringify(body),
    })
  );
const sent = () => fetchMock.mock.calls.map(([url, options]) => [url.split("/").pop(), JSON.parse(options.body)]);

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("PORTOS_API_KEY", "test-key");
  vi.stubEnv("PORTOS_BASE_URL", "https://portos.test");
  vi.stubEnv("VERCEL_ENV", "production");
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
    expect(options.headers["x-track-visit"]).toBe("false"); // a cached answer is not a visit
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
  it.each([
    ["visit", "portfolio-visit"],
    ["github-click", "github-click"],
    ["live-demo-click", "live-demo-click"],
    ["project-click", "project-click"],
    ["resume-download", "resume-download"],
    ["email-click", "contact-submission"],
  ])("reports %s to PortOS as %s, with the visitor's details", async (event, endpoint) => {
    fetchMock.mockImplementation(async () => Response.json({ success: true }));
    const body = { event, path: "/", source: "linkedin.com", projectSlug: "sheetwatch", title: "x".repeat(500), extra: 1 };
    const response = await post(body);

    expect(response.status).toBe(204);
    expect(fetchMock.mock.calls[0][0]).toBe(`https://portos.test/api/analytics/${endpoint}`);
    expect(fetchMock.mock.calls[0][1].method).toBe("POST");
    expect(sent()).toEqual([
      [
        endpoint,
        {
          path: "/",
          source: "linkedin.com",
          project_slug: "sheetwatch",
          metadata: { title: "x".repeat(200) },
          user_agent: VISITOR["user-agent"],
          country: "IN",
          visitor_id: expect.stringMatching(/^[0-9a-f]{64}$/),
        },
      ],
    ]);
  });

  it("tells visitors apart without sending their IP address", async () => {
    fetchMock.mockImplementation(async () => Response.json({}));
    await post({ event: "visit" });
    await post({ event: "visit" });
    await post({ event: "visit" }, { ...VISITOR, "x-real-ip": "203.0.113.8" });

    const [first, again, other] = sent().map(([, details]) => details.visitor_id);
    expect(again).toBe(first);
    expect(other).not.toBe(first);
    expect(JSON.stringify(fetchMock.mock.calls)).not.toContain("203.0.113");
  });

  it.each([
    ["a bot", "production", "Mozilla/5.0 (compatible; Googlebot/2.1)"],
    ["a test browser", "production", "Mozilla/5.0 HeadlessChrome/140.0"],
    ["a request without a browser name", "production", ""],
    ["a Vercel test link", "preview", VISITOR["user-agent"]],
    ["a local run", "", VISITOR["user-agent"]],
  ])("does not count %s", async (_name, environment, userAgent) => {
    vi.stubEnv("VERCEL_ENV", environment);
    expect((await post({ event: "visit" }, { ...VISITOR, "user-agent": userAgent })).status).toBe(204);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([[{ event: "delete-everything" }], [{ event: "../public" }], [{ event: "toString" }], [{}], ["null"], ["not json"]])(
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

describe("visitSource", () => {
  it.each([
    ["", "direct"],
    ["https://www.linkedin.com/feed/", "linkedin.com"],
    ["https://prem-raichura.vercel.app/#projects", "direct"],
    ["android-app://com.linkedin.android/", "com.linkedin.android"],
    ["not a link", "direct"],
  ])("reads %j as %s", (referrer, source) => {
    expect(visitSource(referrer, "prem-raichura.vercel.app")).toBe(source);
  });
});
