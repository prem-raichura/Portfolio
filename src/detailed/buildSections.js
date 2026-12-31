// Turns the PortOS answer into the sections of the detailed portfolio. Unlike the front page,
// it shows every record with every field, with or without a star in the admin, and in the
// admin's order. Missing fields become empty values, so a half-filled record can't break the page.
//
// A section is { id, title, entries }. An entry is { title, meta, who, text, stack, links, stores, pictures,
// record? }:
// text is a list of lines, stack a list of words, a link is { label, href, event?, record? }, a picture
// is { url, alt }. stores are links to app stores. event and record count a click in the PortOS analytics, as on the front page.
// Pictures appear only in Certificates and in the gallery.

const PROFILE_LABELS = { orcid: "ORCID", github: "GitHub", scholar: "Google Scholar", linkedin: "LinkedIn" };
const LINK_LABELS = { github: "Code", live: "Open it", demo: "Demo", other: "Report" };
const APP_LINK_LABELS = { ...LINK_LABELS, live: "Website", demo: "Website" }; // beside links to a store
const PAPER_LINK_LABELS = { ...LINK_LABELS, live: "Read the paper", demo: "Read the paper" };
const KINDS = {
  webapp: "Web app",
  app: "App",
  website: "Website",
  models: "Machine learning model",
  project: "Project",
};
const EVENTS = { github: "github-click", live: "live-demo-click", demo: "live-demo-click", resume: "resume-download" };
const STATUSES = { underreview: "Under review" };
const STORES = { playstore: "Google Play" };

// PortOS keeps photos of a talk together with the certificate for it. Until the admin can tell them
// apart, these are left out of Certificates by a part of their address.
const TALK_PHOTOS = ["cahqpm9gsbmqpxhpc14r", "jz9aka1tufdglhoacqoz", "fv4angxrkumg90a14hds"];

const text = (value) => (typeof value === "string" ? value.trim() : "");
const list = (value) => (Array.isArray(value) ? value.filter(Boolean) : []);
const words = (value) => list(value).map(text).filter(Boolean);
const lines = (value) => text(value).split(/\s*\n\s*/).filter(Boolean);
const joined = (...parts) => parts.filter(Boolean).join(", ");
const capitalise = (word) => word.charAt(0).toUpperCase() + word.slice(1);

export function buildSections(payload) {
  const portfolio = payload?.portfolio ?? {};
  const profile = portfolio.profile ?? {};
  const work = list(portfolio.projects);
  const credentials = list(portfolio.certificates);
  const isPaper = (record) => record.type === "research";
  const isCertificate = (record) => record.type === "certificate";

  const sections = [
    { id: "about", title: "About", entries: lines(profile.bio).map((line) => entry({ text: [line] })) },
    { id: "experience", title: "Experience", entries: list(portfolio.experience).map(toJob) },
    { id: "research", title: "Research", entries: work.filter(isPaper).map((paper) => toWork(paper, profile)) },
    {
      id: "projects",
      title: "Projects",
      entries: work.filter((record) => !isPaper(record)).map((project) => toWork(project, profile)),
    },
    {
      id: "awards",
      title: "Awards",
      entries: credentials.filter((record) => !isCertificate(record)).map(toCredential),
    },
    { id: "certificates", title: "Certificates", entries: credentials.filter(isCertificate).map(toCertificate) },
    { id: "skills", title: "Skills", entries: list(profile.skills).map(toSkills).filter((e) => e.stack.length) },
    { id: "gallery", title: "Gallery", entries: toGallery(portfolio.gallery) },
    { id: "contact", title: "Contact", entries: toContact(profile) },
  ];

  return {
    name: text(profile.name),
    headline: text(profile.headline),
    portrait: text(profile.avatar),
    // A section without entries has nothing to show. That also hides the gallery until PortOS has pictures.
    sections: sections.filter((section) => section.entries.length > 0),
  };
}

function entry(fields) {
  return { title: "", meta: "", who: "", text: [], stack: [], links: [], stores: [], pictures: [], ...fields };
}

function toJob(job) {
  const end = job.isCurrent ? "now" : month(job.endDate);
  return entry({
    title: text(job.role),
    meta: text(job.company),
    who: joined(
      [month(job.startDate), end].filter(Boolean).join(" to "),
      text(job.location),
      capitalise(text(job.mode))
    ),
    text: lines(job.description),
    links: toLinks(job.links),
  });
}

function toWork(record, profile) {
  const isPaper = record.type === "research";
  const kind = isPaper ? "" : (KINDS[record.type] ?? capitalise(text(record.type)));
  const status = STATUSES[record.status] ?? capitalise(text(record.status));
  const publisher = text(record.publisher);
  const counted = { slug: record.slug, title: record.title };
  const stores = toStores(record.downloads);
  const labels = stores.length ? APP_LINK_LABELS : LINK_LABELS;
  return entry({
    title: text(record.title),
    meta: isPaper
      ? joined(publisher, status, month(record.date))
      : joined(kind, status, publisher, month(record.date)),
    who: authors(record, profile),
    text: lines(record.description),
    stack: words(record.techStack),
    links: toLinks(record.links, isPaper ? PAPER_LINK_LABELS : labels).map((link) => ({
      ...link,
      record: counted,
    })),
    stores: stores.map((link) => ({ ...link, record: counted })),
    record: counted,
  });
}

// Names that the text already gives are not listed a second time.
function authors(record, profile) {
  const names = words(record.authors);
  const others = names.filter((name) => name !== text(profile.name));
  const named = others.length > 0 && others.every((name) => text(record.description).includes(name));
  return named ? "" : joined(...names);
}

function toCredential(record) {
  return entry({
    title: text(record.title),
    meta: joined(text(record.issuer), month(record.issueDate)),
    links: toLinks(
      { url: record.url, linkedin: record.linkedin },
      { url: "See the certificate", linkedin: "LinkedIn post" }
    ),
  });
}

function toCertificate(record) {
  const pictures = toPictures(record.images, text(record.title));
  return {
    ...toCredential(record),
    pictures: pictures.filter(({ url }) => !TALK_PHOTOS.some((name) => url.includes(name))),
  };
}

function toSkills(group) {
  return entry({ title: text(group.category), stack: words(group.items) });
}

function toGallery(pictures) {
  return toPictures(pictures, "").map((picture, index) =>
    entry({ title: picture.alt || `Picture ${index + 1}`, pictures: [picture] })
  );
}

function toContact(profile) {
  const { email, ...others } = profile.links ?? {};
  const address = text(email).replace(/^mailto:/i, "");
  const links = [
    ...(address ? [{ label: address, href: `mailto:${address}`, event: "email-click" }] : []),
    ...toLinks(others, PROFILE_LABELS),
    ...toLinks({ resume: profile.resume }),
  ];
  return links.length ? [entry({ links })] : [];
}

// The admin sends a picture as an address or as { url, title }.
function toPictures(images, title) {
  return list(images)
    .map((image) => ({ url: text(image.url ?? image), alt: text(image.title) || title }))
    .filter(({ url }) => /^https?:/i.test(url));
}

// Only web addresses become links, and the same address is never listed twice.
function toLinks(links, labels = LINK_LABELS) {
  const seen = new Set();
  return Object.entries(links ?? {})
    .map(([name, href]) => ({ label: labels[name] ?? capitalise(name), href: text(href), event: EVENTS[name] }))
    .filter(({ href }) => /^https?:/i.test(href) && !seen.has(href) && seen.add(href));
}

// A project can have several apps in a store, such as one for riders and one for drivers.
function toStores(downloads) {
  return list(downloads)
    .map(({ store, name, url }) => {
      const place = STORES[store] ?? capitalise(text(store));
      // "on Google Play" stays on one line.
      const label = text(name) ? `${text(name)} ${`on ${place}`.replaceAll(" ", "\u00a0")}` : place;
      return { label, href: text(url), event: EVENTS.live };
    })
    .filter(({ label, href }) => label && /^https?:/i.test(href));
}

function month(date) {
  const time = Date.parse(date ?? "");
  if (Number.isNaN(time)) return "";
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(time);
}
