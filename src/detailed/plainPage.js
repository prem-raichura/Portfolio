import { entryElement, make, unbroken } from "./entryElement.js";

// Every section as calm, readable text. Shown when the device can't draw the 3D room.
export function showPlainPage({ name, headline, sections }) {
  const page = make("main", "plain");
  const intro = make("header");
  const line = make("p");
  line.append(...unbroken(headline));
  intro.append(make("h1", "", name), line);
  page.append(intro, ...sections.map(sectionElement));
  document.body.append(page);
}

function sectionElement({ id, title, entries }) {
  const section = make("section");
  section.id = id;
  section.append(make("h2", "", title));
  for (const entry of entries) {
    const element = entryElement(entry);
    for (const { url, alt } of entry.pictures) {
      const picture = make("img");
      Object.assign(picture, { src: url, alt, loading: "lazy", decoding: "async" });
      element.append(picture);
    }
    section.append(element);
  }
  return section;
}
