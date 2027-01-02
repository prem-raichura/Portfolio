import { readFile } from "node:fs/promises";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addContent, sendPage, writeDetailedPage, writeFrontPage } from "../api/_lib/page.js";

vi.mock("node:fs/promises", () => ({ readFile: vi.fn() }));

const PAGE = "<head></head><main><!-- TEXT --><p>Plain</p><!-- /TEXT --></main>";
const fetchMock = vi.fn();

const payload = (more = {}) => ({
  portfolio: {
    profile: {
      name: "Ada Example",
      headline: "Engineer",
      bio: "I build engines.",
      avatar: "https://pictures.test/ada.webp",
      skills: [{ category: "Languages", items: ["Python", "SQL"] }],
      links: { email: "ada@example.test", github: "https://github.com/ada" },
    },
    projects: [
      { slug: "a", title: "Starred", type: "app", description: "First. Second.", featured: true },
      { slug: "b", title: "Not starred", type: "app", description: "Third.", featured: false },
    ],
    experience: [],
    certificates: [],
    ...more,
  },
});

describe("the text of the pages", () => {
  it("has the starred work on the front page and all work on the detailed page", () => {
    const front = writeFrontPage(payload()).text;
    expect(front).toContain("<h1>Ada Example</h1>");
    expect(front).toContain("<h3>Starred</h3>");
    expect(front).not.toContain("Not starred");
    expect(front).toContain('href="/detailed"');

    const detailed = writeDetailedPage(payload()).text;
    expect(detailed).toContain("<h3>Starred</h3>");
    expect(detailed).toContain("<h3>Not starred</h3>");
    expect(detailed).toContain("<p>Python, SQL</p>");
  });

  it("leaves out sections without entries", () => {
    expect(writeDetailedPage(payload()).text).not.toContain("<h2>Awards</h2>");
    expect(writeFrontPage(payload()).text).not.toContain("<h2>Awards</h2>");
  });

  it("shows signs of HTML as text and drops links that are not addresses", () => {
    const projects = [
      {
        title: '<img src=x onerror="alert(1)">',
        type: "app",
        featured: true,
        links: { live: "javascript:alert(1)", github: 'https://github.com/"><b>' },
      },
    ];
    for (const write of [writeFrontPage, writeDetailedPage]) {
      const { text } = write(payload({ projects }));
      expect(text).not.toContain("<img");
      expect(text).not.toContain("javascript:");
      expect(text).not.toContain("<b>");
      expect(text).toContain("&lt;img src=x");
    }
  });
});

describe("the structured data", () => {
  it("describes the person with the profiles, but not the email, as other addresses", () => {
    const { mainEntity } = writeFrontPage(payload()).data;
    expect(mainEntity).toMatchObject({ "@type": "Person", name: "Ada Example", knowsAbout: ["Python", "SQL"] });
    expect(mainEntity.sameAs).toEqual(["https://github.com/ada"]);
  });

  it("can't end its own script, and keeps signs that mean something to replace()", () => {
    const html = addContent(PAGE, { text: "<p>$& $1</p>", data: { name: "</script><b>$'" } });
    expect(html).toContain("<main><p>$& $1</p></main>");
    expect(html.match(/<\/script>/g)).toHaveLength(1);
    expect(JSON.parse(html.match(/ld\+json">(.*?)<\/script>/)[1])).toEqual({ name: "</script><b>$'" });
  });
});

describe("sendPage", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("PORTOS_API_KEY", "test-key");
    vi.stubEnv("PORTOS_BASE_URL", "https://portos.test");
    vi.spyOn(console, "error").mockImplementation(() => {});
    readFile.mockResolvedValue(PAGE);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    fetchMock.mockReset();
  });

  it("sends the page with the content, to be kept by Vercel", async () => {
    fetchMock.mockResolvedValue(Response.json(payload()));
    const response = await sendPage("front.html", writeFrontPage);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("stale-while-revalidate");
    expect(await response.text()).toContain("<h1>Ada Example</h1>");
  });

  it.each([
    ["PortOS is down", () => fetchMock.mockRejectedValue(new Error("no connection"))],
    ["PortOS refuses", () => fetchMock.mockResolvedValue(new Response("", { status: 500 }))],
    ["the answer is empty", () => fetchMock.mockResolvedValue(Response.json({}))],
  ])("sends the page as it is, and doesn't keep it, when %s", async (_, prepare) => {
    prepare();
    const response = await sendPage("front.html", writeFrontPage);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.text()).toBe(PAGE);
  });
});
