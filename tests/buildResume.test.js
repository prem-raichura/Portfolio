import { describe, expect, it } from "vitest";
import { FIRST_TEXT } from "../src/content/resume.js";
import { buildResume } from "../src/lib/buildResume.js";

const build = (portfolio) => buildResume({ portfolio });
const paperSlug = "msmfa-multiscale-morphology-feature-attention-for-glioblastoma-brain-tumor-classification";

describe("buildResume", () => {
  it.each([undefined, null, {}, { portfolio: {} }, { portfolio: { profile: null, projects: null } }])(
    "returns empty values when PortOS sends %j",
    (payload) => {
      const { sections, ...profile } = buildResume(payload);
      expect(profile).toEqual({ headline: "", bio: [], resumeUrl: "", email: "", githubUrl: "", profiles: [] });
      for (const id of ["experience", "research", "projects", "awards", "certificates", "skills"]) {
        expect(sections[id]).toEqual([]);
      }
    }
  );

  it("shows the chosen first text until the admin text is edited", () => {
    const before = build({ profile: { headline: FIRST_TEXT.headline.replaces, bio: `${FIRST_TEXT.bio.replaces}, and more.` } });
    expect(before.headline).toBe("A Backend Developer Architecting Robust Systems.");
    expect(before.bio).toHaveLength(2);

    const after = build({ profile: { headline: "New headline", bio: "One.\r\n\r\nTwo." } });
    expect(after.headline).toBe("New headline");
    expect(after.bio).toEqual(["One.", "Two."]);
  });

  it("lists the profiles in a fixed order, then any other link, and skips empty ones", () => {
    const { profiles, email, githubUrl } = build({
      profile: {
        links: { blog: "https://b.example", email: "mailto:me@example.com", orcid: " ", github: "https://github.com/me" },
      },
    });
    expect(profiles.map(({ label, href }) => [label, href])).toEqual([
      ["GitHub", "https://github.com/me"],
      ["Blog", "https://b.example"],
    ]);
    expect(email).toBe("me@example.com");
    expect(githubUrl).toBe("https://github.com/me");
  });

  it("writes the dates of a job in words", () => {
    const { experience } = build({
      experience: [
        { slug: "a", role: "A", company: "X", startDate: "2025-08-01T12:00:00.000Z", isCurrent: true, description: "Did A." },
        { slug: "b", role: "B", startDate: "2025-12-29T12:00:00.000Z", endDate: "2026-04-20T12:00:00.000Z" },
        { slug: "c", role: "C" },
      ],
    }).sections;
    expect(experience.map(({ when }) => when)).toEqual(["August 2025 to now", "December 2025 to April 2026", ""]);
    expect(experience[0]).toMatchObject({ title: "A", meta: "X", details: "Did A." });
  });

  it("shows only featured projects and papers, separately and in the admin order", () => {
    const { research, projects } = build({
      projects: [
        { slug: "p1", title: "Project one", type: "webapp", featured: true, description: "First sentence. Second sentence." },
        { slug: "p2", title: "Not featured", type: "webapp", featured: false },
        { slug: "r2", title: "Paper not featured", type: "research" },
        { slug: "r1", title: "Paper one", type: "research", featured: true, publisher: "IEEE", date: "2026-10-08T00:00:00.000Z" },
        { slug: "sheetwatch", title: "SheetWatch", type: "webapp", featured: true, description: "Admin text." },
      ],
    }).sections;
    expect(projects.map(({ title, meta }) => [title, meta])).toEqual([
      ["Project one", "First sentence."],
      ["SheetWatch", "Alerts when a cell changes in Google Sheets."],
    ]);
    expect(research.map(({ title, meta }) => [title, meta])).toEqual([["Paper one", "IEEE, October 2026"]]);
  });

  it("follows the admin when the status of a paper changes", () => {
    const paper = (status) =>
      build({
        projects: [
          { slug: paperSlug, type: "research", featured: true, status, publisher: "IEEE", links: { live: "https://doi.org/1" } },
        ],
      }).sections.research[0];
    expect(paper("underreview")).toMatchObject({ meta: "Under review", link: null });
    expect(paper("accepted")).toMatchObject({ meta: "Accepted at AISIGHSD 2026", link: null });
    expect(paper("published")).toMatchObject({
      meta: "IEEE, AISIGHSD 2026",
      link: { href: "https://doi.org/1", label: "Read the paper" },
    });
  });

  it("keeps certificates apart from awards, newest first, and leaves hidden records out", () => {
    const { awards, certificates } = build({
      certificates: [
        { slug: "aisehack-20-first-prize-national-finals-150000", type: "achievement", title: "Hidden" },
        { slug: "new-award", type: "achievement", title: "New award", issuer: "KSV", issueDate: "2026-11-02T00:00:00.000Z" },
        { slug: "undated", type: "certificate", title: "Undated", issuer: "NPTEL" },
        { slug: "older", type: "certificate", title: "Older", issueDate: "2026-09-20T00:00:00.000Z" },
        { slug: "newer", type: "certificate", title: "Newer", url: "https://c.example", issueDate: "2026-10-10T00:00:00.000Z" },
      ],
    }).sections;
    expect(awards.map(({ title, meta }) => [title, meta])).toEqual([["New award", "KSV. November 2026"]]);
    expect(certificates.map(({ title }) => title)).toEqual(["Newer", "Older", "Undated"]);
    expect(certificates[0]).toMatchObject({ meta: "October 2026", href: "https://c.example" });
  });

  it("writes skill groups in sentence case and skips empty ones", () => {
    const { skills } = build({
      profile: {
        skills: [
          { category: "DevOps and Cloud", items: ["Docker", "Git"] },
          { category: "Work with REST APIs", items: ["Express"] },
          { category: "Empty", items: [] },
        ],
      },
    }).sections;
    expect(skills.map(({ title, meta }) => [title, meta])).toEqual([
      ["DevOps and cloud", "Docker, Git"],
      ["Work with REST APIs", "Express"],
    ]);
  });
});
