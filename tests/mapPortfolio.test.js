import { describe, expect, it } from "vitest";
import { mapPortfolio } from "../src/lib/mapPortfolio.js";

const map = (portfolio) => mapPortfolio({ portfolio });

describe("mapPortfolio", () => {
  it.each([undefined, null, {}, { portfolio: {} }, { portfolio: { profile: null, projects: null } }])(
    "returns empty values when PortOS sends %j",
    (payload) => {
      const result = mapPortfolio(payload);
      expect(result.profile).toEqual({ name: "", headline: "", bio: "", resumeUrl: "", githubUrl: "" });
      for (const key of ["links", "skills", "projects", "experience", "achievements"]) {
        expect(result[key]).toEqual([]);
      }
    }
  );

  it("maps every field of a filled-in record", () => {
    const result = map({
      profile: {
        name: "Prem",
        headline: "Developer",
        bio: "Hello",
        resume: "https://files.example/resume.pdf",
        links: { github: "https://github.com/me" },
      },
      projects: [
        {
          title: "SheetWatch",
          slug: "sheetwatch",
          description: "Watches sheets",
          type: "webapp",
          featured: true,
          techStack: ["React"],
          links: { github: "https://github.com/me/s", live: "https://s.example", demo: "https://demo.example" },
        },
      ],
      experience: [
        {
          slug: "ipr",
          company: "IPR",
          role: "Intern",
          description: "ERP",
          startDate: "2025-12-01",
          endDate: "2026-04-01",
          isCurrent: true,
        },
      ],
      certificates: [
        {
          title: "Hackathon",
          slug: "hackathon",
          type: "achievement",
          issuer: "KSV",
          url: "https://event.example",
          images: ["https://img.example/1.jpg"],
        },
      ],
    });

    expect(result.profile).toEqual({
      name: "Prem",
      headline: "Developer",
      bio: "Hello",
      resumeUrl: "https://files.example/resume.pdf",
      githubUrl: "https://github.com/me",
    });
    expect(result.projects).toEqual([
      {
        id: "sheetwatch",
        slug: "sheetwatch",
        type: "webapp",
        title: "SheetWatch",
        description: "Watches sheets",
        tags: ["React"],
        githubUrl: "https://github.com/me/s",
        liveUrl: "https://s.example",
        featured: true,
      },
    ]);
    expect(result.experience).toEqual([
      {
        id: "ipr",
        company: "IPR",
        role: "Intern",
        startDate: "2025-12-01",
        endDate: "2026-04-01",
        isCurrent: true,
        description: "ERP",
      },
    ]);
    expect(result.achievements).toEqual([
      {
        id: "hackathon",
        title: "Hackathon",
        description: "KSV",
        images: ["https://img.example/1.jpg"],
        linkedinUrl: "",
        credentialUrl: "https://event.example",
        credentialLabel: "View details",
      },
    ]);
  });

  it("puts featured projects first and keeps the admin order otherwise", () => {
    const { projects } = map({
      projects: [{ title: "A" }, { title: "B", featured: true }, { title: "C" }, { title: "D", featured: true }],
    });
    expect(projects.map((project) => project.title)).toEqual(["B", "D", "A", "C"]);
  });

  it("uses the demo link when a project has no live link", () => {
    const [project] = map({ projects: [{ title: "A", links: { demo: "https://demo.example" } }] }).projects;
    expect(project.liveUrl).toBe("https://demo.example");
  });

  it("builds contact links, skipping empty ones", () => {
    const { links } = map({
      profile: { links: { email: "me@example.com", github: "https://github.com/me/", orcid: " ", blog: "https://b.example" } },
    });
    expect(links.map(({ label, href, value }) => [label, href, value])).toEqual([
      ["Email", "mailto:me@example.com", "me@example.com"],
      ["GitHub", "https://github.com/me/", "github.com/me"],
      ["Blog", "https://b.example", "b.example"],
    ]);
  });

  it("skips skill groups without skills", () => {
    const { skills } = map({ profile: { skills: [{ category: "ML", items: ["PyTorch"] }, { category: "Empty", items: [] }] } });
    expect(skills).toEqual([{ title: "ML", items: ["PyTorch"] }]);
  });

  it("does not show the same LinkedIn link twice on an award", () => {
    const post = "https://www.linkedin.com/posts/1";
    const [onlyUrl, both] = map({
      certificates: [
        { title: "A", url: post },
        { title: "B", type: "certificate", url: "https://cert.example", linkedin: post },
      ],
    }).achievements;
    expect(onlyUrl).toMatchObject({ linkedinUrl: post, credentialUrl: "" });
    expect(both).toMatchObject({
      linkedinUrl: post,
      credentialUrl: "https://cert.example",
      credentialLabel: "View certificate",
    });
  });
});
