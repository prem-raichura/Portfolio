import {
  AWARDS,
  CERTIFICATES,
  EDUCATION,
  EXPERIENCE,
  FIRST_TEXT,
  HIDDEN,
  PAPERS,
  PROJECTS,
} from "../content/resume.js";

// Turns the PortOS answer into the sections of the page. Missing fields become empty
// values, so a half-filled record in the admin can't break the page.
//
// An entry is { id, title, meta, when?, details?, href?, link?, track? }.

const PROFILE_LABELS = {
  linkedin: "LinkedIn",
  github: "GitHub",
  scholar: "Google Scholar",
  orcid: "ORCID",
};

const text = (value) => (typeof value === "string" ? value.trim() : "");
const list = (value) => (Array.isArray(value) ? value : []);
const visible = (records) => list(records).filter((record) => record && !HIDDEN.has(record.slug));
const sentences = (...parts) => parts.map(text).filter(Boolean).join(". ");
const paragraphs = (value) => value.split(/\s*\n\s*/).filter(Boolean);
const firstSentence = (value) => text(value).match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text(value);
const capitalise = (word) => word.charAt(0).toUpperCase() + word.slice(1);

// "Machine Learning" becomes "Machine learning"; names like "REST APIs" stay as they are.
const sentenceCase = (title) => title.replace(/\s[A-Z](?=[a-z]+\b)/g, (match) => match.toLowerCase());

// Newest first; records without a date go last.
const newestFirst = (a, b) => (Date.parse(b.issueDate) || 0) - (Date.parse(a.issueDate) || 0);

function month(date) {
  const time = Date.parse(date ?? "");
  if (Number.isNaN(time)) return "";
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(time);
}

export function buildResume(payload) {
  const { profile, projects, experience, certificates } = payload?.portfolio ?? {};
  const featured = list(projects).filter((record) => record?.featured);
  const credentials = visible(certificates);
  const isPaper = (record) => record.type === "research";
  const isCertificate = (record) => record.type === "certificate";

  return {
    ...buildProfile(profile),
    sections: {
      experience: visible(experience).map(toJob),
      research: featured.filter(isPaper).map(toPaper),
      projects: featured.filter((record) => !isPaper(record)).map(toProject),
      awards: credentials.filter((record) => !isCertificate(record)).map(toAward),
      certificates: credentials.filter(isCertificate).sort(newestFirst).map(toCertificate),
      education: EDUCATION,
      skills: buildSkills(profile?.skills),
    },
  };
}

function buildProfile(profile) {
  const links = profile?.links ?? {};
  const known = Object.keys(PROFILE_LABELS);
  const others = Object.keys(links).filter((name) => name !== "email" && !known.includes(name));

  return {
    headline: firstText(profile?.headline, FIRST_TEXT.headline),
    bio: paragraphs(firstText(profile?.bio, FIRST_TEXT.bio)),
    resumeUrl: text(profile?.resume),
    email: text(links.email).replace(/^mailto:/i, ""),
    githubUrl: text(links.github),
    profiles: [...known, ...others]
      .filter((name) => text(links[name]))
      .map((name) => ({ name, label: PROFILE_LABELS[name] ?? capitalise(name), href: text(links[name]) })),
  };
}

function firstText(adminText, { replaces, text: replacement }) {
  const current = text(adminText);
  return current.startsWith(replaces) ? replacement : current;
}

function toJob(job) {
  const end = job.isCurrent ? "now" : month(job.endDate);
  return {
    id: job.slug || job.role,
    title: text(job.role),
    meta: text(job.company),
    when: [month(job.startDate), end].filter(Boolean).join(" to "),
    details: EXPERIENCE[job.slug] ?? text(job.description),
  };
}

function toPaper(paper) {
  const known = PAPERS[paper.slug];
  const isPublished = !["accepted", "underreview"].includes(paper.status);
  const url = text(paper.links?.live) || text(paper.links?.demo);
  return {
    id: paper.slug || paper.title,
    title: known?.title ?? text(paper.title),
    meta: paperStatus(paper, known),
    details: known?.summary ?? text(paper.description),
    link: isPublished && url ? { href: url, label: "Read the paper" } : null,
    track: { slug: paper.slug, title: paper.title },
  };
}

// The status comes from the admin, so a paper moves on by itself when it is accepted.
function paperStatus(paper, known) {
  const publisher = text(paper.publisher);
  if (paper.status === "underreview") return "Under review";
  if (paper.status === "accepted") {
    const venue = known?.venue || publisher;
    return venue ? `Accepted at ${venue}` : "Accepted";
  }
  const place = [publisher, known?.venue ?? month(paper.date)].filter(Boolean).join(", ");
  return sentences(known?.firstAuthor ? "First author" : "", place);
}

function toProject(project) {
  return {
    id: project.slug || project.title,
    title: text(project.title),
    meta: PROJECTS[project.slug] ?? firstSentence(project.description),
  };
}

function toAward(award) {
  const known = AWARDS[award.slug];
  return {
    id: award.slug || award.title,
    title: known?.title ?? text(award.title),
    meta: known?.result ?? sentences(award.issuer, month(award.issueDate)),
  };
}

function toCertificate(certificate) {
  return {
    id: certificate.slug || certificate.title,
    title: CERTIFICATES[certificate.slug] ?? text(certificate.title),
    meta: sentences(certificate.issuer, month(certificate.issueDate)),
    href: text(certificate.url),
  };
}

function buildSkills(groups) {
  return list(groups)
    .filter((group) => list(group?.items).length > 0)
    .map((group) => ({
      id: group.category || "skills",
      title: sentenceCase(text(group.category) || "Skills"),
      meta: group.items.join(", "),
    }));
}
