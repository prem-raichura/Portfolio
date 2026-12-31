import { track } from "../services/portfolioApi.js";

// Builds the page elements of one entry from buildSections(), with all its details.

export function make(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

export function linkElement({ label, href, event, record }) {
  const link = make("a", "", label);
  link.href = href;
  if (/^https?:/i.test(href)) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  link.addEventListener("click", () => {
    if (event) track(event, record);
    if (record) track("project-click", record);
  });
  return link;
}

export function entryElement(entry) {
  const element = make("article", "entry");
  if (entry.title) {
    const title = make("h3");
    title.append(...unbroken(entry.title));
    element.append(title);
  }
  if (entry.meta) element.append(make("p", "meta", entry.meta));
  if (entry.who) element.append(make("p", "who", entry.who));
  if (entry.text.length > 1) {
    const list = make("ul", "text");
    list.append(...entry.text.map((line) => make("li", "", line)));
    element.append(list);
  } else if (entry.text.length) {
    element.append(make("p", "text", entry.text[0]));
  }
  if (entry.stack.length) element.append(make("p", "stack", entry.stack.join(", ")));
  if (entry.links.length) element.append(linkRow("links", entry.links));
  if (entry.stores.length) element.append(linkRow("links stores", entry.stores));
  return element;
}

function linkRow(className, links) {
  const row = make("p", className);
  row.append(...links.map(linkElement));
  return row;
}

// Words with a hyphen, such as "Real-Time", stay on one line. The spaces are parts of their own, because
// Chrome does not break a line at a space that follows such a word in the same text.
export function unbroken(text) {
  return text
    .split(/( )/)
    .filter(Boolean)
    .map((part) => (/\w-\w/.test(part) ? make("span", "whole", part) : part));
}
