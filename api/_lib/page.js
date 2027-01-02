// The browser builds both pages from the PortOS content. Most AI assistants, and some search engines, read
// only the HTML and run no scripts. So the server writes the same content into it as plain text, which the
// scripts take away again before they draw the page (see src/main.jsx and src/detailed/main.js).
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { CLOSING, SECTIONS } from "../../src/content/resume.js";
import { buildSections } from "../../src/detailed/buildSections.js";
import { buildResume } from "../../src/lib/buildResume.js";
import { getPortfolio } from "./portos.js";

const SITE = "https://premraichura.com";
const JOB_TITLE = "ML Researcher & Developer"; // as in the title of index.html
const UNIVERSITY = "LDRP Institute of Technology and Research";

// Vercel sends its last copy at once and refreshes it in the background.
const CACHE_CONTROL = "s-maxage=1, stale-while-revalidate=2592000, stale-if-error=2592000";
const TIMEOUT_MS = 3000; // after that the page goes out without the text

// file: a page in dist. write(payload): { text, data }, the plain text and the structured data to add
export async function sendPage(file, write) {
  let html = await readFile(join(process.cwd(), "dist", file), "utf8");
  let cacheControl = "no-store";
  try {
    const payload = await getPortfolio({ timeout: TIMEOUT_MS });
    html = addContent(html, write(payload));
    cacheControl = CACHE_CONTROL;
  } catch (error) {
    console.error(`[${file}]`, error.message);
  }
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": cacheControl },
  });
}

const TEXT_PLACE = /<!-- TEXT -->[\s\S]*<!-- \/TEXT -->/;

export function addContent(html, { text, data }) {
  if (!TEXT_PLACE.test(html)) throw new Error("the page has no place for the text");
  const script = `<script type="application/ld+json">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script>`;
  return html.replace(TEXT_PLACE, () => text).replace("</head>", () => `${script}\n  </head>`);
}

// ---- what the two pages say
export function writeFrontPage(payload) {
  const { headline, bio, email, profiles, resumeUrl, sections } = buildResume(payload);
  const { name } = payload.portfolio.profile;
  const links = [
    { label: CLOSING.button, href: CLOSING.fullPortfolioUrl },
    { label: email, href: email && `mailto:${email}` },
    ...profiles,
    { label: "Resume", href: resumeUrl },
  ];
  const text = [
    element("h1", name),
    ...[headline, ...bio, CLOSING.text].map((line) => element("p", line)),
    linkRow(links),
    ...SECTIONS.map(({ id, label }) => section(label, sections[id].map(resumeEntry))),
  ];
  return { text: text.join("\n"), data: person(payload.portfolio.profile, sections) };
}

export function writeDetailedPage(payload) {
  const { name, headline, sections } = buildSections(payload);
  const text = [
    element("h1", name),
    element("p", headline),
    linkRow([{ label: "Front page", href: "/" }]),
    ...sections.map(({ title, entries }) => section(title, entries.map(detailedEntry))),
  ];
  const data = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `All work of ${name}`,
    url: `${SITE}/detailed`,
    about: { "@id": `${SITE}/#person` },
    isPartOf: { "@id": `${SITE}/#website` },
  };
  return { text: text.join("\n"), data };
}

const resumeEntry = ({ title, href, meta, when, details, links }) =>
  entry({ title, href, lines: [meta, when, details], links });

const detailedEntry = ({ title, meta, who, text, stack, stores, links }) =>
  entry({ title, lines: [meta, who, ...text, stack.join(", ")], links: [...stores, ...links] });

// The person behind the page, for search engines: https://developers.google.com/search/docs/appearance/structured-data/profile-page
function person(profile, { awards, skills }) {
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: `${SITE}/`,
    isPartOf: { "@id": `${SITE}/#website` },
    mainEntity: {
      "@type": "Person",
      "@id": `${SITE}/#person`,
      name: profile.name,
      jobTitle: JOB_TITLE,
      description: profile.bio,
      url: `${SITE}/`,
      image: profile.avatar,
      email: profile.links?.email,
      sameAs: Object.values(profile.links ?? {}).filter((href) => /^https?:/i.test(href)),
      affiliation: { "@type": "CollegeOrUniversity", name: UNIVERSITY },
      award: awards.map(({ title, meta }) => [title, meta].filter(Boolean).join(": ")),
      knowsAbout: skills.flatMap(({ meta }) => meta.split(", ")),
    },
  };
}

// ---- HTML
const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escape = (value) => String(value).replace(/[&<>"]/g, (sign) => ENTITIES[sign]);
const element = (name, value) => (value ? `<${name}>${escape(value)}</${name}>` : "");

const isAddress = (href) => /^(https?:|mailto:|\/)/i.test(href ?? "");
const link = ({ label, href }) => `<a href="${escape(href)}">${escape(label)}</a>`;

function linkRow(links = []) {
  const known = links.filter(({ href }) => isAddress(href));
  return known.length ? `<p>${known.map(link).join(" ")}</p>` : "";
}

function entry({ title, href, lines, links }) {
  const heading = isAddress(href) ? `<h3>${link({ label: title, href })}</h3>` : element("h3", title);
  return `<article>${heading}${lines.map((line) => element("p", line)).join("")}${linkRow(links)}</article>`;
}

function section(title, entries) {
  return entries.length ? `<section>\n${element("h2", title)}\n${entries.join("\n")}\n</section>` : "";
}
