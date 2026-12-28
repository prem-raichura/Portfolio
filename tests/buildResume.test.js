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
      expect(profile).toEqual({ headline: "", bio: [], photo: "", resumeUrl: "", email: "", profiles: [] });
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

  it("takes the photo from the admin's avatar, cropped around the face", () => {
    const photo = (avatar) => build({ profile: { avatar } }).photo;
    expect(photo("https://res.cloudinary.com/x/image/upload/v1/avatars/me.png")).toBe(
      "https://res.cloudinary.com/x/image/upload/c_thumb,g_face,w_760,h_700,z_0.54/f_auto/q_auto/v1/avatars/me.png"
    );
    expect(photo("https://avatars.githubusercontent.com/u/1")).toBe("https://avatars.githubusercontent.com/u/1");
  });

  it("lists the profiles in a fixed order, then any other link, and skips empty ones", () => {
    const { profiles, email } = build({
      profile: {
        links: { blog: "https://b.example", email: "mailto:me@example.com", orcid: " ", github: "https://github.com/me" },
      },
    });
    expect(profiles.map(({ label, href }) => [label, href])).toEqual([
      ["GitHub", "https://github.com/me"],
      ["Blog", "https://b.example"],
    ]);
    expect(email).toBe("me@example.com");
  });

  it("shows only the jobs with a star, with their dates in words", () => {
    const { experience } = build({
      experience: [
        { slug: "a", role: "A", featured: true, company: "X", startDate: "2025-08-01T12:00:00.000Z", isCurrent: true, description: "Did A." },
        { slug: "b", role: "B", featured: true, startDate: "2025-12-29T12:00:00.000Z", endDate: "2026-04-20T12:00:00.000Z" },
        { slug: "c", role: "C", featured: true },
        { slug: "d", role: "No star", featured: false },
        { slug: "e", role: "Star unknown" },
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
    expect(paper("underreview").meta).toBe("Under review");
    expect(paper("accepted").meta).toBe("Accepted at AISIGHSD 2026");
    expect(paper("published")).toMatchObject({
      meta: "IEEE, AISIGHSD 2026",
      links: [{ label: "Read the paper", href: "https://doi.org/1", event: "live-demo-click" }],
      record: { slug: paperSlug },
    });
  });

  it("lists the links of projects and jobs, without repeating a demo or showing empty ones", () => {
    const project = (links) =>
      build({ projects: [{ slug: "p", title: "P", type: "webapp", featured: true, links }] }).sections.projects[0].links;
    const pairs = (links) => links.map(({ label, href, event }) => [label, href, event]);
    const github = "https://github.com/me/p";

    expect(pairs(project({ github, live: "https://p.example", demo: "https://p.example" }))).toEqual([
      ["Live site", "https://p.example", "live-demo-click"],
      ["GitHub", github, "github-click"],
    ]);
    expect(pairs(project({ live: "https://p.example", demo: "https://demo.example" })).map(([label]) => label)).toEqual([
      "Live site",
      "Demo",
    ]);
    expect(pairs(project({ demo: "https://demo.example" })).map(([label]) => label)).toEqual(["Live site"]);
    expect(project({ github })[0].record).toEqual({ slug: "p", title: "P" });
    expect(project(null)).toEqual([]);

    const [job] = build({ experience: [{ role: "R", featured: true, links: { github, website: " ", portfolio: "https://x.example" } }] }).sections
      .experience;
    expect(job.links).toEqual([
      { label: "GitHub", href: github },
      { label: "Portfolio", href: "https://x.example" },
    ]);
  });

  it("opens the LinkedIn post of an award, or else its page", () => {
    const { awards } = build({
      certificates: [
        { slug: "a", type: "achievement", title: "A", url: "https://event.example", linkedin: "https://linkedin.example" },
        { slug: "b", type: "achievement", title: "B", url: "https://event.example" },
        { slug: "c", type: "achievement", title: "C" },
      ],
    }).sections;
    expect(awards.map(({ href }) => href)).toEqual(["https://linkedin.example", "https://event.example", ""]);
  });

  it("keeps certificates apart from awards, newest first", () => {
    const { awards, certificates } = build({
      certificates: [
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
