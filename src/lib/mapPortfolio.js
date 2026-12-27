import { getPlatform } from "./linkPlatforms.js";

// Turns the PortOS answer into the shapes the sections use. Missing fields become
// empty values, so a half-filled record in the admin can't break the page.

const asList = (value) => (Array.isArray(value) ? value : []);
const isFilled = (value) => typeof value === "string" && value.trim() !== "";

export function mapPortfolio(payload) {
  const { profile, projects, experience, certificates } = payload?.portfolio ?? {};
  return {
    profile: mapProfile(profile),
    links: mapLinks(profile?.links),
    skills: mapSkills(profile?.skills),
    projects: mapProjects(projects),
    experience: mapExperience(experience),
    achievements: mapAchievements(certificates),
  };
}

function mapProfile(profile) {
  return {
    name: profile?.name || "",
    headline: profile?.headline || "",
    bio: profile?.bio || "",
    resumeUrl: profile?.resume || "",
    githubUrl: profile?.links?.github || "",
  };
}

function mapLinks(links) {
  return Object.entries(links ?? {})
    .filter(([, url]) => isFilled(url))
    .map(([name, url]) => {
      const isEmail = /^e?mail$/i.test(name);
      return {
        ...getPlatform(name),
        href: isEmail && !/^mailto:/i.test(url) ? `mailto:${url}` : url,
        value: url.replace(/^(mailto:|https?:\/\/)/i, "").replace(/\/$/, ""),
      };
    });
}

function mapSkills(groups) {
  return asList(groups)
    .filter((group) => asList(group?.items).length > 0)
    .map((group) => ({ title: group.category || "Skills", items: group.items.map(String) }));
}

function mapProjects(projects) {
  return asList(projects)
    .map((project) => ({
      id: project.slug || project.title,
      slug: project.slug,
      type: project.type || "project",
      title: project.title || "",
      description: project.description || "",
      tags: asList(project.techStack),
      githubUrl: project.links?.github || "",
      liveUrl: project.links?.live || project.links?.demo || "",
      featured: Boolean(project.featured),
    }))
    .sort((a, b) => Number(b.featured) - Number(a.featured));
}

function mapExperience(jobs) {
  return asList(jobs).map((job) => ({
    id: job.slug || `${job.company}-${job.role}`,
    company: job.company || "",
    role: job.role || "",
    startDate: job.startDate || null,
    endDate: job.endDate || null,
    isCurrent: Boolean(job.isCurrent),
    description: job.description || "",
  }));
}

function mapAchievements(certificates) {
  return asList(certificates).map((certificate) => {
    const url = certificate.url || "";
    const linkedinUrl = certificate.linkedin || (/linkedin\.com/i.test(url) ? url : "");
    return {
      id: certificate.slug || certificate.title,
      title: certificate.title || "",
      description: [certificate.issuer, certificate.credentialId].filter(Boolean).join(" · "),
      images: asList(certificate.images),
      linkedinUrl,
      // Left empty when it would only repeat the LinkedIn link.
      credentialUrl: url === linkedinUrl ? "" : url,
      // Achievements often link to an event page, not a certificate.
      credentialLabel: certificate.type === "certificate" ? "View certificate" : "View details",
    };
  });
}
