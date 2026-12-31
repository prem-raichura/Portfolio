import { describe, expect, it } from "vitest";
import { buildSections } from "../src/detailed/buildSections.js";

const build = (portfolio) => buildSections({ portfolio });
const section = (portfolio, id) => build(portfolio).sections.find((s) => s.id === id)?.entries;

describe("buildSections", () => {
  it.each([undefined, null, {}, { portfolio: {} }, { portfolio: { profile: null, projects: null, certificates: [null] } }])(
    "shows no sections when PortOS sends %j",
    (payload) => {
      expect(buildSections(payload)).toEqual({ name: "", headline: "", portrait: "", sections: [] });
    }
  );

  it("shows every record, with or without a star, in the admin's order", () => {
    const projects = [
      { title: "C", type: "webapp", featured: false },
      { title: "A", type: "app", featured: true },
      { title: "Paper", type: "research" },
      { title: "B", type: "website" },
    ];
    expect(section({ projects }, "projects").map((e) => e.title)).toEqual(["C", "A", "B"]);
    expect(section({ projects }, "research").map((e) => e.title)).toEqual(["Paper"]);
  });

  it("keeps the sections in a fixed order", () => {
    const portfolio = {
      profile: { bio: "Hi.", skills: [{ category: "Languages", items: ["Python"] }], links: { github: "https://github.com/me" } },
      projects: [{ title: "P", type: "app" }, { title: "R", type: "research" }],
      experience: [{ role: "J" }],
      certificates: [{ title: "C", type: "certificate" }, { title: "W", type: "award" }],
      gallery: ["https://img.example/1.jpg"],
    };
    expect(build(portfolio).sections.map((s) => s.id)).toEqual([
      "about", "experience", "research", "projects", "awards", "certificates", "skills", "gallery", "contact",
    ]);
  });

  it("writes a job with its dates, place and links", () => {
    const experience = [
      {
        role: "Intern", company: "X", location: "Surat", mode: "onsite", description: "One.\r\n\r\nTwo.",
        startDate: "2025-12-29T12:00:00.000Z", endDate: "2026-04-20T12:00:00.000Z", links: { other: "https://x.example/r.pdf" },
      },
      { role: "Member", startDate: "2025-08-01T12:00:00.000Z", endDate: null, isCurrent: true },
      { role: "No dates", startDate: "soon" },
    ];
    const [intern, member, undated] = section({ experience }, "experience");
    expect(intern).toMatchObject({
      title: "Intern", meta: "X", who: "December 2025 to April 2026, Surat, Onsite", text: ["One.", "Two."],
      links: [{ label: "Report", href: "https://x.example/r.pdf" }],
    });
    expect(member.who).toBe("August 2025 to now");
    expect(undated.who).toBe("");
  });

  it("writes kind and status in words, and names papers by publisher first", () => {
    const projects = [
      { title: "App", type: "models", status: "completed", date: "2026-02-01T00:00:00Z", techStack: ["Python", "", null] },
      { title: "Paper", type: "research", status: "underreview", publisher: "IEEE", links: { live: "https://p.example" } },
      { title: "New kind", type: "game", status: "" },
    ];
    const [app, game] = section({ projects }, "projects");
    expect(app).toMatchObject({ meta: "Machine learning model, Completed, February 2026", stack: ["Python"] });
    expect(game.meta).toBe("Game");
    expect(section({ projects }, "research")[0]).toMatchObject({
      meta: "IEEE, Under review",
      links: [{ label: "Read the paper", href: "https://p.example" }],
    });
  });

  it("counts clicks on a project, its links and the ways to get in touch", () => {
    const links = { github: "https://github.com/me/a", live: "https://a.example", other: "https://a.example/r.pdf" };
    const profile = { resume: "https://x.example/r.pdf", links: { email: "me@example.com" } };
    const portfolio = { profile, projects: [{ slug: "a", title: "A", type: "app", links }] };
    const [project] = section(portfolio, "projects");
    const record = { slug: "a", title: "A" };
    expect(project.record).toEqual(record);
    expect(project.links.map((l) => [l.event, l.record])).toEqual([
      ["github-click", record],
      ["live-demo-click", record],
      [undefined, record],
    ]);
    expect(section(portfolio, "contact")[0].links.map((l) => l.event)).toEqual(["email-click", "resume-download"]);
  });

  it("lists the authors only when the text doesn't name them already", () => {
    const profile = { name: "Me" };
    const who = (record) => section({ profile, projects: [{ title: "T", type: "app", ...record }] }, "projects")[0].who;
    expect(who({ authors: ["Me", "Ann"], description: "Built with Ann." })).toBe("");
    expect(who({ authors: ["Me", "Ann", "Bo"], description: "Built with Ann." })).toBe("Me, Ann, Bo");
    expect(who({ authors: ["Me"] })).toBe("Me");
    expect(who({})).toBe("");
  });

  it("shows pictures only with certificates, and leaves out photos of a talk", () => {
    const images = ["https://img.example/real.png", { url: "https://img.example/cahqpm9gsbmqpxhpc14r.jpg" }, "javascript:x"];
    const certificates = [
      { title: "Course", type: "certificate", images },
      { title: "Prize", type: "award", images },
    ];
    expect(section({ certificates }, "certificates")[0].pictures).toEqual([
      { url: "https://img.example/real.png", alt: "Course" },
    ]);
    expect(section({ certificates }, "awards")[0].pictures).toEqual([]);
  });

  it("hides the gallery until PortOS has pictures for it", () => {
    expect(section({ gallery: [] }, "gallery")).toBeUndefined();
    const gallery = [{ url: "https://img.example/1.jpg", title: "On stage" }, "https://img.example/2.jpg"];
    expect(section({ gallery }, "gallery").map((e) => [e.title, e.pictures[0].url])).toEqual([
      ["On stage", "https://img.example/1.jpg"],
      ["Picture 2", "https://img.example/2.jpg"],
    ]);
  });

  it("names every app of a project in its store, and leaves out unsafe links", () => {
    const downloads = [
      { store: "playstore", name: "AB+", url: "https://play.example/rider" },
      { store: "playstore", name: "AB+ Pilot", url: "https://play.example/pilot" },
      { store: "playstore", name: "", url: "https://play.example/one" },
      { store: "playstore", name: "Bad", url: "javascript:alert(1)" },
    ];
    const [project] = section({ projects: [{ slug: "abplus", title: "ABPlus", type: "project", downloads }] }, "projects");
    expect(project.stores.map(({ label, href }) => [label.replaceAll("\u00a0", " "), href])).toEqual([
      ["AB+ on Google Play", "https://play.example/rider"],
      ["AB+ Pilot on Google Play", "https://play.example/pilot"],
      ["Google Play", "https://play.example/one"],
    ]);
    expect(project.stores[0]).toMatchObject({ event: "live-demo-click", record: { slug: "abplus", title: "ABPlus" } });
    expect(project.links).toEqual([]);
  });

  it("calls the address of an app its website", () => {
    const downloads = [{ store: "playstore", name: "AB+", url: "https://play.example/rider" }];
    const links = { live: "https://ab.example", demo: "https://ab.example" };
    const label = (record) => section({ projects: [{ title: "A", type: "app", links, ...record }] }, "projects")[0].links;
    expect(label({ downloads }).map((link) => link.label)).toEqual(["Website"]);
    expect(label({}).map((link) => link.label)).toEqual(["Open it"]);
  });

  it("lists every way to get in touch, the address first, and only safe links", () => {
    const profile = {
      resume: "https://x.example/resume.pdf",
      links: { scholar: "https://s.example", email: "mailto:me@example.com", blog: "https://b.example", bad: "javascript:alert(1)", again: "https://b.example" },
    };
    expect(section({ profile }, "contact")[0].links.map(({ label, href }) => [label, href])).toEqual([
      ["me@example.com", "mailto:me@example.com"],
      ["Google Scholar", "https://s.example"],
      ["Blog", "https://b.example"],
      ["Resume", "https://x.example/resume.pdf"],
    ]);
  });
});
