// Fully dynamic: every value comes from the PortOS API. No static/fallback content.
// The only hardcoded things here are ICON components (the API returns no JSX) and
// per-platform link styling — presentation, not portfolio data.
import React from "react";
import {
  Code,
  Server,
  BrainCircuit,
  Database,
  Cloud,
  Award,
  Github,
  Linkedin,
  Twitter,
  Globe,
  Mail,
  BookOpen,
  GraduationCap,
  Instagram,
  Link as LinkIcon,
} from "lucide-react";

const isEmpty = (v) =>
  v == null ||
  (typeof v === "string" && v.trim() === "") ||
  (Array.isArray(v) && v.length === 0);

// Icons cycled across skill categories (API gives no icon).
const SKILL_ICONS = [
  <Code size={32} className="text-highlight" />,
  <Server size={32} className="text-highlight" />,
  <BrainCircuit size={32} className="text-highlight" />,
  <Database size={32} className="text-highlight" />,
  <Cloud size={32} className="text-highlight" />,
];

// Per-platform icon + label + color for whatever keys appear in profile.links.
const LINK_META = {
  github: { icon: Github, color: "text-text", label: "GitHub" },
  linkedin: { icon: Linkedin, color: "text-blue-400", label: "LinkedIn" },
  twitter: { icon: Twitter, color: "text-sky-400", label: "Twitter" },
  x: { icon: Twitter, color: "text-sky-400", label: "X" },
  website: { icon: Globe, color: "text-highlight", label: "Website" },
  email: { icon: Mail, color: "text-highlight", label: "Email" },
  mail: { icon: Mail, color: "text-highlight", label: "Email" },
  orcid: { icon: BookOpen, color: "text-green-500", label: "ORCID" },
  scholar: { icon: GraduationCap, color: "text-yellow-500", label: "Google Scholar" },
  googlescholar: { icon: GraduationCap, color: "text-yellow-500", label: "Google Scholar" },
  instagram: { icon: Instagram, color: "text-pink-400", label: "Instagram" },
};
const linkMeta = (key) =>
  LINK_META[key.toLowerCase()] || {
    icon: LinkIcon,
    color: "text-highlight",
    label: key.charAt(0).toUpperCase() + key.slice(1),
  };

function mapProfile(a = {}) {
  const links = {};
  if (a.links) {
    for (const [k, v] of Object.entries(a.links)) if (!isEmpty(v)) links[k] = v;
  }
  return {
    name: a.name || "",
    headline: a.headline || "",
    bio: isEmpty(a.bio) ? "" : a.bio,
    avatar: a.avatar || "",
    resumeUrl: a.resume || "",
    links,
  };
}

function mapProjects(list) {
  if (isEmpty(list)) return [];
  return list
    .map((p) => ({
      type: p.type || "project",
      title: p.title || "",
      description: p.description || "",
      tags: Array.isArray(p.techStack) ? p.techStack : [],
      githubLink: p.links?.github || null,
      liveLink: p.links?.live || p.links?.demo || null,
      featured: !!p.featured,
      date: p.date || null,
    }))
    .sort((a, b) => Number(b.featured) - Number(a.featured));
}

function mapSkills(list) {
  if (isEmpty(list)) return [];
  const first = list[0];
  // Categorized shape: [{ category, items }]
  if (first && typeof first === "object" && !Array.isArray(first)) {
    return list
      .filter((g) => g && !isEmpty(g.items))
      .map((g, i) => ({
        icon: SKILL_ICONS[i % SKILL_ICONS.length],
        title: g.category || "Skills",
        skills: (g.items || []).map(String),
      }));
  }
  // Flat string list → single group
  return [{ icon: SKILL_ICONS[0], title: "Skills", skills: list.map(String) }];
}

function mapAchievements(list) {
  if (isEmpty(list)) return [];
  return list.map((c) => {
    // PortOS certificates carry a dedicated `linkedin` field; `url` is the credential link.
    const linkedin = c.linkedin || (c.url && /linkedin\.com/i.test(c.url) ? c.url : "");
    return {
      icon: <Award size={24} />,
      title: c.title || "",
      description: [c.issuer, c.credentialId].filter(Boolean).join(" · "),
      images: Array.isArray(c.images) ? c.images : [],
      linkedin,
      // Empty when it would only repeat the LinkedIn link.
      credentialUrl: c.url && c.url !== linkedin ? c.url : "",
      // Achievements often link to an event page rather than a certificate.
      credentialLabel: c.type === "certificate" ? "View certificate" : "View details",
    };
  });
}

function mapExperience(list) {
  if (isEmpty(list)) return [];
  return list.map((e) => ({
    company: e.company || "",
    role: e.role || "",
    startDate: e.startDate || null,
    endDate: e.endDate || null,
    isCurrent: !!e.isCurrent,
    description: e.description || "",
  }));
}

// Turn the profile.links map into the list shapes the Contact / Footer expect.
function linksToList(links, shape) {
  return Object.entries(links).map(([key, url]) => {
    const meta = linkMeta(key);
    const k = key.toLowerCase();
    const href = (k === "email" || k === "mail") && !/^mailto:/i.test(url) ? `mailto:${url}` : url;
    if (shape === "social") return { icon: meta.icon, label: meta.label, href };
    const value = url.replace(/^mailto:/i, "").replace(/^https?:\/\//i, "").replace(/\/$/, "");
    return { title: meta.label, value, href, icon: meta.icon, color: meta.color };
  });
}

// root = raw PortOS payload ({ portfolio: {...} }) or null → everything empty.
export function mapPortfolio(root) {
  const p = root?.portfolio || {};
  const profile = mapProfile(p.profile);
  return {
    profile,
    projects: mapProjects(p.projects),
    skills: mapSkills(p.profile?.skills),
    achievements: mapAchievements(p.certificates),
    experience: mapExperience(p.experience),
    contacts: linksToList(profile.links, "contact"),
    socials: linksToList(profile.links, "social"),
  };
}
